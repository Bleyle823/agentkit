import { z } from "zod";
import { ActionProvider } from "../actionProvider";
import { Network } from "../../network";
import { CreateAction } from "../actionDecorator";
import { CdpWalletProvider } from "../../wallet-providers";
import {
  EncryptEnvSchema,
  DecryptEnvSchema,
  HelloLitSchema,
  EcdsaSignSchema,
  Erc20TransferSchema,
  UniswapSwapSchema,
} from "./schemas";
import * as LitJsSdk from "@lit-protocol/lit-node-client";
import { LIT_NETWORK, LIT_ABILITY } from "@lit-protocol/constants";
import { createSiweMessage, LitActionResource } from "@lit-protocol/auth-helpers";
import { encryptString, decryptToString } from "@lit-protocol/encryption";
import * as fs from "fs/promises";
import { ethers } from "ethers";

// --- CIDs ---

const IPFS_CIDS = {
  "datil-dev": {
    ecdsa: "QmZJovPgBBBmuLKRtdVwdV47opNSmLiV2AZCNTtWzeog1Q",
    erc20: "QmUPnnuz8E3wKYG7bCxqnjjhV9anE9uMxHXY4fTv7Z5Y6A",
    uniswap: "QmQPUjXmFiAe363TYAiv3DPciyTDSFLym2S9FR1d78ZRWs",
  },
  "datil-test": {
    ecdsa: "QmZbVUwomfUfCa38ia69LrSfH1k8JNK3BHeSUKm5tGMWgv",
    erc20: "QmRcwjz5EpUaABPMwhgYwsDsy1noYNYkhr6nC8JqWUPEoy",
    uniswap: "QmaLAZCJEk5B4BW962pjENxCDHvwGtPptCamhckk9GJxJe",
  },
  "datil": {
    ecdsa: "QmPjxnXWSPYGYR2gZyiZHpRE7dMAeb7K181R4Cfvkw5KM8",
    erc20: "QmQ1k3ZzmoPDukAphQ353WJ73XaNFnhmztr1v2hfTprW3V",
    uniswap: "QmStLtPzAvyUAQXbkUorZUJ7mgst6tU4xhJoFYHMZp9etH",
  },
} as const;

// --- Types & Interfaces ---

interface EncryptedData {
  version: string;
  encryptedAt: string;
  encryptedBy: string;
  accessControlConditions: any[];
  ciphertext: string;
  dataToEncryptHash: string;
  network: string;
}

interface LitActionProviderConfig {
  litNetwork?: string;
  debug?: boolean;
}

// --- Policy Encoders ---

function encodeSignEcdsaPolicy(allowedPrefixes: string[]): string {
  const abiCoder = ethers.AbiCoder.defaultAbiCoder();
  return abiCoder.encode(
    ["tuple(string[] allowedPrefixes)"],
    [{ allowedPrefixes }]
  );
}

function encodeERC20TransferPolicy(
  erc20Decimals: string,
  maxAmount: string,
  allowedTokens: string[],
  allowedRecipients: string[]
): string {
  const abiCoder = ethers.AbiCoder.defaultAbiCoder();
  return abiCoder.encode(
    [
      "tuple(uint8 erc20Decimals, uint256 maxAmount, address[] allowedTokens, address[] allowedRecipients)",
    ],
    [
      {
        erc20Decimals,
        maxAmount: ethers.parseUnits(maxAmount, parseInt(erc20Decimals)).toString(),
        allowedTokens,
        allowedRecipients,
      },
    ]
  );
}

function encodeUniswapSwapPolicy(
  maxAmount: string,
  allowedTokens: string[]
): string {
  const abiCoder = ethers.AbiCoder.defaultAbiCoder();
  return abiCoder.encode(
    ["tuple(uint256 maxAmount, address[] allowedTokens)"],
    [{ maxAmount, allowedTokens }]
  );
}

/**
 * LitActionProvider provides actions for Lit Protocol operations.
 */
export class LitActionProvider extends ActionProvider<CdpWalletProvider> {
  private litNodeClient: LitJsSdk.LitNodeClient | null = null;
  private config: LitActionProviderConfig;

  constructor(config: LitActionProviderConfig = {}) {
    super("lit", []);
    this.config = config;
  }

  private get network(): keyof typeof IPFS_CIDS {
    return (this.config.litNetwork as keyof typeof IPFS_CIDS) || "datil-dev";
  }

  /**
   * Initialize Lit Node Client
   */
  private async getLitClient(): Promise<LitJsSdk.LitNodeClient> {
    if (!this.litNodeClient) {
      this.litNodeClient = new LitJsSdk.LitNodeClient({
        litNetwork: (this.config.litNetwork as any) || LIT_NETWORK.DatilDev,
        debug: this.config.debug || false,
      });
      await this.litNodeClient.connect();
    }
    return this.litNodeClient;
  }

  /**
   * Get session signatures for Lit Protocol operations
   */
  private async getSessionSigs(walletProvider: CdpWalletProvider): Promise<any> {
    const client = await this.getLitClient();
    const walletAddress = await walletProvider.getAddress();

    return await client.getSessionSigs({
      chain: "ethereum",
      expiration: new Date(Date.now() + 1000 * 60 * 10).toISOString(), // 10 minutes
      resourceAbilityRequests: [
        {
          resource: new LitActionResource("*"),
          ability: LIT_ABILITY.LitActionExecution,
        },
      ],
      authNeededCallback: async ({ uri, expiration, resourceAbilityRequests }) => {
        const toSign = await createSiweMessage({
          uri,
          expiration,
          resources: resourceAbilityRequests,
          walletAddress,
          nonce: await client.getLatestBlockhash(),
          litNodeClient: client,
        });

        const signature = await walletProvider.signMessage(toSign);

        return {
          sig: signature,
          derivedVia: "web3.eth.personal.sign",
          signedMessage: toSign,
          address: walletAddress,
        };
      },
    });
  }

  @CreateAction({
    name: "lit_hello",
    description: "Test Lit Protocol connectivity",
    schema: HelloLitSchema,
  })
  async helloLit(
    walletProvider: CdpWalletProvider,
    _args: z.infer<typeof HelloLitSchema>,
  ): Promise<string> {
    try {
      await this.getLitClient();
      return "✅ Connected to Lit Network successfully";
    } catch (error) {
      return `Failed to connect to Lit Network: ${error}`;
    }
  }

  @CreateAction({
    name: "lit_encrypt_env",
    description: "Encrypt the .env file using Lit Protocol",
    schema: EncryptEnvSchema,
  })
  async encryptEnv(
    walletProvider: CdpWalletProvider,
    args: z.infer<typeof EncryptEnvSchema>,
  ): Promise<string> {
    try {
      const envPath = args.envPath || ".env";
      const outputPath = args.encryptedPath || ".env.encrypted";
      const walletAddress = args.authorizedWallet || (await walletProvider.getAddress());

      const envContent = await fs.readFile(envPath, "utf-8");
      if (!envContent || envContent.trim().length === 0) {
        throw new Error(`No content found in ${envPath}`);
      }

      const client = await this.getLitClient();

      const accessControlConditions = [
        {
          contractAddress: "",
          standardContractType: "",
          chain: "ethereum",
          method: "",
          parameters: [":userAddress"],
          returnValueTest: {
            comparator: "=",
            value: walletAddress.toLowerCase(),
          },
        },
      ];

      const { ciphertext, dataToEncryptHash } = await encryptString(
        {
          accessControlConditions,
          dataToEncrypt: envContent,
        },
        client as any,
      );

      const encryptedData: EncryptedData = {
        version: "1.0.0",
        encryptedAt: new Date().toISOString(),
        encryptedBy: await walletProvider.getAddress(),
        accessControlConditions,
        ciphertext,
        dataToEncryptHash,
        network: this.network,
      };

      await fs.writeFile(outputPath, JSON.stringify(encryptedData, null, 2), "utf-8");

      return `✅ Encrypted ${envPath} to ${outputPath}\n🔐 Access control set for wallet: ${walletAddress}`;
    } catch (error) {
      return `Failed to encrypt .env file: ${error}`;
    }
  }

  @CreateAction({
    name: "lit_decrypt_env",
    description: "Decrypt the .env.encrypted file using Lit Protocol",
    schema: DecryptEnvSchema,
  })
  async decryptEnv(
    walletProvider: CdpWalletProvider,
    args: z.infer<typeof DecryptEnvSchema>,
  ): Promise<string> {
    try {
      const encryptedPath = args.encryptedPath || ".env.encrypted";
      const outputPath = args.envPath || ".env";

      const encryptedFileContent = await fs.readFile(encryptedPath, "utf-8");
      const encryptedData: EncryptedData = JSON.parse(encryptedFileContent);

      const client = await this.getLitClient();
      const sessionSigs = await this.getSessionSigs(walletProvider);

      const decryptedString = await decryptToString(
        {
          accessControlConditions: encryptedData.accessControlConditions,
          ciphertext: encryptedData.ciphertext,
          dataToEncryptHash: encryptedData.dataToEncryptHash,
          sessionSigs,
          chain: "ethereum",
        },
        client as any,
      );

      await fs.writeFile(outputPath, decryptedString, "utf-8");

      return `✅ Decrypted ${encryptedPath} to ${outputPath}\n🔓 Decrypted with wallet: ${await walletProvider.getAddress()}`;
    } catch (error) {
      return `Failed to decrypt .env file: ${error}`;
    }
  }

  @CreateAction({
    name: "lit_ecdsa_sign",
    description: "Sign a message using Lit Protocol PKP",
    schema: EcdsaSignSchema,
  })
  async ecdsaSign(
    walletProvider: CdpWalletProvider,
    args: z.infer<typeof EcdsaSignSchema>,
  ): Promise<string> {
    try {
        const pkpEthAddress = process.env.PKP_ETH_ADDRESS;
        if (!pkpEthAddress) {
            return "Error: PKP_ETH_ADDRESS environment variable is not set.";
        }

        // Encode policy
        const encodedPolicy = encodeSignEcdsaPolicy([args.message]);

        const client = await this.getLitClient();
        const sessionSigs = await this.getSessionSigs(walletProvider);
        const ipfsId = IPFS_CIDS[this.network].ecdsa;

        const res = await client.executeJs({
            sessionSigs,
            ipfsId,
            jsParams: {
                params: {
                    pkpEthAddress,
                    message: args.message,
                    encodedPolicy
                }
            },
        });

        return `Signed message: ${args.message}\nResponse: ${JSON.stringify(res)}`;
    } catch (error) {
        return `Failed to sign message: ${error}`;
    }
  }
  
  @CreateAction({
      name: "lit_erc20_transfer",
      description: "Transfer ERC20 tokens using Lit Protocol",
      schema: Erc20TransferSchema
  })
  async erc20Transfer(
      walletProvider: CdpWalletProvider,
      args: z.infer<typeof Erc20TransferSchema>
  ): Promise<string> {
      try {
        const pkpEthAddress = process.env.PKP_ETH_ADDRESS;
        if (!pkpEthAddress) return "Error: PKP_ETH_ADDRESS environment variable is not set.";

        // Policy: allow transferring exactly this amount of this token to this recipient
        // Note: simplified policy creation.
        const encodedPolicy = encodeERC20TransferPolicy(
            "18", // Assuming 18 decimals for simplicity, ideally fetched or passed
            args.amount,
            [args.tokenAddress],
            [args.recipient]
        );

        const client = await this.getLitClient();
        const sessionSigs = await this.getSessionSigs(walletProvider);
        const ipfsId = IPFS_CIDS[this.network].erc20;

        const res = await client.executeJs({
            sessionSigs,
            ipfsId,
            jsParams: {
                params: {
                    pkpEthAddress,
                    tokenIn: args.tokenAddress,
                    recipientAddress: args.recipient,
                    amountIn: args.amount,
                    chainId: args.chainId,
                    rpcUrl: args.rpcUrl,
                    encodedPolicy
                }
            }
        });

        return `Transfer executed. Response: ${JSON.stringify(res)}`;
      } catch (error) {
          return `Failed to execute transfer: ${error}`;
      }
  }

  @CreateAction({
      name: "lit_uniswap_swap",
      description: "Swap tokens on Uniswap using Lit Protocol",
      schema: UniswapSwapSchema
  })
  async uniswapSwap(
      walletProvider: CdpWalletProvider,
      args: z.infer<typeof UniswapSwapSchema>
  ): Promise<string> {
      try {
        const pkpEthAddress = process.env.PKP_ETH_ADDRESS;
        if (!pkpEthAddress) return "Error: PKP_ETH_ADDRESS environment variable is not set.";

        const encodedPolicy = encodeUniswapSwapPolicy(
            args.amountIn,
            [args.tokenIn] // Allow swapping this token
        );

        const client = await this.getLitClient();
        const sessionSigs = await this.getSessionSigs(walletProvider);
        const ipfsId = IPFS_CIDS[this.network].uniswap;

        const res = await client.executeJs({
            sessionSigs,
            ipfsId,
            jsParams: {
                params: {
                    pkpEthAddress,
                    tokenIn: args.tokenIn,
                    tokenOut: args.tokenOut,
                    amountIn: args.amountIn,
                    chainId: args.chainId,
                    rpcUrl: args.rpcUrl,
                    encodedPolicy
                }
            }
        });
        
        return `Swap executed. Response: ${JSON.stringify(res)}`;
      } catch (error) {
          return `Failed to execute swap: ${error}`;
      }
  }

  supportsNetwork(network: Network): boolean {
    return network.protocolFamily === "evm";
  }
}

export const litActionProvider = (config?: LitActionProviderConfig) => new LitActionProvider(config);

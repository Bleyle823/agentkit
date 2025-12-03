import { z } from "zod";

/**
 * Schema for the Hello Lit action.
 */
export const HelloLitSchema = z.object({});

/**
 * Schema for encrypting the .env file.
 */
export const EncryptEnvSchema = z.object({
  /**
   * Optional path to the .env file to encrypt. Defaults to .env
   */
  envPath: z.string().optional().describe("Path to the .env file to encrypt"),
  /**
   * Optional path to the output encrypted file. Defaults to .env.encrypted
   */
  encryptedPath: z.string().optional().describe("Path to the output encrypted file"),
  /**
   * Optional wallet address to authorize for decryption. Defaults to the current wallet.
   */
  authorizedWallet: z.string().optional().describe("Wallet address authorized to decrypt"),
});

/**
 * Schema for decrypting the .env file.
 */
export const DecryptEnvSchema = z.object({
  /**
   * Optional path to the encrypted file. Defaults to .env.encrypted
   */
  encryptedPath: z.string().optional().describe("Path to the encrypted file"),
  /**
   * Optional path to the output .env file. Defaults to .env
   */
  envPath: z.string().optional().describe("Path to the output .env file"),
});

/**
 * Schema for ECDSA signing using Lit.
 */
export const EcdsaSignSchema = z.object({
  /**
   * The message to sign.
   */
  message: z.string().describe("The message to sign"),
});

/**
 * Schema for ERC20 transfer using Lit.
 */
export const Erc20TransferSchema = z.object({
  /**
   * The address of the ERC20 token.
   */
  tokenAddress: z.string().describe("The address of the ERC20 token"),
  /**
   * The recipient address.
   */
  recipient: z.string().describe("The recipient address"),
  /**
   * The amount to transfer.
   */
  amount: z.string().describe("The amount to transfer"),
  /**
   * The chain ID.
   */
  chainId: z.string().describe("The chain ID"),
  /**
   * The RPC URL.
   */
  rpcUrl: z.string().describe("The RPC URL"),
});

/**
 * Schema for Uniswap swap using Lit.
 */
export const UniswapSwapSchema = z.object({
  /**
   * The address of the input token.
   */
  tokenIn: z.string().describe("The address of the input token"),
  /**
   * The address of the output token.
   */
  tokenOut: z.string().describe("The address of the output token"),
  /**
   * The amount of input token to swap.
   */
  amountIn: z.string().describe("The amount of input token to swap"),
  /**
   * The chain ID.
   */
  chainId: z.string().describe("The chain ID"),
  /**
   * The RPC URL.
   */
  rpcUrl: z.string().describe("The RPC URL"),
});

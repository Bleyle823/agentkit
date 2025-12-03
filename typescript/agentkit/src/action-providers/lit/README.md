# Lit Action Provider

The Lit Action Provider enables AgentKit agents to interact with Lit Protocol for programmable cryptography, decentralized access control, and automated signing.

## Features

- **Environment Encryption**: Encrypt and decrypt `.env` files using your wallet.
- **ECDSA Signing**: Sign messages using Lit Protocol Programmable Key Pairs (PKPs).
- **ERC20 Transfer**: Transfer ERC20 tokens securely via Lit Actions.
- **Uniswap Swap**: Execute token swaps on Uniswap via Lit Actions.

## Configuration

The provider can be configured via the constructor or environment variables.

### Environment Variables

- `LIT_NETWORK`: The Lit network to connect to (default: `datil-dev`).
- `PKP_ETH_ADDRESS`: The Ethereum address of your PKP (Required for signing, transfers, and swaps).

### Constructor Options

```typescript
const litProvider = new LitActionProvider({
  litNetwork: "datil-dev", // "datil-dev", "datil-test", "datil"
  debug: false
});
```

## Actions

### `lit_hello`
Tests connectivity to the Lit Network.

### `lit_encrypt_env`
Encrypts your `.env` file.
- `envPath`: Path to source `.env` (default: `.env`)
- `encryptedPath`: Path to output (default: `.env.encrypted`)
- `authorizedWallet`: Wallet address allowed to decrypt (defaults to current wallet)

### `lit_decrypt_env`
Decrypts your `.env.encrypted` file.
- `encryptedPath`: Path to source (default: `.env.encrypted`)
- `envPath`: Path to output (default: `.env`)

### `lit_ecdsa_sign`
Signs a message using a Lit Action and your PKP.
- `message`: The message to sign.

### `lit_erc20_transfer`
Transfers ERC20 tokens via a Lit Action.
- `tokenAddress`: Token contract address.
- `recipient`: Recipient address.
- `amount`: Amount to transfer.
- `chainId`: Chain ID.
- `rpcUrl`: RPC URL.

### `lit_uniswap_swap`
Swaps tokens on Uniswap via a Lit Action.
- `tokenIn`: Input token address.
- `tokenOut`: Output token address.
- `amountIn`: Amount of input token.
- `chainId`: Chain ID.
- `rpcUrl`: RPC URL.

## Requirements

- A configured `CdpWalletProvider` (or compatible wallet provider) is required to sign session signatures for Lit.
- A PKP (Programmable Key Pair) minted on the corresponding Lit network.

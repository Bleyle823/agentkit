/**
 * Lit Action Provider
 *
 * This file contains the implementation of the LitActionProvider,
 * which provides actions for lit operations.
 *
 * @module lit
 */


import { z } from "zod";
import { ActionProvider } from "../actionProvider";
import { Network } from "../../network";
import { CreateAction } from "../actionDecorator";
import { CdpWalletProvider } from "../../wallet-providers";
import { ExampleActionSchema } from "./schemas"; 

/**
 * LitActionProvider provides actions for lit operations.
 *
 * @description
 * This provider is designed to work with CdpWalletProvider for blockchain interactions.
 * It supports all evm networks.
 */
export class LitActionProvider extends ActionProvider<CdpWalletProvider>{
  
/**
 * Constructor for the LitActionProvider.
 */
constructor() {
  super("lit", []);
}

  
/**
 * Example action implementation.
 * Replace or modify this with your actual action.
 *
 * @description
 * This is a template action that demonstrates the basic structure.
 * Replace it with your actual implementation.
 *
 * @param walletProvider - The wallet provider instance for blockchain interactions
 * @param args - Arguments defined by ExampleActionSchema
 * @returns A promise that resolves to a string describing the action result
 */
@CreateAction({
  name: "example_action",
  description: `
    Example action for lit provider.

    This action demonstrates the basic structure of an action implementation.
    Replace this description with your actual action's purpose and behavior.

    Include:
    - What the action does
    - Required inputs and their format
    - Expected outputs
    - Any important considerations or limitations
  `,
  schema: ExampleActionSchema,
})
async exampleAction(
  walletProvider: CdpWalletProvider,
  args: z.infer<typeof ExampleActionSchema>,
): Promise<string> {
  // TODO: Implement your action logic here
  // Example implementation:
  const network = walletProvider.getNetwork();
  return `Example action called with ${args.fieldName} on network ${network.networkId}`;
}  
  
/**
 * Checks if this provider supports the given network.
 *
 * @param network - The network to check support for
 * @returns True if the network is supported
 */
supportsNetwork(network: Network): boolean {
  // all protocol networks
  return network.protocolFamily === "evm";
} }


/**
 * Factory function to create a new LitActionProvider instance.
 *
 * @returns A new LitActionProvider instance
 */
export const litActionProvider = () => new LitActionProvider();

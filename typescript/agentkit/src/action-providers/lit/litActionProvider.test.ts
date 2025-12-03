/**
 * LitActionProvider Tests
 */


import { LitActionProvider } from "./litActionProvider";
import { Network } from "../../network";



describe("LitActionProvider", () => {

  
// default setup: instantiate the provider
const provider = new LitActionProvider();
  
it("should support the protocol family", () => {
  expect(
    provider.supportsNetwork({
      protocolFamily: "evm",
    } as Network),
  ).toBe(true);
});

it("should not support other protocol families", () => {
  expect(
    provider.supportsNetwork({
      protocolFamily: "other-protocol-family",
    } as Network),
  ).toBe(false);
});

  
it("should handle invalid network objects", () => {
  expect(provider.supportsNetwork({ protocolFamily: "invalid-protocol" } as Network)).toBe(false);
  expect(provider.supportsNetwork({} as Network)).toBe(false);

});

});

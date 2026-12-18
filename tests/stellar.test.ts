import { describe, expect, it, vi } from "vitest";
import { Horizon, Keypair } from "@stellar/stellar-sdk";
import { buildPaymentTransaction, getStellarErrorMessage, validatePaymentInput } from "../src/services/stellar";

const recipient = Keypair.random().publicKey();

describe("payment amount boundaries", () => {
  it.each(["0.0000001", "1", "10.1234567", "922337203685.4775807"])("accepts %s", (amount) => {
    expect(validatePaymentInput(recipient, amount)).toBeNull();
  });
  it.each(["", "0", "-1", "Infinity", "NaN", "0.00000001", "1.00000001", "1e2", "0x10", "922337203685.4775808"])("rejects %s", (amount) => {
    expect(validatePaymentInput(recipient, amount)).not.toBeNull();
  });
  it("rejects invalid addresses", () => {
    expect(validatePaymentInput("G".repeat(56), "1")).toMatch(/public key/);
  });
  it("validates before loading an account or building an XDR", async () => {
    const load = vi.spyOn(Horizon.Server.prototype, "loadAccount");
    try {
      await expect(buildPaymentTransaction(recipient, recipient, "1.12345678")).rejects.toThrow("7 decimal");
      expect(load).not.toHaveBeenCalled();
    } finally {
      load.mockRestore();
    }
  });
});

describe("Horizon error feedback", () => {
  it.each([
    ["op_underfunded", "spendable XLM"],
    ["op_no_destination", "recipient account"],
    ["tx_bad_seq", "Refresh"],
    ["tx_too_late", "expired"],
    ["tx_bad_auth", "signature"],
  ])("explains %s even when the error has a generic message", (code, text) => {
    const error = Object.assign(new Error("Request failed with status code 400"), {
      response: { data: { extras: { result_codes: { transaction: code.startsWith("tx_") ? code : "tx_failed", operations: [code] } } } },
    });
    expect(getStellarErrorMessage(error, "Fallback")).toContain(text);
  });
  it("explains an unfunded account", () => {
    expect(getStellarErrorMessage({ response: { status: 404 } }, "Fallback")).toContain("Friendbot");
  });
  it("retains ordinary errors and handles unknown values", () => {
    expect(getStellarErrorMessage(new Error("Offline"), "Fallback")).toBe("Offline");
    expect(getStellarErrorMessage(null, "Fallback")).toBe("Fallback");
  });
});

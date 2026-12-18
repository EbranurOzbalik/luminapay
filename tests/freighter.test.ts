import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAddress, getNetworkDetails, isConnected, requestAccess, signTransaction } from "@stellar/freighter-api";
import { checkFreighterInstalled, connectFreighter, signWithFreighter } from "../src/services/freighter";

vi.mock("@stellar/freighter-api", () => ({
  getAddress: vi.fn(), getNetworkDetails: vi.fn(), isConnected: vi.fn(),
  requestAccess: vi.fn(), signTransaction: vi.fn(),
}));

const testnet = "Test SDF Network ; September 2015";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("window", {});
  vi.mocked(isConnected).mockResolvedValue({ isConnected: true });
  vi.mocked(getAddress).mockResolvedValue({ address: "source" });
  vi.mocked(requestAccess).mockResolvedValue({ address: "source" });
  vi.mocked(getNetworkDetails).mockResolvedValue({ network: "TESTNET", networkUrl: "", networkPassphrase: testnet });
  vi.mocked(signTransaction).mockResolvedValue({ signedTxXdr: "signed", signerAddress: "source" });
});
afterEach(() => vi.unstubAllGlobals());

describe("Freighter connection", () => {
  it("does not mistake a false connection without an error for an installed wallet", async () => {
    vi.mocked(isConnected).mockResolvedValue({ isConnected: false });
    expect(await checkFreighterInstalled()).toBe(false);
    await expect(connectFreighter()).rejects.toThrow("not installed");
    expect(requestAccess).not.toHaveBeenCalled();
  });
  it("requests authorization before reading the account", async () => {
    expect(await connectFreighter()).toBe("source");
    expect(requestAccess).toHaveBeenCalledOnce();
    expect(getAddress).not.toHaveBeenCalled();
  });
  it("preserves an access rejection", async () => {
    vi.mocked(requestAccess).mockResolvedValue({ address: "", error: { code: -1, message: "Access denied" } });
    await expect(connectFreighter()).rejects.toThrow("Access denied");
  });
});

describe("signing safeguards", () => {
  it("pins signing to the connected account and Testnet", async () => {
    expect(await signWithFreighter("unsigned", "source")).toBe("signed");
    expect(signTransaction).toHaveBeenCalledWith("unsigned", { address: "source", networkPassphrase: testnet });
  });
  it("blocks a network change before asking for a signature", async () => {
    vi.mocked(getNetworkDetails).mockResolvedValue({ network: "PUBLIC", networkUrl: "", networkPassphrase: "Public Global Stellar Network ; September 2015" });
    await expect(signWithFreighter("unsigned", "source")).rejects.toThrow("Testnet");
    expect(signTransaction).not.toHaveBeenCalled();
  });
  it("blocks an account change before asking for a signature", async () => {
    vi.mocked(getAddress).mockResolvedValue({ address: "other" });
    await expect(signWithFreighter("unsigned", "source")).rejects.toThrow("account changed");
    expect(signTransaction).not.toHaveBeenCalled();
  });
  it("rejects a different returned signer", async () => {
    vi.mocked(signTransaction).mockResolvedValue({ signedTxXdr: "signed", signerAddress: "other" });
    await expect(signWithFreighter("unsigned", "source")).rejects.toThrow("different account");
  });
  it("preserves a declined signature message", async () => {
    vi.mocked(signTransaction).mockResolvedValue({ signedTxXdr: "", signerAddress: "", error: { code: -1, message: "User declined" } });
    await expect(signWithFreighter("unsigned", "source")).rejects.toThrow("User declined");
  });
});

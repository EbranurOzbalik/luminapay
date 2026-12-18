import { Keypair } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fundTestnetAccount } from "../src/services/stellar";

const publicKey = Keypair.random().publicKey();
const hash = "a".repeat(64);
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Friendbot funding", () => {
  it("rejects invalid addresses before making a request", async () => {
    await expect(fundTestnetAccount("invalid")).rejects.toThrow("valid Stellar public key");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("returns a valid transaction hash and clears the timeout", async () => {
    fetchMock.mockResolvedValue(Response.json({ hash, successful: true }));
    await expect(fundTestnetAccount(publicKey)).resolves.toEqual({ hash });
    expect(fetchMock).toHaveBeenCalledWith(
      `https://friendbot.stellar.org?addr=${publicKey}`,
      { signal: expect.any(AbortSignal) },
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    [429, "too many requests"],
    [503, "temporarily unavailable"],
  ])("explains HTTP %i even when the response is not JSON", async (status, message) => {
    fetchMock.mockResolvedValue(new Response("unavailable", { status: Number(status) }));
    await expect(fundTestnetAccount(publicKey)).rejects.toThrow(String(message));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("preserves Friendbot's account funding error", async () => {
    fetchMock.mockResolvedValue(Response.json({ detail: "Account already funded." }, { status: 400 }));
    await expect(fundTestnetAccount(publicKey)).rejects.toThrow("Account already funded.");
  });

  it("does not treat an unsuccessful response as success", async () => {
    fetchMock.mockResolvedValue(Response.json({ hash, successful: false }));
    await expect(fundTestnetAccount(publicKey)).rejects.toThrow("could not fund");
  });

  it.each([null, {}, { hash: 123 }, { hash: "not-a-hash" }])(
    "rejects malformed success responses: %j", async (data) => {
      fetchMock.mockResolvedValue(Response.json(data));
      await expect(fundTestnetAccount(publicKey)).rejects.toThrow("Refresh your balance");
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it("explains unreadable responses", async () => {
    fetchMock.mockResolvedValue(new Response("<html>error</html>"));
    await expect(fundTestnetAccount(publicKey)).rejects.toThrow("unreadable response");
  });

  it("explains network errors", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(fundTestnetAccount(publicKey)).rejects.toThrow("Check your connection");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("aborts a stalled request without retrying funding automatically", async () => {
    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    const assertion = expect(fundTestnetAccount(publicKey)).rejects.toThrow("Friendbot timed out");
    await vi.advanceTimersByTimeAsync(20_000);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the timeout active while the response body is loading", async () => {
    fetchMock.mockImplementation(async (_url, options) => ({
      ok: true,
      status: 200,
      json: () => new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
    }) as Response);
    const assertion = expect(fundTestnetAccount(publicKey)).rejects.toThrow("Friendbot timed out");
    await vi.advanceTimersByTimeAsync(20_000);
    await assertion;
    expect(vi.getTimerCount()).toBe(0);
  });
});

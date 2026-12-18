import {
  Asset,
  BASE_FEE,
  Horizon,
  Networks,
  Operation,
  StrKey,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

const server = new Horizon.Server("https://horizon-testnet.stellar.org");

export type PaymentResult = {
  hash: string;
  ledger: number;
};

export type FriendbotResult = {
  hash: string;
};

export function validatePaymentInput(destinationPublicKey: string, amount: string): string | null {
  if (!destinationPublicKey) {
    return "Recipient address is required.";
  }

  if (!StrKey.isValidEd25519PublicKey(destinationPublicKey)) {
    return "Recipient address must be a valid Stellar public key.";
  }

  if (!amount) {
    return "Amount is required.";
  }

  const parsedAmount = Number(amount);

  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return "Amount must be a positive number.";
  }

  if (parsedAmount < 0.0000001) {
    return "Amount must be at least 0.0000001 XLM.";
  }

  if (!/^\d+(?:\.\d{1,7})?$/.test(amount)) {
    return "Use a decimal amount with at most 7 decimal places (no exponent notation).";
  }

  const [whole, fraction = ""] = amount.split(".");
  const stroops = BigInt(whole) * 10_000_000n + BigInt(fraction.padEnd(7, "0"));
  if (stroops > 9_223_372_036_854_775_807n) {
    return "Amount exceeds Stellar's maximum payment amount.";
  }

  return null;
}

export async function getNativeBalance(publicKey: string): Promise<string> {
  try {
    const account = await server.loadAccount(publicKey);
    const nativeBalance = account.balances.find((balance) => balance.asset_type === "native");

    if (!nativeBalance) {
      return "0";
    }

    return nativeBalance.balance;
  } catch (error) {
    throw new Error(getStellarErrorMessage(error, "Could not load Testnet XLM balance."));
  }
}

export async function fundTestnetAccount(publicKey: string): Promise<FriendbotResult> {
  if (!StrKey.isValidEd25519PublicKey(publicKey)) {
    throw new Error("Enter a valid Stellar public key before requesting Testnet XLM.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`, {
      signal: controller.signal,
    });
    if (response.status === 429) {
      throw new Error("Friendbot is receiving too many requests. Please wait before trying again.");
    }
    if (response.status >= 500) {
      throw new Error("Friendbot is temporarily unavailable. Please try again later.");
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new Error("Friendbot returned an unreadable response. Refresh your balance before retrying.");
    }
    if (typeof data !== "object" || data === null) {
      throw new Error("Friendbot returned an unexpected response. Refresh your balance before retrying.");
    }
    const result = data as { hash?: unknown; detail?: unknown; title?: unknown; successful?: unknown };

    if (!response.ok || result.successful === false) {
      const message = [result.detail, result.title].find((value) => typeof value === "string" && value.length > 0);
      throw new Error(typeof message === "string" ? message : "Friendbot could not fund this account.");
    }
    if (typeof result.hash !== "string" || !/^[a-f0-9]{64}$/i.test(result.hash)) {
      throw new Error("Friendbot did not return a transaction hash. Refresh your balance before retrying.");
    }

    return { hash: result.hash };
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error("Friendbot timed out. Refresh your balance before requesting funds again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach Friendbot. Check your connection and refresh your balance before retrying.");
    }
    throw new Error(getStellarErrorMessage(error, "Could not fund this account with Friendbot."));
  } finally {
    clearTimeout(timeout);
  }
}

export async function buildPaymentTransaction(
  sourcePublicKey: string,
  destinationPublicKey: string,
  amount: string,
): Promise<string> {
  try {
    const validationError = validatePaymentInput(destinationPublicKey, amount);
    if (validationError) {
      throw new Error(validationError);
    }
    const account = await server.loadAccount(sourcePublicKey);

    const transaction = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.payment({
          destination: destinationPublicKey,
          asset: Asset.native(),
          amount,
        }),
      )
      .setTimeout(180)
      .build();

    return transaction.toXDR();
  } catch (error) {
    throw new Error(getStellarErrorMessage(error, "Could not build the payment transaction."));
  }
}

export async function submitSignedTransaction(signedTransactionXdr: string): Promise<PaymentResult> {
  try {
    const transaction = TransactionBuilder.fromXDR(signedTransactionXdr, Networks.TESTNET);
    const response = await server.submitTransaction(transaction);

    return {
      hash: response.hash,
      ledger: response.ledger,
    };
  } catch (error) {
    throw new Error(getStellarErrorMessage(error, "Could not submit the transaction to Stellar Testnet."));
  }
}

export function getStellarErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const horizonError = error as {
      response?: { status?: number; data?: { title?: string; detail?: string; extras?: { result_codes?: { transaction?: string; operations?: string[] } } } };
    };

    const title = horizonError.response?.data?.title;
    const detail = horizonError.response?.data?.detail;
    const resultCodes = horizonError.response?.data?.extras?.result_codes;

    const messages: Record<string, string> = {
      op_underfunded: "Not enough spendable XLM. Leave room for account reserves, liabilities, and the network fee.",
      op_no_destination: "The recipient account does not exist on Testnet. Fund it with Friendbot first.",
      tx_insufficient_balance: "The account cannot cover the transaction fee and required reserve.",
      tx_insufficient_fee: "The network requires a higher fee. Please try again later.",
      tx_bad_seq: "The account changed since this transaction was built. Refresh the balance and try again.",
      tx_bad_auth: "The signature does not match the source account. Reconnect your wallet.",
      tx_too_late: "The transaction expired before submission. Create a new payment.",
    };
    const codes = [...(resultCodes?.operations ?? []), resultCodes?.transaction];
    for (const code of codes) {
      if (code && messages[code]) return messages[code];
    }
    if (horizonError.response?.status === 404) {
      return "Account not found on Stellar Testnet. Fund the account with Friendbot first.";
    }

    if (title || detail || resultCodes) {
      return [title, detail, resultCodes ? JSON.stringify(resultCodes) : undefined]
        .filter(Boolean)
        .join(" ");
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

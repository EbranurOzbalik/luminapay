import {
  getAddress,
  getNetworkDetails,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";

const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

export async function checkFreighterInstalled(): Promise<boolean> {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const connectionStatus = await isConnected();
    return connectionStatus.isConnected === true && !connectionStatus.error;
  } catch {
    return false;
  }
}

export async function connectFreighter(): Promise<string> {
  const installed = await checkFreighterInstalled();

  if (!installed) {
    throw new Error("Freighter wallet is not installed.");
  }

  try {
    const access = await requestAccess();

    if (access.error) {
      throw new Error(getFreighterErrorMessage(access.error, "Wallet access was not approved."));
    }

    if (!access.address) {
      throw new Error("Wallet access was not approved.");
    }

    await assertFreighterTestnet();

    return access.address;
  } catch (error) {
    throw new Error(getFreighterErrorMessage(error, "Could not connect Freighter wallet."));
  }
}

export async function signWithFreighter(transactionXdr: string, sourcePublicKey: string): Promise<string> {
  try {
    await assertFreighterTestnet();
    const currentAddress = await getAddress();
    if (currentAddress.error) {
      throw new Error(getFreighterErrorMessage(currentAddress.error, "Could not read wallet address."));
    }
    if (currentAddress.address !== sourcePublicKey) {
      throw new Error("The selected wallet account changed. Reconnect before sending XLM.");
    }
    const result = await signTransaction(transactionXdr, {
      networkPassphrase: TESTNET_PASSPHRASE,
      address: sourcePublicKey,
    });

    if (result.error) {
      throw new Error(getFreighterErrorMessage(result.error, "Transaction signing was cancelled or failed."));
    }
    if (result.signerAddress !== sourcePublicKey) {
      throw new Error("The transaction was signed by a different account. Reconnect and try again.");
    }
    if (!result.signedTxXdr) {
      throw new Error("Freighter did not return a signed transaction.");
    }

    return result.signedTxXdr;
  } catch (error) {
    throw new Error(getFreighterErrorMessage(error, "Transaction signing was cancelled or failed."));
  }
}

async function assertFreighterTestnet(): Promise<void> {
  const networkDetails = await getNetworkDetails();

  if (networkDetails.error) {
    throw new Error(getFreighterErrorMessage(networkDetails.error, "Could not read Freighter network."));
  }

  if (networkDetails.networkPassphrase !== TESTNET_PASSPHRASE) {
    throw new Error("Switch Freighter to Stellar Testnet before connecting or signing.");
  }
}

function getFreighterErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  if (typeof error === "object" && error !== null) {
    const possibleError = error as { message?: string; error?: string };

    if (possibleError.message) {
      return possibleError.message;
    }

    if (possibleError.error) {
      return possibleError.error;
    }
  }

  return fallback;
}

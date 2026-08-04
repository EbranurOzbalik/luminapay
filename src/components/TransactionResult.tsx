import type { PaymentResult } from "../services/stellar";
import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, Copy, ExternalLink } from "lucide-react";

type TransactionResultProps = {
  error: string | null;
  result: PaymentResult | null;
};

export function TransactionResult({ error, result }: TransactionResultProps) {
  const [copied, setCopied] = useState(false);

  if (!error && !result) {
    return null;
  }

  async function handleCopyHash() {
    if (!result?.hash) {
      return;
    }

    await navigator.clipboard.writeText(result.hash);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <section className={`result-panel ${error ? "error" : "success"}`}>
      {error ? (
        <div className="result-content">
          <span className="result-icon" aria-hidden="true">
            <AlertTriangle size={22} />
          </span>
          <div>
            <p className="eyebrow">Error</p>
            <h2>Something went wrong</h2>
            <p>{error}</p>
          </div>
        </div>
      ) : (
        <div className="result-content">
          <span className="result-icon" aria-hidden="true">
            <CheckCircle2 size={22} />
          </span>
          <div>
            <p className="eyebrow">Success</p>
            <h2>Transaction submitted</h2>
            <div className="label-row result-label-row">
              <p>Hash</p>
              <button type="button" className="icon-button" onClick={handleCopyHash} aria-label="Copy transaction hash">
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <code>{result?.hash}</code>
            <div className="result-meta">
              <span>Ledger: {result?.ledger}</span>
              {result?.hash && (
                <a href={`https://stellar.expert/explorer/testnet/tx/${result.hash}`} target="_blank" rel="noreferrer">
                  View on explorer
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

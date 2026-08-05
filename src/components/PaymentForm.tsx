import { FormEvent, useState } from "react";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";
import { validatePaymentInput } from "../services/stellar";

type PaymentFormProps = {
  balance: string | null;
  isWalletConnected: boolean;
  isSending: boolean;
  onSend: (recipient: string, amount: string) => Promise<boolean>;
};

const NETWORK_FEE_XLM = 0.00001;

export function PaymentForm({ balance, isWalletConnected, isSending, onSend }: PaymentFormProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const quickAmounts = ["0.1", "1", "5", "25"];
  const validationMessage = recipient || amount ? validatePaymentInput(recipient.trim(), amount.trim()) : null;
  const isReadyToSend = isWalletConnected && !isSending && !validationMessage && Boolean(recipient && amount);
  const parsedBalance = balance ? Number(balance) : null;
  const parsedAmount = Number(amount);
  const estimatedRemaining =
    parsedBalance !== null && Number.isFinite(parsedBalance) && Number.isFinite(parsedAmount)
      ? parsedBalance - parsedAmount - NETWORK_FEE_XLM
      : null;
  const safeMax =
    parsedBalance !== null && Number.isFinite(parsedBalance) ? Math.max(parsedBalance - 1 - NETWORK_FEE_XLM, 0) : null;
  const showPreview = isWalletConnected && recipient && amount && !validationMessage;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sent = await onSend(recipient.trim(), amount.trim());

    if (sent) {
      setRecipient("");
      setAmount("");
    }
  }

  return (
    <section className="panel payment-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Payment</p>
          <h2>Send Testnet XLM</h2>
        </div>
        <span className="panel-icon" aria-hidden="true">
          <Send size={20} />
        </span>
      </div>

      {!isWalletConnected && <p className="panel-note">Connect Freighter to enable Testnet payments.</p>}
      {isWalletConnected && (
        <div className="readiness-list" aria-label="Payment readiness">
          <span>Freighter connected</span>
          <span>Testnet network</span>
          <span>Horizon submit</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="payment-form">
        <label>
          Recipient address
          <input
            type="text"
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            placeholder="G..."
            disabled={!isWalletConnected || isSending}
            required
          />
        </label>

        <label>
          Amount
          <input
            type="number"
            min="0.0000001"
            step="0.0000001"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="10"
            disabled={!isWalletConnected || isSending}
            required
          />
        </label>

        <div className="quick-amounts" aria-label="Quick amount selector">
          {quickAmounts.map((quickAmount) => (
            <button
              type="button"
              className={amount === quickAmount ? "amount-chip active" : "amount-chip"}
              key={quickAmount}
              onClick={() => setAmount(quickAmount)}
              disabled={!isWalletConnected || isSending}
            >
              {quickAmount} XLM
            </button>
          ))}
          <button
            type="button"
            className="amount-chip safe-max"
            onClick={() => setAmount(formatXlm(safeMax ?? 0))}
            disabled={!isWalletConnected || isSending || !safeMax}
          >
            Safe Max
          </button>
        </div>

        <p className={validationMessage ? "form-hint warning" : "form-hint ready"}>
          {validationMessage ? (
            validationMessage
          ) : recipient && amount ? (
            <>
              <CheckCircle2 size={16} aria-hidden="true" />
              Ready for Freighter signing.
            </>
          ) : (
            "Enter a recipient address and amount to build a Testnet payment."
          )}
        </p>

        {showPreview && (
          <div className="payment-preview" aria-label="Payment preview">
            <div className="preview-heading">
              <strong>Payment preview</strong>
              <span>Before Freighter signs</span>
            </div>
            <dl>
              <div>
                <dt>Recipient</dt>
                <dd>{shorten(recipient)}</dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>{formatXlm(parsedAmount)} XLM</dd>
              </div>
              <div>
                <dt>Network fee</dt>
                <dd>{NETWORK_FEE_XLM.toFixed(5)} XLM</dd>
              </div>
              <div>
                <dt>Estimated remaining</dt>
                <dd>{estimatedRemaining === null ? "Unknown" : `${formatXlm(estimatedRemaining)} XLM`}</dd>
              </div>
            </dl>
            {estimatedRemaining !== null && estimatedRemaining < 1 && (
              <p className="reserve-warning">Keep at least 1 XLM available for Stellar account reserves.</p>
            )}
          </div>
        )}

        <button type="submit" className="primary" disabled={!isReadyToSend}>
          <ArrowRight size={18} aria-hidden="true" />
          {isSending ? "Sending..." : "Send XLM"}
        </button>
      </form>
    </section>
  );
}

function shorten(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-6)}`;
}

function formatXlm(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }

  return value.toFixed(7).replace(/\.?0+$/, "");
}

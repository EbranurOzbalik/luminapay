import { FormEvent, useState } from "react";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";
import { validatePaymentInput } from "../services/stellar";

type PaymentFormProps = {
  isWalletConnected: boolean;
  isSending: boolean;
  onSend: (recipient: string, amount: string) => Promise<boolean>;
};

export function PaymentForm({ isWalletConnected, isSending, onSend }: PaymentFormProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const quickAmounts = ["0.1", "1", "5", "25"];
  const validationMessage = recipient || amount ? validatePaymentInput(recipient.trim(), amount.trim()) : null;
  const isReadyToSend = isWalletConnected && !isSending && !validationMessage && Boolean(recipient && amount);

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

        <button type="submit" className="primary" disabled={!isReadyToSend}>
          <ArrowRight size={18} aria-hidden="true" />
          {isSending ? "Sending..." : "Send XLM"}
        </button>
      </form>
    </section>
  );
}

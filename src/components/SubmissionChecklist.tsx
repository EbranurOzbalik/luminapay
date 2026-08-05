import { CheckCircle2, Circle, ExternalLink } from "lucide-react";

type SubmissionChecklistProps = {
  isFreighterInstalled: boolean | null;
  publicKey: string | null;
  balance: string | null;
  transactionHash: string | null;
};

export function SubmissionChecklist({
  isFreighterInstalled,
  publicKey,
  balance,
  transactionHash,
}: SubmissionChecklistProps) {
  const items = [
    {
      label: "Freighter ready",
      complete: Boolean(isFreighterInstalled),
      detail: isFreighterInstalled ? "Wallet extension detected" : "Install or enable Freighter",
    },
    {
      label: "Wallet connected",
      complete: Boolean(publicKey),
      detail: publicKey ? shorten(publicKey) : "Connect a Testnet account",
    },
    {
      label: "Balance displayed",
      complete: Boolean(balance),
      detail: balance ? `${balance} XLM` : "Refresh after connecting",
    },
    {
      label: "Transaction submitted",
      complete: Boolean(transactionHash),
      detail: transactionHash ? shorten(transactionHash) : "Send Testnet XLM",
    },
  ];

  const completedCount = items.filter((item) => item.complete).length;
  const progress = Math.round((completedCount / items.length) * 100);

  return (
    <section className="panel checklist-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">White Belt Progress</p>
          <h2>Submission readiness</h2>
        </div>
        <strong className="progress-score">{progress}%</strong>
      </div>

      <div className="progress-track" aria-label={`Submission progress ${progress}%`}>
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="checklist-grid">
        {items.map((item) => (
          <div className={`checklist-item ${item.complete ? "complete" : ""}`} key={item.label}>
            {item.complete ? <CheckCircle2 size={19} aria-hidden="true" /> : <Circle size={19} aria-hidden="true" />}
            <div>
              <strong>{item.label}</strong>
              <span>{item.detail}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="resource-row">
        <a href="https://freighter.app" target="_blank" rel="noreferrer">
          Freighter
          <ExternalLink size={14} aria-hidden="true" />
        </a>
        <a href="https://lab.stellar.org/account/fund" target="_blank" rel="noreferrer">
          Fund Testnet
          <ExternalLink size={14} aria-hidden="true" />
        </a>
        <a href="https://stellar.expert/explorer/testnet" target="_blank" rel="noreferrer">
          Explorer
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

function shorten(value: string): string {
  return `${value.slice(0, 6)}...${value.slice(-6)}`;
}

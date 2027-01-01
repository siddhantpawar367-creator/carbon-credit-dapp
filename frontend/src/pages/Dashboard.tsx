import { isZero, useChain, type Move } from "../chain";
import { EXPLORER } from "../config";
import { ChainState, Loading, NeedWallet, Page } from "../ui";
import { num, short } from "../util";
import { useWallet } from "../wallet";
import { BatchCard } from "./Explore";

const kind = (m: Move, me: string) =>
  isZero(m.from) ? "Issued to you" : isZero(m.to) ? "You retired" : m.from === m.to ? "Sent to yourself" : m.from === me ? `Sent to ${short(m.to)}` : `Received from ${short(m.from)}`;

export default function Dashboard() {
  const { account } = useWallet();
  const { batches = [], logs, logError, isIssuer } = useChain();
  const held = batches.filter((b) => b.mine > 0n);
  const total = held.reduce((s, b) => s + b.mine, 0n);
  const retired = batches.reduce((s, b) => s + b.myRetired, 0n);
  const activity = logs?.moves.filter((m) => m.from === account || m.to === account) ?? [];
  return (
    <Page eyebrow="Dashboard" title="Your carbon ledger">
      <NeedWallet>
        <p className="mono">{account} {isIssuer && <span className="tag">Issuer</span>}</p>
        <ChainState>
          <div className="summary">
            <div><strong>{num(total)}</strong><span>Credits available</span></div>
            <div><strong>{held.length}</strong><span>Batches owned</span></div>
            <div><strong>{num(retired)}</strong><span>Credits you retired</span></div>
          </div>
          <h2>Your credits</h2>
          {held.length ? <div className="cards">{held.map((b) => <BatchCard key={String(b.id)} b={b} />)}</div>
            : <div className="prompt"><p>You do not hold any credits yet.</p></div>}
          <h2>Activity</h2>
          {logError ? <p className="fine">{logError}</p> : !logs ? <Loading label="Loading history…" /> : activity.length ? (
            <ul className="activity">{activity.map((m) => (
              <li key={`${m.tx}-${m.index}-${m.batchId}`}>
                <span>{kind(m, account!)}</span><span>{num(m.amount)} credits · batch #{String(m.batchId)}</span>
                <a href={`${EXPLORER}/tx/${m.tx}`} target="_blank" rel="noreferrer">Block {m.block} ↗</a>
              </li>))}</ul>
          ) : <p className="fine">No transactions for this wallet yet.</p>}
        </ChainState>
      </NeedWallet>
    </Page>
  );
}

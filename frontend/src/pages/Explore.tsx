import { useState } from "react";
import { BatchArt } from "../art";
import { useChain, type Batch } from "../chain";
import { EXPLORER } from "../config";
import { ChainState, Page } from "../ui";
import { num, short } from "../util";
import { useWallet } from "../wallet";

export function BatchCard({ b }: { b: Batch }) {
  const { account } = useWallet();
  return (
    <article className="card">
      <BatchArt method={b.methodology} id={b.id} />
      <div>
        <p className="eyebrow">Batch #{String(b.id)} · {String(b.year)}</p>
        <h3>{b.projectId || "Unnamed project"}</h3>
        <p>{b.methodology} · {b.region}</p>
        <dl className="pairs">
          <dt>Issued</dt><dd>{b.issued === undefined ? "Unavailable" : num(b.issued)}</dd>
          <dt>Retired</dt><dd>{num(b.retired)}</dd>
          <dt>In circulation</dt><dd>{b.issued === undefined ? "Unavailable" : num(b.issued - b.retired)}</dd>
          {account && <><dt>You hold</dt><dd>{num(b.mine)}</dd></>}
          <dt>Verifier</dt><dd><a href={`${EXPLORER}/address/${b.verifier}`} target="_blank" rel="noreferrer">{short(b.verifier)} ↗</a></dd>
        </dl>
        {b.mine > 0n && <div className="row"><a className="btn small" href={`#/retire/${b.id}`}>Retire</a><a className="btn small ghost" href={`#/transfer/${b.id}`}>Transfer</a></div>}
      </div>
    </article>
  );
}

export default function Explore() {
  const { batches = [], logError } = useChain();
  const [q, setQ] = useState(""), [method, setMethod] = useState(""), [year, setYear] = useState("");
  const uniq = (f: (b: Batch) => string) => [...new Set(batches.map(f))].sort();
  const shown = batches.filter((b) => (!method || b.methodology === method) && (!year || String(b.year) === year) &&
    `${b.id} ${b.projectId} ${b.methodology} ${b.region} ${b.verifier}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page eyebrow="Explore credits" title="Every batch, in the open" intro="All records below come from the contract. No wallet is needed to look.">
      <ChainState>
        {logError && <p className="fine">{logError}</p>}
        <div className="filters">
          <input aria-label="Search" placeholder="Search project, region, verifier…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Methodology" value={method} onChange={(e) => setMethod(e.target.value)}><option value="">All methodologies</option>{uniq((b) => b.methodology).map((m) => <option key={m}>{m}</option>)}</select>
          <select aria-label="Vintage year" value={year} onChange={(e) => setYear(e.target.value)}><option value="">All years</option>{uniq((b) => String(b.year)).map((y) => <option key={y}>{y}</option>)}</select>
        </div>
        {shown.length ? <div className="cards">{shown.map((b) => <BatchCard key={String(b.id)} b={b} />)}</div>
          : <div className="prompt"><h3>{batches.length ? "No batch matches your filters" : "No credits have been issued yet"}</h3><p>{batches.length ? "Try a different search." : "An authorised issuer can create the first batch from the Issue page."}</p></div>}
      </ChainState>
    </Page>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "../art";
import { contract, parseRetirements, reader, useChain, type Retirement } from "../chain";
import { EXPLORER } from "../config";
import { Loading, Notice, Page } from "../ui";
import { explain, num, short, when } from "../util";

export function CertificateCard({ r }: { r: Retirement }) {
  const { batches } = useChain();
  const [fallback, setFallback] = useState<{ projectId: string; region: string; vintageYear: bigint; methodology: string }>();
  const known = batches?.find((b) => b.id === r.batchId);
  useEffect(() => { if (!known) contract.batches(r.batchId).then(setFallback).catch(() => {}); }, [r.batchId, known]);
  const b = known ? { ...known, vintageYear: known.year } : fallback;
  return (
    <article className="certificate">
      <Logo />
      <p className="eyebrow">On-chain retirement record</p>
      <h2>{num(r.amount)} tonne{r.amount === 1n ? "" : "s"} of CO₂ credits retired</h2>
      <p className="quote">“{r.reason}”</p>
      <dl className="pairs">
        <dt>Batch</dt><dd>#{String(r.batchId)}</dd>
        {b && <><dt>Project</dt><dd>{b.projectId}</dd><dt>Category</dt><dd>{b.methodology}</dd><dt>Location</dt><dd>{b.region}</dd><dt>Vintage</dt><dd>{String(b.vintageYear)}</dd></>}
        <dt>Retired by</dt><dd className="mono">{r.retirer}</dd>
        <dt>Date</dt><dd>{when(r.time)}</dd>
        <dt>Transaction</dt><dd className="mono"><a href={`${EXPLORER}/tx/${r.tx}`} target="_blank" rel="noreferrer">{r.tx}</a></dd>
      </dl>
      <p className="fine">Records a retirement on the Sepolia test network. It is not an independent real-world carbon offset certification.</p>
      <div className="row noprint"><button className="btn small" onClick={() => print()}>Print / Save PDF</button><a className="btn small ghost" href={`#/certificate/${r.tx}`}>Permalink</a></div>
    </article>
  );
}

export function Certificate({ hash }: { hash?: string }) {
  const [list, setList] = useState<Retirement[]>(), [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setList(undefined); setError("");
    if (!/^0x[0-9a-fA-F]{64}$/.test(hash ?? "")) return setError("That is not a transaction hash.");
    reader.getTransactionReceipt(hash!).then((receipt) => {
      if (!live) return;
      const found = receipt?.status === 1 ? parseRetirements(receipt.logs) : [];
      found.length ? setList(found) : setError("No retirement from this contract was found in that transaction.");
    }).catch((e) => live && setError(explain(e)));
    return () => { live = false; };
  }, [hash]);
  return (
    <Page eyebrow="Verify" title="Retirement certificate">
      {error ? <Notice bad>{error}</Notice> : !list ? <Loading /> : list.map((r) => <CertificateCard key={r.index} r={r} />)}
      <p><a href="#/records">← All retirement records</a></p>
    </Page>
  );
}

export default function Records() {
  const { logs, logError, loading } = useChain();
  const [hash, setHash] = useState("");
  const go = (e: FormEvent) => { e.preventDefault(); if (hash.trim()) location.hash = `/certificate/${hash.trim()}`; };
  return (
    <Page eyebrow="Records" title="Retired, and on the record" intro="Anyone can inspect these. Open one to see its certificate, or paste a transaction hash.">
      <form className="filters" onSubmit={go}><input aria-label="Transaction hash" placeholder="Transaction hash (0x…)" value={hash} onChange={(e) => setHash(e.target.value)} /><button className="btn">Verify</button></form>
      {logError ? <Notice bad>{logError}</Notice> : !logs ? (loading ? <Loading label="Loading history…" /> : <p className="fine">History is unavailable.</p>) : logs.retirements.length ? (
        <ul className="activity">{logs.retirements.map((r) => (
          <li key={`${r.tx}-${r.index}`}>
            <span><b>{num(r.amount)}</b> credits · batch #{String(r.batchId)}<br /><small>{r.reason}</small></span>
            <span>{short(r.retirer)}<br /><small>{when(r.time)}</small></span>
            <a href={`#/certificate/${r.tx}`}>View certificate →</a>
          </li>))}</ul>
      ) : <div className="prompt"><p>No credits have been retired yet.</p></div>}
    </Page>
  );
}

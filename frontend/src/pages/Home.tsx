import { useEffect, useState } from "react";
import { Landscape } from "../art";
import { useChain } from "../chain";
import { Page } from "../ui";
import { num } from "../util";
import { useWallet } from "../wallet";

function Count({ to }: { to?: bigint }) {
  const [v, set] = useState(0n);
  useEffect(() => {
    if (to === undefined) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return set(to);
    let i = 0n;
    const t = setInterval(() => { i++; set((to * i) / 25n); if (i === 25n) clearInterval(t); }, 28);
    return () => clearInterval(t);
  }, [to]);
  return <>{to === undefined ? "—" : num(v)}</>;
}

function Stats() {
  const { batches, loading, error } = useChain();
  const retired = batches?.reduce((s, b) => s + b.retired, 0n);
  const issued = batches && batches.every((b) => b.issued !== undefined) ? batches.reduce((s, b) => s + b.issued!, 0n) : undefined;
  const items: [string, bigint | undefined][] = [
    ["Credits issued", issued], ["Credits retired", retired],
    ["In circulation", issued === undefined ? undefined : issued - retired!], ["Credit batches", batches && BigInt(batches.length)],
  ];
  const share = issued ? Number((retired! * 1000n) / issued) / 10 : undefined;
  return (
    <section className="dark stats">
      <div className="wrap">
        <div className="statgrid">{items.map(([l, v]) => <div key={l}><strong><Count to={v} /></strong><span>{l}</span></div>)}</div>
        {share !== undefined && <div className="meter" title={`${share}% retired`}><i style={{ width: `${share}%` }} /></div>}
        <p className="fine">{error ? error : loading && !batches ? "Reading the contract…" : `${share !== undefined ? `${share}% of issued credits are permanently retired. ` : ""}Read live from the Sepolia contract. One credit represents one tonne of CO₂. A dash means the value is unavailable.`}</p>
      </div>
    </section>
  );
}

const STEPS = [
  ["Issue", "An authorised issuer creates a batch of credits and records the project, method, place and year."],
  ["Hold & Transfer", "The owner keeps the credits or sends some to another wallet. Every move is public."],
  ["Retire", "To account for an offset, the owner retires credits. They are burned and can never return."],
  ["Verify", "Anyone can check the records and retirement events, with no account needed."],
];
const Timeline = () => (
  <ol className="timeline">{STEPS.map(([t, d], i) => <li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}</ol>
);

export const How = () => (
  <Page eyebrow="How it works" title="From a project to a permanent record" intro="A carbon credit stands for one tonne of CO₂ avoided or removed. Think of the blockchain as a public notebook that nobody can quietly rewrite.">
    <Timeline />
    <h2>Words you will see</h2>
    <dl>
      <dt>Wallet</dt><dd>An app such as MetaMask that holds your account and signs your actions.</dd>
      <dt>Batch</dt><dd>A group of credits from one project and one year.</dd>
      <dt>Gas</dt><dd>A small network fee. On Sepolia it is paid in free test ETH.</dd>
      <dt>Retire</dt><dd>Use a credit up for good, so the same tonne cannot be claimed twice.</dd>
    </dl>
  </Page>
);

export const About = () => (
  <Page eyebrow="About" title="Accountability you can check" intro="Carbon Credit DApp is a student-built platform for issuing, tracking, transferring and retiring carbon credits, using an ERC-1155 smart contract with role-based access.">
    <Mission />
    <h2>What it cannot do</h2>
    <p>The chain can stop a retired on-chain credit from being reused. It cannot prove that a real-world emission reduction happened, or stop the same project being registered elsewhere. Issuers are trusted, there is no link to a registry such as Verra, and the contract has not been audited.</p>
  </Page>
);

const Mission = () => (
  <div className="mission">
    {[["No double counting", "A retired credit is burned. It cannot be sold or claimed again."],
      ["Transparent ownership", "Balances and transfers are visible to anyone."],
      ["Permanent records", "Each retirement stores who, how many, why and when."],
      ["Traceability", "A credit always points back to its batch, project and verifier."],
      ["Accountability", "Only approved issuers can create credits, and each batch names its verifier."]].map(([t, d]) =>
      <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
  </div>
);

export default function Home() {
  const w = useWallet();
  return <>
    <section className="wrap hero">
      <div>
        <p className="eyebrow">Carbon accountability on Ethereum</p>
        <h1>Make every carbon credit <em>count.</em></h1>
        <p className="intro">A transparent blockchain-powered platform for issuing, tracking, transferring, and permanently retiring carbon credits.</p>
        <div className="row">
          <a className="btn" href="#/explore">Explore Carbon Credits</a>
          {w.account ? <a className="btn ghost" href="#/dashboard">Open Dashboard</a> : <button className="btn ghost" onClick={w.connect}>Connect Wallet</button>}
        </div>
      </div>
      <figure className="arch"><Landscape /><figcaption><b>1 credit = 1 tonne CO₂</b>Retire it once. It is gone for good.</figcaption></figure>
    </section>
    <Stats />
    <section className="wrap block"><p className="eyebrow">How it works</p><h2>Four steps, one honest trail</h2><Timeline /></section>
    <section className="sage"><div className="wrap block"><p className="eyebrow">Why it matters</p><h2>A tonne should only be claimed once</h2><Mission /></div></section>
  </>;
}

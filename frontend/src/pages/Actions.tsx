import { getAddress, isAddress, ZeroAddress } from "ethers";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useChain, parseRetirements, type Retirement } from "../chain";
import { useTx } from "../tx";
import { ChainState, Loading, NeedWallet, Notice, Page } from "../ui";
import { num, short } from "../util";
import { useWallet } from "../wallet";
import { CertificateCard } from "./Records";

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
const whole = (s: string) => (/^\d+$/.test(s) ? BigInt(s) : 0n);
const checkAddress = (s: string) => (!isAddress(s) ? "Enter a valid wallet address." : getAddress(s) === ZeroAddress ? "The zero address cannot receive credits." : "");

function useBatchPick(preset?: string) {
  const { batches = [] } = useChain();
  const owned = batches.filter((b) => b.mine > 0n);
  const [id, setId] = useState(preset ?? "");
  const batch = owned.find((b) => String(b.id) === id);
  const select = (
    <Field label="Credit batch">
      <select value={batch ? id : ""} onChange={(e) => setId(e.target.value)} required>
        <option value="">Choose a batch you own</option>
        {owned.map((b) => <option key={String(b.id)} value={String(b.id)}>#{String(b.id)} · {b.projectId} ({num(b.mine)} available)</option>)}
      </select>
    </Field>
  );
  return { batch, select, none: owned.length === 0 };
}

export function Transfer({ preset }: { preset?: string }) {
  const { account, onSepolia } = useWallet();
  const { send, busy } = useTx();
  const { batch, select, none } = useBatchPick(preset);
  const [to, setTo] = useState(""), [amount, setAmount] = useState(""), [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = whole(amount);
    const problem = !batch ? "Choose a batch." : checkAddress(to.trim()) || (getAddress(to.trim()) === account ? "Enter a wallet other than your own." : n <= 0n ? "Enter a whole number above zero." : n > batch.mine ? `You only hold ${num(batch.mine)}.` : "");
    setError(problem);
    if (problem) return;
    if (await send("Transfer credits", (c) => c.safeTransferFrom(account, getAddress(to.trim()), batch!.id, n, "0x"))) { setAmount(""); setTo(""); }
  };
  return (
    <Page eyebrow="Transfer" title="Pass credits on" intro="Send some or all of a batch to another wallet. Check the address carefully: a transfer cannot be undone by you.">
      <NeedWallet><ChainState>
        <form className="panel" onSubmit={submit} noValidate>
          {none && <Notice>You have no credits to transfer.</Notice>}
          {select}
          <Field label="Recipient wallet address"><input value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" spellCheck={false} /></Field>
          <Field label="Amount of credits" hint={batch && `Available: ${num(batch.mine)}`}><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          {error && <Notice bad>{error}</Notice>}
          <button className="btn" disabled={busy || none || !onSepolia}>Transfer credits</button>
        </form>
      </ChainState></NeedWallet>
    </Page>
  );
}

export function Retire({ preset }: { preset?: string }) {
  const { account, onSepolia } = useWallet();
  const { send, busy } = useTx();
  const { batch, select, none } = useBatchPick(preset);
  const [amount, setAmount] = useState(""), [reason, setReason] = useState(""), [error, setError] = useState("");
  const [done, setDone] = useState<Retirement>();
  const dialog = useRef<HTMLDialogElement>(null);
  const n = whole(amount);
  useEffect(() => { setDone(undefined); dialog.current?.close(); }, [account]);

  const review = (e: FormEvent) => {
    e.preventDefault();
    const problem = !batch ? "Choose a batch." : n <= 0n ? "Enter a whole number above zero." : n > batch.mine ? `You only hold ${num(batch.mine)}.` : !reason.trim() ? "Give a reason for the record." : "";
    setError(problem);
    if (!problem) dialog.current?.showModal();
  };
  const confirm = async () => {
    dialog.current?.close();
    const receipt = await send("Retire credits", (c) => c.retire(batch!.id, n, reason.trim()));
    if (receipt) { setDone(parseRetirements(receipt.logs)[0]); setAmount(""); setReason(""); }
  };
  return (
    <div className="retire">
      <Page eyebrow="Permanent retirement" title="Retire a tonne. For good." intro="Retiring burns your credits. They leave circulation and can never be transferred, sold or claimed again.">
        <NeedWallet><ChainState>
          <div className="split">
            <form className="panel" onSubmit={review} noValidate>
              {none && !done && <Notice>You have no credits to retire.</Notice>}
              {select}
              <Field label="Quantity to retire" hint={batch && `Available: ${num(batch.mine)}`}><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
              <Field label="Reason" hint="Stored publicly and permanently. Do not include personal information."><textarea rows={3} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Offsetting our 2026 event travel" /></Field>
              {error && <Notice bad>{error}</Notice>}
              <button className="btn gold" disabled={busy || none || !onSepolia}>{busy ? <Loading label="Working…" /> : "Retire Credits"}</button>
            </form>
            {done ? <CertificateCard r={done} /> : (
              <aside className="ring">
                <strong>{batch && n > 0n && n <= batch.mine ? num(n) : "0"}</strong>
                <span>tonnes of credits about to be retired</span>
                {batch && n > 0n && n <= batch.mine && <p>{num(batch.mine - n)} will remain in your wallet.</p>}
              </aside>
            )}
          </div>
        </ChainState></NeedWallet>
        <dialog ref={dialog}>
          <h2>This is permanent</h2>
          <p>You are retiring <b>{num(n)}</b> credit(s) from <b>{batch?.projectId}</b> (batch #{String(batch?.id ?? "")}) with wallet {account && short(account)}.</p>
          <p className="quote">“{reason}”</p>
          <p>Nobody, including you or the issuer, can reverse this.</p>
          <div className="row"><button className="btn gold" onClick={confirm}>Yes, retire permanently</button><button className="btn ghost" onClick={() => dialog.current?.close()}>Cancel</button></div>
        </dialog>
      </Page>
    </div>
  );
}

export function Issue() {
  const { account, onSepolia } = useWallet();
  const { isIssuer, loading } = useChain();
  const { send, busy } = useTx();
  const blank = { to: "", projectId: "", methodology: "", region: "", year: "", amount: "" };
  const [f, setF] = useState(blank), [error, setError] = useState("");
  const input = (key: keyof typeof blank, label: string, extra: object = {}) =>
    <Field label={label}><input value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...extra} /></Field>;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const year = Number(f.year), thisYear = new Date().getFullYear();
    const problem = checkAddress(f.to.trim()) || (!f.projectId.trim() || !f.methodology.trim() || !f.region.trim() ? "Fill in project ID, methodology and location."
      : !/^\d{4}$/.test(f.year) || year < 1990 || year > thisYear ? `Enter a vintage year from 1990 to ${thisYear}.` : whole(f.amount) <= 0n ? "Credit amount must be a whole number above zero." : "");
    setError(problem);
    if (problem) return;
    if (await send("Mint credits", (c) => c.mint(getAddress(f.to.trim()), f.projectId.trim(), f.methodology.trim(), f.region.trim(), year, whole(f.amount)))) setF(blank);
  };
  return (
    <Page eyebrow="Issuer only" title="Issue a new batch" intro="Only wallets with the issuer role can create credits. The contract enforces this, not just this page.">
      <NeedWallet>
        {!isIssuer ? (loading ? <Loading label="Checking your role…" /> : <div className="prompt"><h3>This wallet is not an issuer</h3><p>Switch to an authorised wallet in MetaMask to mint credits.</p></div>) : (
          <form className="panel two" onSubmit={submit} noValidate>
            <div className="wide">{input("to", "Recipient wallet address", { placeholder: "0x…", spellCheck: false })}
              <button type="button" className="link" onClick={() => setF({ ...f, to: account! })}>Use my address</button></div>
            {input("projectId", "Project ID", { placeholder: "solar-farm-pune-01", maxLength: 80 })}
            {input("methodology", "Methodology / category", { placeholder: "Renewable Energy (Solar)", maxLength: 80, list: "methods" })}
            <datalist id="methods">{["Renewable Energy (Solar)", "Renewable Energy (Wind)", "Afforestation", "Mangrove / Blue Carbon", "Hydropower"].map((m) => <option key={m} value={m} />)}</datalist>
            {input("region", "Project location", { placeholder: "Maharashtra, India", maxLength: 80 })}
            {input("year", "Vintage year", { inputMode: "numeric", maxLength: 4 })}
            {input("amount", "Credit amount (tonnes)", { inputMode: "numeric" })}
            <div className="wide">{error && <Notice bad>{error}</Notice>}<button className="btn" disabled={busy || !onSepolia}>Mint Credits</button></div>
          </form>
        )}
      </NeedWallet>
    </Page>
  );
}

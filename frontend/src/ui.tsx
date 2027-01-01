import type { ReactNode } from "react";
import { useChain } from "./chain";
import { useWallet } from "./wallet";

export const Notice = ({ children, bad }: { children: ReactNode; bad?: boolean }) => <div className={`notice ${bad ? "bad" : ""}`}>{children}</div>;
export const Loading = ({ label = "Reading the blockchain…" }) => <p className="loading"><span className="spin" /> {label}</p>;

export const Page = ({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: ReactNode }) => (
  <div className="wrap page">
    <p className="eyebrow">{eyebrow}</p><h1>{title}</h1>
    {intro && <p className="intro">{intro}</p>}
    {children}
  </div>
);

export function ChainState({ children }: { children: ReactNode }) {
  const { batches, error, loading, refresh } = useChain();
  return <>
    {error && <Notice bad>{error} <button className="link" onClick={() => refresh()}>Try again</button></Notice>}
    {batches ? children : loading && <Loading />}
  </>;
}

export function NeedWallet({ children }: { children: ReactNode }) {
  const w = useWallet();
  if (!w.account) return (
    <div className="prompt"><h3>Connect your wallet</h3><p>Connect MetaMask on Sepolia to see your credits and sign transactions.</p>
      <button className="btn" onClick={w.connect} disabled={w.busy}>{w.busy ? "Connecting…" : "Connect Wallet"}</button></div>
  );
  return <>{children}</>;
}

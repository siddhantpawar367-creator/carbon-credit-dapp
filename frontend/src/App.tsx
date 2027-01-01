import { useEffect, useState } from "react";
import { Logo } from "./art";
import { ADDRESS, EXPLORER } from "./config";
import Dashboard from "./pages/Dashboard";
import Explore from "./pages/Explore";
import Home, { About, How } from "./pages/Home";
import { Issue, Retire, Transfer } from "./pages/Actions";
import Records, { Certificate } from "./pages/Records";
import { Notice } from "./ui";
import { short } from "./util";
import { useWallet } from "./wallet";

const NAV = [["", "Home"], ["explore", "Explore Credits"], ["how", "How It Works"], ["about", "About"], ["dashboard", "Dashboard"]];
const APP = [["dashboard", "Overview"], ["transfer", "Transfer"], ["retire", "Retire"], ["issue", "Issue"], ["records", "Records"]];
const read = () => location.hash.replace(/^#\/?/, "").split("/");

export default function App() {
  const [[page, arg], setRoute] = useState(read);
  const [open, setOpen] = useState(false);
  const w = useWallet();
  useEffect(() => {
    const on = () => { setRoute(read()); setOpen(false); scrollTo(0, 0); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  const inApp = APP.some(([p]) => p === page) || page === "certificate";
  const view = { explore: <Explore />, how: <How />, about: <About />, dashboard: <Dashboard />, transfer: <Transfer key={arg} preset={arg} />,
    retire: <Retire key={arg} preset={arg} />, issue: <Issue />, records: <Records />, certificate: <Certificate hash={arg} /> }[page] ?? <Home />;

  return <>
    <header className="nav">
      <div className="wrap">
        <a className="brand" href="#/"><Logo /><span>Carbon Credit <em>DApp</em></span></a>
        <button className="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        <div className={`navlinks ${open ? "open" : ""}`}>
          <nav>{NAV.map(([p, l]) => <a key={p} href={`#/${p}`} className={page === p || (p === "dashboard" && inApp) ? "on" : ""}>{l}</a>)}</nav>
          {w.account ? (
            <div className="walletchip">
              <span className={`dot ${w.onSepolia ? "" : "off"}`} />
              <span><b>{short(w.account)}</b><small>{w.onSepolia ? "Sepolia" : `Wrong network (${w.chainId})`}</small></span>
              <button className="link" onClick={w.disconnect}>Disconnect</button>
            </div>
          ) : <button className="btn small" onClick={w.connect} disabled={w.busy}>{w.busy ? "Connecting…" : "Connect Wallet"}</button>}
        </div>
      </div>
    </header>
    <div className="wrap banners">
      {w.error && <Notice bad>{w.error}</Notice>}
      {w.account && !w.onSepolia && <Notice bad>Your wallet is not on Sepolia. <button className="btn small" onClick={w.switchNetwork}>Switch to Sepolia</button></Notice>}
    </div>
    {inApp && <div className="wrap subnav">{APP.map(([p, l]) => <a key={p} href={`#/${p}`} className={page === p ? "on" : ""}>{l}</a>)}</div>}
    <main>{view}</main>
    <footer>
      <div className="wrap">
        <span><b>Carbon Credit DApp</b> · A learning project on the Sepolia testnet. Not audited, and not a real-world offset registry.</span>
        <a href={`${EXPLORER}/address/${ADDRESS}#code`} target="_blank" rel="noreferrer">Verified contract {short(ADDRESS)} ↗</a>
      </div>
    </footer>
  </>;
}

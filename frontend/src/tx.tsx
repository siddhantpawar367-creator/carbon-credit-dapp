import { Contract, type ContractTransactionReceipt, type ContractTransactionResponse } from "ethers";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useChain } from "./chain";
import { ABI, ADDRESS, EXPLORER } from "./config";
import { explain, short } from "./util";
import { useWallet } from "./wallet";

type Status = { state: "idle" | "wallet" | "pending" | "done" | "failed"; label: string; hash?: string; message?: string };
type Tx = { busy: boolean; send(label: string, call: (c: Contract) => Promise<ContractTransactionResponse>): Promise<ContractTransactionReceipt | undefined> };
const Ctx = createContext<Tx>(null!);
export const useTx = () => useContext(Ctx);

export function TxProvider({ children }: { children: ReactNode }) {
  const [s, set] = useState<Status>({ state: "idle", label: "" });
  const wallet = useWallet();
  const { refresh } = useChain();
  const latestRefresh = useRef(refresh);
  latestRefresh.current = refresh; // the account may change while a transaction is pending
  const busy = s.state === "wallet" || s.state === "pending";

  const send: Tx["send"] = async (label, call) => {
    if (busy) return;
    let hash: string | undefined;
    set({ state: "wallet", label });
    try {
      if (!wallet.onSepolia) throw new Error("Switch your wallet to Sepolia first.");
      const tx = await call(new Contract(ADDRESS, ABI, await wallet.signer()));
      hash = tx.hash;
      set({ state: "pending", label, hash });
      let receipt;
      try { receipt = await tx.wait(); }
      catch (e: any) {
        // a "speed up" in the wallet replaces the transaction but still succeeds
        if (e?.code !== "TRANSACTION_REPLACED" || e.cancelled) throw e;
        receipt = e.receipt; hash = receipt.hash;
      }
      set({ state: "done", label, hash });
      latestRefresh.current(receipt!.blockNumber);
      return receipt!;
    } catch (e) {
      set({ state: "failed", label, hash, message: explain(e) });
    }
  };

  const text = { idle: "", wallet: "Confirm in your wallet…", pending: "Waiting for confirmation…", done: "Confirmed on-chain.", failed: s.message }[s.state];
  return (
    <Ctx.Provider value={{ busy, send }}>
      {children}
      {s.state !== "idle" && (
        <div className={`toast ${s.state}`} role="status">
          {busy && <span className="spin" />}
          <div>
            <strong>{s.label}</strong>
            <p>{text}</p>
            {s.hash && <a href={`${EXPLORER}/tx/${s.hash}`} target="_blank" rel="noreferrer">{short(s.hash)} on Etherscan ↗</a>}
          </div>
          {!busy && <button className="close" aria-label="Dismiss" onClick={() => set({ state: "idle", label: "" })}>×</button>}
        </div>
      )}
    </Ctx.Provider>
  );
}

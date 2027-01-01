// All reads go through a public Sepolia RPC, so visitors can explore without a wallet.
import { Contract, Interface, JsonRpcProvider, Network, ZeroAddress, type Log } from "ethers";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ABI, ADDRESS, CHAIN_ID, DEPLOY_BLOCK, RPC_URL } from "./config";
import { explain } from "./util";
import { useWallet } from "./wallet";

const network = Network.from(CHAIN_ID);
export const reader = new JsonRpcProvider(RPC_URL, network, { staticNetwork: network, batchMaxCount: 10 });
export const contract = new Contract(ADDRESS, ABI, reader);
const iface = new Interface(ABI);

export type Batch = {
  id: bigint; projectId: string; methodology: string; region: string; year: bigint; verifier: string;
  retired: bigint; issued?: bigint; mine: bigint; myRetired: bigint;
};
export type Move = { batchId: bigint; from: string; to: string; amount: bigint; tx: string; block: number; index: number };
export type Retirement = { batchId: bigint; retirer: string; amount: bigint; reason: string; time: number; tx: string; index: number };
type Logs = { issued: Map<bigint, bigint>; moves: Move[]; retirements: Retirement[] };
type Data = { batches?: Batch[]; logs?: Logs; isIssuer: boolean; loading: boolean; error: string; logError: string; refresh(minBlock?: number): Promise<void> };

export function parseRetirements(logs: readonly Log[]): Retirement[] {
  return logs.flatMap((l) => {
    if (l.address.toLowerCase() !== ADDRESS.toLowerCase()) return [];
    const p = iface.parseLog(l);
    if (p?.name !== "CreditRetired") return [];
    const a = p.args;
    return [{ batchId: a.batchId, retirer: a.retirer, amount: a.amount, reason: a.reason, time: Number(a.timestamp), tx: l.transactionHash, index: l.index }];
  });
}

// Public RPCs limit the block range of one log query, so read in chunks and halve on refusal.
async function fetchLogs(from: number, to: number) {
  const out: Log[] = [];
  let step = 40000;
  while (from <= to) {
    const end = Math.min(to, from + step - 1);
    try {
      out.push(...(await reader.getLogs({ address: ADDRESS, fromBlock: from, toBlock: end })));
      from = end + 1;
    } catch (e) {
      if (step <= 500) throw e;
      step = Math.floor(step / 2);
    }
  }
  return out;
}

function decode(raw: Log[]): Logs {
  const issued = new Map<bigint, bigint>();
  const moves: Move[] = [];
  for (const l of raw) {
    const p = iface.parseLog(l);
    if (!p) continue;
    const base = { tx: l.transactionHash, block: l.blockNumber, index: l.index };
    if (p.name === "CreditIssued") issued.set(p.args.batchId, p.args.amount);
    if (p.name === "TransferSingle") moves.push({ ...base, batchId: p.args.id, from: p.args.from, to: p.args.to, amount: p.args.value });
    if (p.name === "TransferBatch") p.args.ids.forEach((id: bigint, i: number) =>
      moves.push({ ...base, batchId: id, from: p.args.from, to: p.args.to, amount: p.args[4][i] }));
  }
  return { issued, moves: moves.reverse(), retirements: parseRetirements(raw).reverse() };
}

const Ctx = createContext<Data>(null!);
export const useChain = () => useContext(Ctx);

export function ChainProvider({ children }: { children: ReactNode }) {
  const { account } = useWallet();
  const [state, setState] = useState<Omit<Data, "refresh">>({ isIssuer: false, loading: true, error: "", logError: "" });
  const run = useRef(0);
  const cache = useRef<{ upTo: number; raw: Log[] }>({ upTo: DEPLOY_BLOCK - 1, raw: [] });

  const refresh = useCallback(async (minBlock = 0) => {
    const me = ++run.current;
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      // After a transaction, wait until the read node has caught up with the wallet's node.
      let head = await reader.send("eth_blockNumber", []).then(Number);
      for (let i = 0; head < minBlock && i < 15; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        head = await reader.send("eth_blockNumber", []).then(Number);
      }
      const at = { blockTag: head };
      const next: bigint = await contract.nextBatchId(at);
      const ids = Array.from({ length: Number(next) - 1 }, (_, i) => BigInt(i + 1));
      const batches: Batch[] = await Promise.all(ids.map(async (id) => {
        const [b, retired, mine, myRetired] = await Promise.all([
          contract.batches(id, at), contract.totalRetired(id, at),
          account ? contract.balanceOf(account, id, at) : 0n,
          account ? contract.retiredBy(account, id, at) : 0n,
        ]);
        return { id, projectId: b.projectId, methodology: b.methodology, region: b.region, year: b.vintageYear, verifier: b.verifier, retired, mine, myRetired };
      }));
      const isIssuer: boolean = account ? await contract.hasRole(await contract.ISSUER_ROLE(), account) : false;
      if (me !== run.current) return;
      setState((s) => ({ ...s, batches, isIssuer }));

      try {
        const c = cache.current;
        if (head > c.upTo) {
          const fresh = await fetchLogs(c.upTo + 1, head);
          // another refresh may have advanced the cache while we were waiting
          if (cache.current === c) cache.current = { upTo: head, raw: [...c.raw, ...fresh] };
        }
        const logs = decode(cache.current.raw);
        if (me !== run.current) return;
        setState({ batches: batches.map((b) => ({ ...b, issued: logs.issued.get(b.id) })), logs, isIssuer, loading: false, error: "", logError: "" });
      } catch (e) {
        if (me === run.current) setState((s) => ({ ...s, logs: undefined, loading: false, logError: "Event history could not be loaded: " + explain(e) }));
      }
    } catch (e) {
      if (me === run.current) setState((s) => ({ ...s, loading: false, error: "Could not read from Sepolia: " + explain(e) }));
    }
  }, [account]);

  useEffect(() => {
    setState((s) => ({ ...s, isIssuer: false, batches: s.batches?.map((b) => ({ ...b, mine: 0n, myRetired: 0n })) }));
    refresh();
  }, [refresh]);

  return <Ctx.Provider value={{ ...state, refresh }}>{children}</Ctx.Provider>;
}
export const isZero = (a: string) => a === ZeroAddress;

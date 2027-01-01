import { BrowserProvider, getAddress } from "ethers";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { CHAIN_HEX, CHAIN_ID, EXPLORER } from "./config";
import { explain } from "./util";

type Wallet = {
  account?: string; chainId?: bigint; onSepolia: boolean; error: string; busy: boolean;
  connect(): Promise<void>; disconnect(): Promise<void>; switchNetwork(): Promise<void>;
  signer(): ReturnType<BrowserProvider["getSigner"]>;
};
const Ctx = createContext<Wallet>(null!);
export const useWallet = () => useContext(Ctx);
const eth = () => (window as any).ethereum;
const OFF = "cc-disconnected";

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string>();
  const [chainId, setChainId] = useState<bigint>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = (list: string[]) => setAccount(list[0] ? getAddress(list[0]) : undefined);

  useEffect(() => {
    const p = eth();
    if (!p) return;
    const onAccounts = (a: string[]) => { if (!sessionStorage.getItem(OFF)) apply(a); };
    const onChain = (id: string) => setChainId(BigInt(id));
    p.request({ method: "eth_chainId" }).then(onChain).catch(() => {});
    p.request({ method: "eth_accounts" }).then(onAccounts).catch(() => {});
    p.on?.("accountsChanged", onAccounts);
    p.on?.("chainChanged", onChain);
    return () => { p.removeListener?.("accountsChanged", onAccounts); p.removeListener?.("chainChanged", onChain); };
  }, []);

  const connect = useCallback(async () => {
    setError("");
    if (!eth()) return setError("MetaMask was not found. Install the extension (or open this site in the MetaMask app browser) and reload.");
    setBusy(true);
    try {
      sessionStorage.removeItem(OFF);
      apply(await eth().request({ method: "eth_requestAccounts" }));
      setChainId(BigInt(await eth().request({ method: "eth_chainId" })));
    } catch (e) { setError(explain(e)); }
    finally { setBusy(false); }
  }, []);

  const disconnect = useCallback(async () => {
    sessionStorage.setItem(OFF, "1");
    setAccount(undefined);
    await eth()?.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] }).catch(() => {});
  }, []);

  const switchNetwork = useCallback(async () => {
    setError("");
    try {
      await eth().request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
    } catch (e: any) {
      if (e?.code !== 4902) return setError(explain(e));
      await eth().request({ method: "wallet_addEthereumChain", params: [{
        chainId: CHAIN_HEX, chainName: "Sepolia", rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
        nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 }, blockExplorerUrls: [EXPLORER],
      }] }).catch((x: unknown) => setError(explain(x)));
    }
    setChainId(BigInt(await eth().request({ method: "eth_chainId" })));
  }, []);

  const signer = useCallback(() => new BrowserProvider(eth()).getSigner(account), [account]);

  return <Ctx.Provider value={{ account, chainId, onSepolia: chainId === CHAIN_ID, error, busy, connect, disconnect, switchNetwork, signer }}>{children}</Ctx.Provider>;
}

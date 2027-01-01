export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const num = (n: bigint) => n.toLocaleString("en-IN");
export const when = (t?: number) => (t ? new Date(t * 1000).toLocaleString() : "Date unavailable");

const NAMED: Record<string, string> = {
  AccessControlUnauthorizedAccount: "This wallet does not have the issuer role.",
  ERC1155InsufficientBalance: "You do not hold enough credits in this batch.",
  ERC1155InvalidReceiver: "That recipient cannot receive these credits (it may be a contract without ERC-1155 support).",
};

export function explain(e: any): string {
  if (e?.code === 4001 || e?.code === "ACTION_REJECTED") return "You rejected the request in your wallet.";
  if (e?.code === -32002) return "MetaMask already has a request open. Check the extension.";
  if (e?.code === "INSUFFICIENT_FUNDS") return "Not enough Sepolia ETH to pay for gas.";
  return NAMED[e?.revert?.name] ?? e?.reason ?? e?.shortMessage ?? e?.message ?? "Something went wrong.";
}

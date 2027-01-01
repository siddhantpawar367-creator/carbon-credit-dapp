import abi from "./contract/abi.json";

const env = import.meta.env;
export const ABI = abi;
export const CHAIN_ID = 11155111n;
export const CHAIN_HEX = "0xaa36a7";
export const ADDRESS: string = env.VITE_CONTRACT_ADDRESS || "0x298E9270f960318CD238fC44dc678778142a6dc7";
export const DEPLOY_BLOCK = Number(env.VITE_DEPLOY_BLOCK ?? 12398378);
export const RPC_URL: string = env.VITE_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
export const EXPLORER = "https://sepolia.etherscan.io";

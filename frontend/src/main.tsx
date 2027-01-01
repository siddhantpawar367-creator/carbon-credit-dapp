import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ChainProvider } from "./chain";
import { TxProvider } from "./tx";
import { WalletProvider } from "./wallet";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WalletProvider><ChainProvider><TxProvider><App /></TxProvider></ChainProvider></WalletProvider>
  </StrictMode>
);

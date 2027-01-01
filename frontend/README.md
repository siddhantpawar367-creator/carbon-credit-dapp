# Carbon Credit DApp: frontend

React, Vite, TypeScript and Ethers.js, connected to the verified Sepolia contract
`0x298E9270f960318CD238fC44dc678778142a6dc7`.

## Run
```
npm install
npm run dev
```
Open the address it prints (normally http://localhost:5173) in a browser with MetaMask.

## Build
`npm run build` writes a static site to `dist/`, which any static host can serve.

## Notes
- Reads use a public Sepolia RPC. To change it, copy `.env.example` to `.env` and set `VITE_RPC_URL`.
  Everything prefixed `VITE_` is public, so never put a private key there.
- The contract stores no "total issued" figure, so it is read from `CreditIssued` events.
- Minting needs a wallet with `ISSUER_ROLE`.
- Illustrations are original SVG drawn in code. Fonts load from Google Fonts.

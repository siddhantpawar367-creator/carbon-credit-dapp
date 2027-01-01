# 🌱 Carbon Credit Ledger
 
### One tonne. One claim. Then it's gone.
 
![Solidity](https://img.shields.io/badge/Solidity-0.8-363636?logo=solidity)
![Hardhat](https://img.shields.io/badge/Hardhat-3-yellow)
![Tests](https://img.shields.io/badge/tests-11%20passing-brightgreen)
![Token](https://img.shields.io/badge/token-ERC--1155-blue)
 
A carbon credit stands for one tonne of CO₂ avoided or removed. If the same tonne is claimed twice, the climate gains nothing the second time. This smart contract makes a used credit **impossible to use again**.
 
---

## 🚀 Live demo

**[carbon-credit-dapp-psi.vercel.app](https://carbon-credit-dapp-psi.vercel.app/)**

Browse credits without a wallet. To transfer or retire, connect MetaMask on Sepolia. Minting is limited to authorised issuers.

## 🌐 Live on Sepolia

**Contract:** [`0x298E9270f960318CD238fC44dc678778142a6dc7`](https://sepolia.etherscan.io/address/0x298E9270f960318CD238fC44dc678778142a6dc7#code) (verified)

## 🔄 The life of a credit
 
```mermaid
flowchart LR
    A[🌞 Climate project] -->|Issuer mints| B[🪙 Credit issued]
    B -->|Transfer| C[🤝 New owner]
    C -->|Transfer| C
    B -->|Retire| D[🔥 Burned forever]
    C -->|Retire| D
    D --> E[📜 Certificate on-chain]
```
 
## 🎭 Who does what
 
| Role | Can do |
|---|---|
| 🛡️ **Admin** | Grant or remove the issuer role |
| ✅ **Issuer** | Mint new credit batches |
| 👛 **Holder** | Transfer or retire their own credits |
| 🔍 **Anyone** | Verify every batch and retirement |
 
## 🧬 What each batch remembers
 
`projectId` · `methodology` · `region` · `vintageYear` · `verifier`
 
Each batch has its own ID, so a 2026 solar credit never mixes with a 2025 wind credit.
 
## ⚙️ Core functions
 
| Function | What happens |
|---|---|
| `mint()` | Creates a batch and records its details |
| `safeTransferFrom()` | Moves credits between wallets |
| `retire()` | Burns credits, records the amount and emits `CreditRetired` with a reason and timestamp |
 
## 🧪 Proven by tests
 
- 🚫 Strangers cannot mint
- 🚫 Empty batches are rejected
- 🚫 You cannot retire what you don't own
- 🚫 Non-existent batches cannot be retired
- 🔒 **Retired credits can never be transferred again**
 
## 🚀 Run it yourself
 
```bash
git clone https://github.com/siddhantpawar367-creator/carbon-credit-dapp.git
cd carbon-credit-dapp
npm install --legacy-peer-deps
npx hardhat build
npx hardhat test mocha
```
 
## 🧱 Built with
 
Solidity · OpenZeppelin · Hardhat 3 · TypeScript · Mocha · Ethers.js
 
## 🗺️ Roadmap
 
- [x] Design
- [x] Smart contract
- [x] Tests
- [x] Deploy to Sepolia
- [x] Web interface
- [ ] Marketplace
 
## ⚠️ Honest limitations
 
This is a learning project and has not been audited. The issuer is simulated, with no connection to a real registry such as Verra. The chain can stop an on-chain credit being reused, but it cannot prove that the real-world emission reduction happened.
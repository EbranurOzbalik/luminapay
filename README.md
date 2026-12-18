# LuminaPay

LuminaPay is a minimal React + TypeScript + Vite dApp demo for Stellar Testnet. It connects to Freighter, displays the connected wallet's Testnet XLM balance, builds a payment transaction, asks Freighter to sign it, and submits the signed transaction through Horizon Testnet.

This project is built for the Stellar Journey to Mastery Level 1 - White Belt submission as a simple payment dApp.

## Live Demo

[Open LuminaPay on GitHub Pages](https://ebranurozbalik.github.io/luminapay/)

## Features

- Detects whether Freighter is installed.
- Connects and disconnects a Freighter wallet.
- Displays the connected Stellar public key.
- Fetches and refreshes Testnet XLM balance from Horizon.
- Funds the connected account with Friendbot on Testnet.
- Opens the connected account on Stellar Expert Testnet explorer.
- Sends Testnet XLM to a recipient address.
- Copies the connected public key and submitted transaction hash.
- Clears the payment form after a successful transaction.
- Includes a White Belt submission readiness panel.
- Provides quick amount buttons and live payment validation.
- Shows a payment preview with estimated fee and remaining balance.
- Shows loading, success, and error states.
- Responsive single-page UI.

## White Belt Requirements Coverage

- Wallet setup: Freighter wallet integration on Stellar Testnet.
- Wallet connection: Connect and disconnect wallet flows.
- Balance handling: Fetches and displays the connected wallet's native XLM balance.
- Transaction flow: Sends XLM on Stellar Testnet with Freighter signing.
- Transaction feedback: Shows success or failure state and displays the transaction hash.
- Development standards: React components, service layer, TypeScript types, input validation, and try/catch error handling.

## Tech Stack

- React
- TypeScript
- Vite
- Stellar SDK (`@stellar/stellar-sdk`)
- Freighter API (`@stellar/freighter-api`)
- Lucide React (`lucide-react`)
- Stellar Horizon Testnet

## Setup Instructions

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Automated Checks

Use Node.js 22 (also used by the deployment workflow). Run the service tests:

```bash
npm test
```

Tests cover Freighter detection and authorization, account/network changes before signing,
XLM amount precision, Horizon error messages, and Friendbot failures and timeouts.
Wallet and network responses are mocked: these checks do not send transactions or replace
a manual Testnet check with the Freighter extension. GitHub Pages deployment runs these
tests before building and publishing the app.

## Freighter Testnet Requirement

Install the Freighter browser extension and switch it to Stellar Testnet before using LuminaPay. The connected account must exist on Testnet and hold Testnet XLM. You can fund a Testnet account with Friendbot from the Stellar Laboratory or other official Stellar Testnet tools.

## Submission Notes

- Project idea: Simple Payment dApp.
- Network: Stellar Testnet.
- Horizon endpoint: `https://horizon-testnet.stellar.org`.
- Repository requirement: publish this project as a public GitHub repository before submitting.

## Screenshots

### Wallet Connected and Balance Displayed

![Wallet connected and balance displayed](screenshots/wallet-connected.png)

### Successful Testnet Transaction

The transaction was signed with Freighter and submitted successfully on Stellar Testnet.

### Transaction Result

![Transaction result with hash](screenshots/transaction-result.png)

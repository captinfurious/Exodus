# Exodus Wallet

A desktop crypto wallet UI with a dark navy and purple theme, built with Vite + React 18 and plain CSS.

Your wallet state, balances, and transactions are stored locally in your browser's `localStorage`.

## Features

- Onboarding welcome screen ("Create a new wallet" / "Import wallet")
- Portfolio dashboard with total balance, 24h change, price ticker, and chart
- 20 assets (BTC, ETH, SOL, USDC, …) with search, sort, and detail screens
- Price chart per asset
- Buy and sell crypto against a USD cash balance
- Swap between assets at market rates
- Send to any address and receive via QR code or address
- Markets overview with sparklines
- Activity and transaction history
- Settings with a portfolio reset option
- Responsive persistence via `localStorage` (key `exodus-clone-state-v1`)

## Add money

The **Add Money** menu is the main way to fund your wallet:

- **Header (top right):** click the prominent **Add Money** button next to the cash balance chip.
- **Portfolio screen:** click the **Add money** call-to-action.
- **Buy / Sell screen:** click **Add money**.

In the modal, choose:
- **Add USD cash** — preset amounts ($100, $1,000, $10,000, $100,000) or a custom amount.
- **Add crypto** — pick an asset, use asset-specific presets or a custom amount.

Confirm to credit your balance instantly. You can also reset everything in **Settings → Reset portfolio**.

## Requirements

- Node.js 26 and npm 11 (dependencies already installed in the project; run `npm install` if you start from a clean checkout)

## Run

```bash
cd /home/captin/ExodusClone
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`.

Or use the helper script:

```bash
./run.sh
```

## Build

```bash
npm run build
npm run preview
```

The production build is written to `dist/`.

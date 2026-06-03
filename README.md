# Sector Finder

Sector Finder is a Next.js research dashboard for spotting sector, theme, ETF, and crypto rotation. It combines free market data sources into heat rankings, rotation candidates, data-quality notes, and asset drilldowns.

## What It Does

- Scores sectors and themes with momentum, relative strength, volume trend, flow proxy, and outflow risk.
- Separates confirmed rotation candidates from overheated leaders.
- Shows representative assets and drilldowns for each basket.
- Uses fallback data when live free APIs are unavailable.
- Keeps the product boundary clear: research and analysis only, not financial advice or trade execution.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Recharts
- Vitest

## Data Sources

The app uses public/free market data sources such as Yahoo Finance chart data, Nasdaq historical data, Stooq, CoinGecko, and Binance public endpoints. Alpha Vantage is optional and only used when `ALPHA_VANTAGE_API_KEY` is configured.

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Optional Environment Variables

Copy `.env.example` to `.env.local` if you want to configure optional providers.

```bash
ALPHA_VANTAGE_API_KEY=
```

## Scripts

```bash
npm run lint
npm test
npm run build
```

## Public Safety Notes

- No API keys or secrets are required for the default fallback/free-data experience.
- Do not commit `.env`, `.env.local`, `node_modules`, `.next`, `dist`, or build outputs.
- If deployed with a real `ALPHA_VANTAGE_API_KEY`, protect or rate-limit the refresh endpoint to avoid unnecessary quota usage.


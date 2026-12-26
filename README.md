# NEXUS Scout — Solana Token Scanner

A focused, read-only Solana token scanner. Users paste a mint address and receive a report covering mint/freeze authorities, token supply, largest token accounts, indexed DEX markets and transparent heuristic risk observations.

## Deploy to Netlify

1. Create a new Git repository and upload this project, or connect your existing repository to Netlify.
2. In Netlify choose **Add new site → Import an existing project** and select the repository.
3. Build settings are in `netlify.toml`: build command `npm run build`, publish directory `.next`, Netlify Next.js plugin enabled.
4. In **Site configuration → Environment variables**, add `SOLANA_RPC_URL` with your Helius Solana mainnet HTTPS RPC URL.
5. Deploy. The scanner API runs as a Netlify function through the Next.js runtime.

Do not put the RPC key in frontend code or commit it to Git. The `.env.example` file is only a template.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
# Edit .env.local and add your Helius RPC URL
npm run dev
```

Open http://localhost:3000.

## Build checks

```bash
npm run typecheck
npm run build
```

## API

`POST /api/scan`

```json
{ "mint": "SolanaTokenMintAddress" }
```

`GET /api/health` reports whether the server has an RPC URL configured.

## What the scanner checks

- SPL mint account data and token program owner
- Token supply and decimals
- Mint authority and freeze authority status
- Largest token accounts and their token-account owner where available
- DexScreener indexed Solana markets, price, liquidity and 24-hour volume
- A simple, explainable rule-based risk signal

## Important limitations

- This is a screening tool, not an audit, guarantee of safety, or investment recommendation.
- Largest token accounts are not necessarily unique beneficial owners.
- The heuristic score is not a probability of fraud or loss.
- DexScreener data can be delayed or unavailable.
- The current mint parser reads the standard SPL mint layout; Token-2022 extension features are not fully interpreted.
- Add durable rate limiting and monitoring before sharing widely. Public serverless endpoints can incur RPC costs.
- Keep `SOLANA_RPC_URL` private and set it in Netlify environment variables.

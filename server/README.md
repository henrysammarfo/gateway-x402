# GATEWAY x402 API (Hono)

Algorand Exact AVM resource server for the Global x402 Challenge.

## Run locally

```bash
cd server
npm install
npm run migrate
npm run index-once
npm run start
```

Default: http://localhost:8787

## Routes

| Route | Auth | Notes |
|-------|------|-------|
| `GET /health` | free | readiness |
| `GET /registry` | free | cleaned catalog |
| `POST /register` | free | manual submit |
| `GET /discover?q=` | **0.001 USDC** | ranked discovery + bazaar + `x402-global-challenge` |
| `POST /probe` | **0.002 USDC** | Exact AVM probe |
| `GET /.well-known/x402.json` | free | machine identity |
| `GET /openapi.json` | free | OpenAPI |
| `GET /llms.txt` | free | LLM instructions |

## Env

Reads repo-root `.env` (`GATEWAY_WALLET_ADDRESS`, `DATABASE_URL`, `ALGORAND_NETWORK=testnet`, …).

## Deploy (Vercel)

Deploy the `server/` folder as a Vercel project (root directory = `server`). Set the same env vars. Then set `GATEWAY_PUBLIC_URL`.

## Smoke

```bash
npm run smoke:unpaid   # expects HTTP 402 on /discover
```

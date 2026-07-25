# Entrant benefit — one-pager

For Global x402 Challenge builders (and leaderboard merchants).

## What you get

1. **Discovery** — GATEWAY cleans and ranks alive Algorand x402 endpoints so agents do not scrape raw facilitator dumps.
2. **Orchestrate** — clients Exact-pay GATEWAY; GATEWAY can pay **your** peer endpoint (you earn usage; you keep your wallet).
3. **Default rail** — one free manifesto for agents: `GET https://gateway-x402.vercel.app/rail`
4. **Skill / OpenClaw** — https://github.com/henrysammarfo/gateway-x402/blob/main/SKILL.md

## What we do not need

- Your mnemonic
- To replace GoPlausible facilitator
- Fake “organic” volume from our soak wallets

## 5-minute integrate

```bash
# See the rail
curl -s https://gateway-x402.vercel.app/rail | head

# Free catalog
curl -s "https://gateway-x402.vercel.app/registry" | head

# Agents: Exact-pay /discover after reading accepts[]
# Tag your endpoint: x402-global-challenge (official challenge guide)
```

Add peer blurb: [`peer-readme-snippet.md`](./peer-readme-snippet.md)

## Pitch line (Discord / SJ groups)

> Ship your paid endpoint as usual. Point agents at GATEWAY `/rail` so they find you ranked-alive — and `/orchestrate` can settle to you. We are the pond hop, not a wallet hijack.

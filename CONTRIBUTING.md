# Contributing to GATEWAY

GATEWAY is **source-available** (`LICENSE` + `NOTICE.md`), not OSI open source. Contributions are welcome when they strengthen the live discovery rail—not forks that rebrand as a competing “canonical” Algorand x402 router for the Global x402 Challenge.

## Before you open a PR

1. Read `NOTICE.md` and `LICENSE`.
2. Prefer integrating the live API (`/rail`, `/registry`, `/discover`, `/orchestrate`, MCP) over forking identity.
3. Do not commit secrets, mnemonics, or private war-room docs.
4. Keep changes focused; match existing TypeScript / Hono / TanStack patterns.

## Dev setup (high level)

```bash
# UI
npm install
npm run dev

# API
cd server && npm install && npm run dev
```

Copy `.env.example` → `.env` locally. Never paste real secrets into issues or PRs.

## What we merge

- Bug fixes, docs clarity, agent/skill improvements, safer auth, better discovery UX.
- Tests that exercise defensive paths without exploit payloads.

## What we reject

- PRs that strip attribution, challenge tags, or merchant identity.
- “Clone GATEWAY for the leaderboard” scaffolding.
- Secrets, PII, or GCP project internals.

## Contact

https://gateway-sand-two.vercel.app/contact · Algorand Discord (help-first)

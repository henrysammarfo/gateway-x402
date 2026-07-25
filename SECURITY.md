# Security Policy

## Supported surfaces

Report vulnerabilities that affect:

- Live API: https://gateway-x402.vercel.app
- Live UI: https://gateway-sand-two.vercel.app
- This public source mirror (`henrysammarfo/gateway-x402`)

## Reporting a vulnerability

Do **not** open a public GitHub issue for secrets, auth bypasses, or wallet exposure.

Use the contact form: https://gateway-sand-two.vercel.app/contact  
Subject line: `SECURITY` + short summary.

Include:

- Affected URL or route
- Reproduction steps (no exploit payload dumps in public channels)
- Impact assessment
- Whether you believe funds or mnemonics are at risk

We aim to acknowledge within 72 hours.

## Secrets

Never commit `.env`, mnemonics, `REINDEX_SECRET` / `CRON_SECRET`, database URLs, or API keys.  
Admin routes require `Authorization: Bearer <REINDEX_SECRET|CRON_SECRET>` or `x-reindex-secret`. Spoofable headers alone are not accepted.

## Scope notes

- Challenge clones / renaming this repo are a licensing issue (`LICENSE`, `NOTICE.md`), not a security bounty.
- Testnet USDC loss is out of scope for monetary bounty; mainnet fund risk is in scope.

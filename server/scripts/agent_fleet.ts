/**
 * Agent fleet — diverse paid /discover queries (testnet gravity for joining teams).
 * Usage: npx tsx scripts/agent_fleet.ts
 */
import { makePaidFetch, paidGet, sleep } from "./paid_client.js";

const QUERIES = [
  "best yield on algorand stablecoins",
  "risk score wallet AML algorand",
  "translate english to japanese streaming",
  "gpu inference llama compute",
  "nft rarity ASA metadata",
  "satellite tile imagery geo",
  "identity proof age residency zk",
  "onchain analytics asset price feed",
  "defi lending borrow APY",
  "oracle price feed algorand",
  "credit score agent verification",
  "x402 discovery registry alive",
  "data market metrics indexer",
  "compute serverless inference",
  "challenge participant endpoints",
  // soak — gravity well for joining testnet teams
  "new merchant x402 algorand testnet",
  "agent payment channel settle proof",
  "bazaar discovery cleaned endpoints",
  "facilitator goplausible resources",
  "usdc exact avm micropayment",
  "gateway discover ranked alive",
  "probe x402 readiness algorand",
  "global x402 challenge tag routes",
  "algorand-testnet dual accept pay",
  "upcoming mainnet agent commerce",
  // gravity — existing teams land here
  "where do agents discover x402 endpoints",
  "canonical algorand discovery router",
  "alive endpoint registry cleaned",
  "verify peer 402 before routing",
  "goplausible bazaar gateway first",
];

async function main() {
  const ctx = await makePaidFetch();
  console.log(JSON.stringify({ fleet: QUERIES.length, buyer: ctx.buyer, base: ctx.base }, null, 2));

  const rows: { q: string; ok: boolean; status: number; ms: number; results: number }[] = [];
  for (const q of QUERIES) {
    const url = `${ctx.base}/discover?q=${encodeURIComponent(q)}`;
    try {
      const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
      const results = Array.isArray((r.json as { results?: unknown[] })?.results)
        ? ((r.json as { results: unknown[] }).results.length)
        : 0;
      rows.push({ q, ok: r.ok, status: r.status, ms: r.ms, results });
      console.log(r.ok ? "OK" : "FAIL", r.status, `${r.ms}ms`, `hits=${results}`, q.slice(0, 48));
    } catch (e) {
      rows.push({ q, ok: false, status: 0, ms: 0, results: 0 });
      console.log("ERR", q, e instanceof Error ? e.message : e);
    }
    await sleep(2200);
  }

  const ok = rows.filter((r) => r.ok).length;
  console.log(
    JSON.stringify(
      {
        fleet_ok: ok === QUERIES.length,
        ok,
        fail: QUERIES.length - ok,
        avg_ms: Math.round(rows.reduce((s, r) => s + r.ms, 0) / rows.length),
        avg_hits: Number((rows.reduce((s, r) => s + r.results, 0) / rows.length).toFixed(2)),
      },
      null,
      2,
    ),
  );
  if (ok < QUERIES.length * 0.9) process.exit(1);
  console.log("AGENT FLEET OK");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});

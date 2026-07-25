/**
 * 2h leaderboard-style soak (TESTNET practice).
 * Maximizes settles + discovery fees across the full lattice —
 * the metrics that would move a mainnet leaderboard (volume / settles / sustained use).
 *
 * Usage: npx tsx scripts/soak_leaderboard.ts
 * Env: SOAK_HOURS=2  SOAK_GAP_MS=1800
 */
import { makePaidFetch, paidGet, paidPost, sleep } from "./paid_client.js";

const HOURS = Number(process.env.SOAK_HOURS || 2);
const GAP_MS = Number(process.env.SOAK_GAP_MS || 2200);
const END = Date.now() + HOURS * 3600_000;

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
  "where do agents discover x402 endpoints",
  "canonical algorand discovery router",
  "alive endpoint registry cleaned",
  "verify peer 402 before routing",
  "goplausible bazaar gateway first",
  "micropayment discovery gravity well",
  "algorand x402 orchestrator composite",
  "cleaned alive set for agents",
  "settle rate verification funnel",
];

type Row = { route: string; ok: boolean; status: number; ms: number };

async function withRetry<T extends { ok: boolean; status: number; ms: number }>(
  label: string,
  fn: () => Promise<T>,
  tries = 3,
): Promise<T> {
  let last: T = { ok: false, status: 0, ms: 0 } as T;
  for (let i = 0; i < tries; i++) {
    try {
      last = await fn();
      if (last.ok) return last;
      if (last.status === 504 || last.status === 503 || last.status === 500) {
        console.log("retry", label, last.status, `attempt ${i + 1}`);
        await sleep(4000 + i * 2500);
        continue;
      }
      break;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.log("retry", label, "throw", msg.slice(0, 80), `attempt ${i + 1}`);
      last = { ok: false, status: 0, ms: 0 } as T;
      await sleep(5000 + i * 3000);
    }
  }
  return last;
}

async function main() {
  const ctx = await makePaidFetch();
  const startStats = await fetch(`${ctx.base}/stats`).then((r) => r.json());
  console.log(
    JSON.stringify(
      {
        soak_hours: HOURS,
        gap_ms: GAP_MS,
        buyer: ctx.buyer,
        base: ctx.base,
        start_fees: startStats.discovery_fees_usdc,
        start_queries: startStats.discovery_queries_total,
        until: new Date(END).toISOString(),
      },
      null,
      2,
    ),
  );

  let q = 0;
  let ok = 0;
  let fail = 0;
  let cycle = 0;
  const byRoute: Record<string, { ok: number; fail: number }> = {};

  const bump = (route: string, row: Row) => {
    byRoute[route] ||= { ok: 0, fail: 0 };
    if (row.ok) {
      ok += 1;
      byRoute[route].ok += 1;
    } else {
      fail += 1;
      byRoute[route].fail += 1;
    }
    console.log(row.ok ? "OK" : "FAIL", row.status, `${row.ms}ms`, route);
  };

  while (Date.now() < END) {
    cycle += 1;
    const leftMin = Math.max(0, Math.round((END - Date.now()) / 60000));

    // --- cheap discovers (settle count king) x3 ---
    for (let i = 0; i < 3 && Date.now() < END; i++) {
      const query = QUERIES[q++ % QUERIES.length];
      const url = `${ctx.base}/discover?q=${encodeURIComponent(query)}`;
      const r = await withRetry(`discover:${query.slice(0, 24)}`, () =>
        paidGet(ctx.fetchWithPayment, url, ctx.readSettle),
      );
      bump("GET /discover", { route: "GET /discover", ok: r.ok, status: r.status, ms: r.ms });
      await sleep(GAP_MS);
    }

    if (Date.now() >= END) break;

    // --- batch ---
    {
      const batchQ = QUERIES.slice(q % QUERIES.length, (q % QUERIES.length) + 3)
        .map((s) => s.split(" ")[0])
        .join(",");
      const url = `${ctx.base}/discover/batch?q=${encodeURIComponent(batchQ || "yield,risk,data")}`;
      const r = await withRetry("batch", () => paidGet(ctx.fetchWithPayment, url, ctx.readSettle));
      bump("GET /discover/batch", { route: "GET /discover/batch", ok: r.ok, status: r.status, ms: r.ms });
      await sleep(GAP_MS);
    }

    if (Date.now() >= END) break;

    // --- diff ---
    {
      const since = new Date(Date.now() - 7 * 864e5).toISOString();
      const url = `${ctx.base}/diff?since=${encodeURIComponent(since)}`;
      const r = await withRetry("diff", () => paidGet(ctx.fetchWithPayment, url, ctx.readSettle));
      bump("GET /diff", { route: "GET /diff", ok: r.ok, status: r.status, ms: r.ms });
      await sleep(GAP_MS);
    }

    if (Date.now() >= END) break;

    // --- probe GET (bazaar + verification use-case) ---
    {
      let target = `${ctx.base}/discover`;
      try {
        const reg = await fetch(`${ctx.base}/registry?limit=8`).then(async (r) => {
          const text = await r.text();
          try {
            return JSON.parse(text);
          } catch {
            return {};
          }
        });
        target =
          (reg.endpoints || []).find(
            (e: { url?: string }) => e.url?.startsWith("https") && !e.url.includes("gateway-x402"),
          )?.url || target;
      } catch {
        /* keep default target */
      }
      const url = `${ctx.base}/probe?url=${encodeURIComponent(target)}`;
      const r = await withRetry("probe-get", () => paidGet(ctx.fetchWithPayment, url, ctx.readSettle));
      bump("GET /probe", { route: "GET /probe", ok: r.ok, status: r.status, ms: r.ms });
      await sleep(GAP_MS);
    }

    // progress every cycle
    if (cycle % 2 === 0 || leftMin <= 5) {
      try {
        const st = await fetch(`${ctx.base}/stats`).then(async (r) => {
          const text = await r.text();
          return JSON.parse(text);
        });
        console.log(
          JSON.stringify({
            cycle,
            left_min: leftMin,
            ok,
            fail,
            settle_rate: ok + fail ? Number((ok / (ok + fail)).toFixed(3)) : 0,
            fees_now: st.discovery_fees_usdc,
            queries_now: st.discovery_queries_total,
            fees_delta: Number((st.discovery_fees_usdc - startStats.discovery_fees_usdc).toFixed(4)),
            queries_delta: st.discovery_queries_total - startStats.discovery_queries_total,
          }),
        );
      } catch (e) {
        console.log("progress_stats_skip", e instanceof Error ? e.message.slice(0, 60) : e);
      }
    }
  }

  let endStats = startStats;
  try {
    endStats = await fetch(`${ctx.base}/stats`).then(async (r) => JSON.parse(await r.text()));
  } catch {
    /* keep start */
  }
  console.log(
    JSON.stringify(
      {
        soak_done: true,
        hours: HOURS,
        ok,
        fail,
        settle_rate: ok + fail ? Number((ok / (ok + fail)).toFixed(3)) : 0,
        by_route: byRoute,
        fees_start: startStats.discovery_fees_usdc,
        fees_end: endStats.discovery_fees_usdc,
        fees_delta: Number((endStats.discovery_fees_usdc - startStats.discovery_fees_usdc).toFixed(4)),
        queries_start: startStats.discovery_queries_total,
        queries_end: endStats.discovery_queries_total,
        queries_delta: endStats.discovery_queries_total - startStats.discovery_queries_total,
      },
      null,
      2,
    ),
  );
  console.log("SOAK DONE");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});

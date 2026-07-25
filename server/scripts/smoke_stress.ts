/**
 * Concurrent unpaid 402 + free registry stress against GATEWAY.
 * Usage: npx tsx scripts/smoke_stress.ts [baseUrl] [concurrency]
 */
const BASE = process.argv[2] || process.env.GATEWAY_PUBLIC_URL || "https://gateway-x402.vercel.app";
const N = Math.min(Number(process.argv[3] || 12), 40);

async function one(i: number) {
  const t0 = Date.now();
  const [health, registry, discover] = await Promise.all([
    fetch(`${BASE}/health`),
    fetch(`${BASE}/registry?limit=5`),
    fetch(`${BASE}/discover?q=yield+stress+${i}`),
  ]);
  const ms = Date.now() - t0;
  const discStatus = discover.status;
  const ok =
    health.ok &&
    registry.ok &&
    (discStatus === 402 || discStatus === 200); // 200 only if somehow free in misconfig
  return { i, ms, health: health.status, registry: registry.status, discover: discStatus, ok };
}

async function main() {
  console.log(`stress ${N} parallel against ${BASE}`);
  const started = Date.now();
  const results = await Promise.all(Array.from({ length: N }, (_, i) => one(i)));
  const elapsed = Date.now() - started;
  const ok = results.filter((r) => r.ok).length;
  const disc402 = results.filter((r) => r.discover === 402).length;
  const avgMs = Math.round(results.reduce((s, r) => s + r.ms, 0) / results.length);
  console.log(JSON.stringify({ ok, fail: N - ok, disc402, avgMs, wallMs: elapsed, sample: results.slice(0, 3) }, null, 2));
  if (ok < N || disc402 < N * 0.8) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

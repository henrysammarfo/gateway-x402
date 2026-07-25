/**
 * Sequential paid stress — same buyer wallet (Algorand txs must not race).
 * Usage: npx tsx scripts/smoke_paid_stress.ts [N=12]
 */
import { makePaidFetch, paidGet, sleep } from "./paid_client.js";

const N = Math.min(Number(process.argv[2] || 12), 30);

async function main() {
  const ctx = await makePaidFetch();
  console.log(`paid stress N=${N} buyer=${ctx.buyer} base=${ctx.base}`);

  const rows: { i: number; ok: boolean; status: number; ms: number }[] = [];
  for (let i = 0; i < N; i++) {
    const q = `stress yield risk data compute ${i}`;
    const url = `${ctx.base}/discover?q=${encodeURIComponent(q)}`;
    try {
      const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
      rows.push({ i, ok: r.ok, status: r.status, ms: r.ms });
      console.log(`#${i}`, r.status, r.ms, "ms", r.ok ? "OK" : "FAIL");
    } catch (e) {
      rows.push({ i, ok: false, status: 0, ms: 0 });
      console.log(`#${i}`, "ERR", e instanceof Error ? e.message : e);
    }
    await sleep(2000);
  }

  const ok = rows.filter((r) => r.ok).length;
  const avgMs = Math.round(rows.reduce((s, r) => s + r.ms, 0) / Math.max(rows.length, 1));
  const summary = { N, ok, fail: N - ok, settle_rate: ok / N, avgMs };
  console.log(JSON.stringify(summary, null, 2));
  if (ok < N * 0.9) process.exit(1);
  console.log("PAID STRESS OK");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});

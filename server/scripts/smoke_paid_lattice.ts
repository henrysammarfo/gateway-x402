/**
 * Paid settle lattice — prove /discover + /batch + /diff + /probe on testnet.
 * Usage: npx tsx scripts/smoke_paid_lattice.ts
 */
import { makePaidFetch, paidGet, paidPost, sleep } from "./paid_client.js";

async function main() {
  const ctx = await makePaidFetch();
  console.log(JSON.stringify({ buyer: ctx.buyer, network: ctx.network, base: ctx.base }, null, 2));

  const results: Record<string, unknown>[] = [];

  // 1) discover
  {
    const url = `${ctx.base}/discover?q=${encodeURIComponent("algorand yield lattice")}`;
    const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
    results.push({ route: "GET /discover", ...r, settle: r.settle });
    console.log("discover", r.status, r.ms, "ms", r.ok ? "OK" : "FAIL");
    await sleep(2500);
  }

  // 2) batch
  {
    const url = `${ctx.base}/discover/batch?q=${encodeURIComponent("yield,risk,data")}`;
    const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
    results.push({ route: "GET /discover/batch", status: r.status, ms: r.ms, ok: r.ok, settle: r.settle });
    console.log("batch", r.status, r.ms, "ms", r.ok ? "OK" : "FAIL");
    await sleep(2500);
  }

  // 3) diff
  {
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const url = `${ctx.base}/diff?since=${encodeURIComponent(since)}`;
    const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
    results.push({ route: "GET /diff", status: r.status, ms: r.ms, ok: r.ok, settle: r.settle });
    console.log("diff", r.status, r.ms, "ms", r.ok ? "OK" : "FAIL");
    await sleep(2500);
  }

    // 4) probe — GET (indexes in bazaar) + keep POST path warm
    const reg = await fetch(`${ctx.base}/registry?limit=5`);
    const regJson = (await reg.json()) as { endpoints?: { url: string }[] };
    const target =
      regJson.endpoints?.find((e) => e.url && !e.url.includes("gateway-x402") && e.url.startsWith("https"))?.url ||
      `${ctx.base}/discover`;
    {
      const url = `${ctx.base}/probe?url=${encodeURIComponent(target)}`;
      const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
      results.push({ route: "GET /probe", status: r.status, ms: r.ms, ok: r.ok, target, settle: r.settle });
      console.log("probe GET", r.status, r.ms, "ms", r.ok ? "OK" : "FAIL", "→", target);
      await sleep(2500);
    }
    {
      const r = await paidPost(ctx.fetchWithPayment, `${ctx.base}/probe`, { url: target }, ctx.readSettle);
      results.push({ route: "POST /probe", status: r.status, ms: r.ms, ok: r.ok, target, settle: r.settle });
      console.log("probe POST", r.status, r.ms, "ms", r.ok ? "OK" : "FAIL", "→", target);
    }

  const ok = results.every((r) => r.ok === true);
  console.log(JSON.stringify({ lattice_ok: ok, results }, null, 2));
  if (!ok) process.exit(1);
  console.log("SETTLE LATTICE OK");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});

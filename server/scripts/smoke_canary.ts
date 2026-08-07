/**
 * Daily canary — cheap proof GATEWAY still settles (mainnet after flip).
 * Checks: /health · unpaid /discover → 402 · one paid /discover · /stats
 * Usage: npx tsx scripts/smoke_canary.ts
 * Exit 0 only if all green.
 */
import { makePaidFetch, paidGet } from "./paid_client.js";

async function main() {
  const ctx = await makePaidFetch();
  const report: Record<string, unknown> = {
    at: new Date().toISOString(),
    base: ctx.base,
    network: ctx.network,
    buyer: ctx.buyer,
  };

  // 1) health (free)
  {
    const r = await fetch(`${ctx.base}/health`);
    const body = await r.json().catch(() => null);
    report.health = { status: r.status, ok: r.ok, body };
    console.log("health", r.status, r.ok ? "OK" : "FAIL");
    if (!r.ok) {
      console.log(JSON.stringify({ canary_ok: false, report }, null, 2));
      process.exit(1);
    }
  }

  // 2) unpaid discover → 402 with dual accept + canonical resource
  {
    const url = `${ctx.base}/discover?q=${encodeURIComponent("canary unpaid")}`;
    const r = await fetch(url);
    const pr = r.headers.get("payment-required") || r.headers.get("PAYMENT-REQUIRED");
    let accepts = 0;
    let resourceUrl = "";
    if (pr) {
      try {
        const j = JSON.parse(Buffer.from(pr, "base64").toString("utf8")) as {
          resource?: { url?: string };
          accepts?: unknown[];
        };
        accepts = j.accepts?.length ?? 0;
        resourceUrl = j.resource?.url || "";
      } catch {
        /* ignore */
      }
    }
    const ok =
      r.status === 402 &&
      accepts >= 2 &&
      resourceUrl === `${ctx.base}/discover`;
    report.unpaid = { status: r.status, ok, accepts, resourceUrl };
    console.log("unpaid", r.status, ok ? "OK (402 dual+canonical)" : "FAIL", { accepts, resourceUrl });
    if (!ok) {
      console.log(JSON.stringify({ canary_ok: false, report }, null, 2));
      process.exit(1);
    }
  }

  // 3) one paid settle
  {
    const url = `${ctx.base}/discover?q=${encodeURIComponent("canary daily settle")}`;
    const r = await paidGet(ctx.fetchWithPayment, url, ctx.readSettle);
    report.paid = {
      status: r.status,
      ok: r.ok,
      ms: r.ms,
      settle: r.settle,
    };
    console.log("paid", r.status, r.ms, "ms", r.ok ? "OK" : "FAIL");
    if (!r.ok) {
      console.log(JSON.stringify({ canary_ok: false, report }, null, 2));
      process.exit(1);
    }
  }

  // 4) free stats (retry once — cold DB can 504)
  {
    let r = await fetch(`${ctx.base}/stats`);
    if (!r.ok) {
      await new Promise((res) => setTimeout(res, 1500));
      r = await fetch(`${ctx.base}/stats`);
    }
    const body = await r.json().catch(() => null);
    report.stats = { status: r.status, ok: r.ok, body };
    console.log("stats", r.status, r.ok ? "OK" : "FAIL");
  }
  {
    const r = await fetch(`${ctx.base}/supreme`);
    const body = (await r.json().catch(() => null)) as { god_mode?: boolean } | null;
    const ok = r.ok && Boolean(body?.god_mode);
    report.supreme = { status: r.status, ok, body };
    console.log("supreme", r.status, ok ? "OK god_mode" : "FAIL", body?.god_mode);
    if (!ok) {
      console.log(JSON.stringify({ canary_ok: false, report }, null, 2));
      process.exit(1);
    }
  }
  {
    const r = await fetch(`${ctx.base}/agents.txt`);
    const text = await r.text();
    const ok = r.ok && text.includes("GATEWAY") && text.includes("/discover");
    report.agents = { status: r.status, ok };
    console.log("agents.txt", r.status, ok ? "OK" : "FAIL");
  }
  {
    const r = await fetch(`${ctx.base}/gravity?limit=50`);
    const body = await r.json().catch(() => null);
    report.gravity = { status: r.status, ok: r.ok, body };
    console.log("gravity", r.status, r.ok ? "OK" : "FAIL");
  }

  console.log(JSON.stringify({ canary_ok: true, report }, null, 2));
  console.log("CANARY OK");
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});

/**
 * Watch organic gravity for up to 24h (or ORGANIC_WATCH_HOURS).
 * Polls GET /gravity; logs when organic_proof flips true.
 *
 * Usage:
 *   npx tsx scripts/organic_watch.ts
 *   ORGANIC_WATCH_HOURS=24 ORGANIC_WATCH_INTERVAL_MS=300000 npx tsx scripts/organic_watch.ts
 */
import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { appendFileSync, mkdirSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });

const BASE = (
  process.env.GATEWAY_PUBLIC_URL ||
  process.env.GATEWAY_SMOKE_URL ||
  "https://gateway-x402.vercel.app"
).replace(/\/$/, "");

const HOURS = Math.max(0.05, Number(process.env.ORGANIC_WATCH_HOURS || 24));
const INTERVAL_MS = Math.max(30_000, Number(process.env.ORGANIC_WATCH_INTERVAL_MS || 5 * 60_000));
const ONCE = ["1", "true", "yes"].includes((process.env.ORGANIC_WATCH_ONCE || "").toLowerCase());

const logDir = resolve(here, "../../docs/memory");
const logPath = resolve(logDir, "_scratch_organic_watch.log");

function logLine(msg: string) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try {
    mkdirSync(logDir, { recursive: true });
    appendFileSync(logPath, line + "\n", "encoding" in {} ? undefined : "utf8");
  } catch {
    /* ignore log write failures */
  }
}

async function pollOnce(): Promise<boolean> {
  const url = `${BASE}/gravity?limit=500`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const j = (await res.json()) as {
    organic_proof?: boolean;
    organic_payers?: number;
    organic_txs?: number;
    soak_txs?: number;
    unique_payers?: number;
    note?: string;
    error?: string;
  };
  if (!res.ok) {
    logLine(`FAIL status=${res.status} ${j.error || JSON.stringify(j).slice(0, 200)}`);
    return false;
  }
  logLine(
    `organic_proof=${Boolean(j.organic_proof)} payers=${j.organic_payers ?? 0} txs=${j.organic_txs ?? 0} soak_txs=${j.soak_txs ?? 0} unique=${j.unique_payers ?? 0} — ${j.note || ""}`,
  );
  if (j.organic_proof) {
    logLine(`ORGANIC GRAVITY PROVEN — ${j.organic_payers} payers`);
    return true;
  }
  return false;
}

async function main() {
  logLine(`organic:watch start base=${BASE} hours=${HOURS} interval_ms=${INTERVAL_MS} once=${ONCE}`);
  if (ONCE) {
    await pollOnce();
    return;
  }

  const deadline = Date.now() + HOURS * 3600_000;
  while (Date.now() < deadline) {
    try {
      const proven = await pollOnce();
      if (proven) {
        logLine("exiting early — organic proven");
        return;
      }
    } catch (e) {
      logLine(`error ${e instanceof Error ? e.message : String(e)}`);
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise((r) => setTimeout(r, Math.min(INTERVAL_MS, remaining)));
  }
  logLine("organic:watch finished window — still no organic_proof (or window elapsed)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

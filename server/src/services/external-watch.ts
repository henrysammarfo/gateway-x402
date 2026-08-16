/**
 * External-always watch — keep pull surfaces hot + report external SLA.
 * Does NOT self-pay. Foreign wallets only count toward organic/volume.
 *
 * GCP → GET /admin/external-watch (same auth as reindex).
 */
import { measureOrganicGravity, type GravityReport } from "./gravity.js";
import { env } from "../env.js";

const PULL = [
  "/health",
  "/rail",
  "/agents.txt",
  "/llms.txt",
  "/.well-known/x402.json",
  "/.well-known/ai-plugin.json",
  "/openapi.json",
  "/registry?limit=10",
  "/rank?q=yield",
  "/gravity?limit=500",
  "/supreme",
  "/favicon.svg",
];

const UI = [
  "https://gateway-sand-two.vercel.app/llms.txt",
  "https://gateway-sand-two.vercel.app/for-agents",
  "https://gateway-sand-two.vercel.app/pay",
  "https://gateway-sand-two.vercel.app/onramp",
  "https://gateway-sand-two.vercel.app/favicon.svg",
];

export type ExternalWatchReport = {
  ok: boolean;
  warmed: Array<{ path: string; status: number }>;
  gravity: Pick<
    GravityReport,
    | "external_proof"
    | "volume_proof"
    | "external_payers"
    | "external_usdc"
    | "self_usdc"
    | "soak_usdc"
    | "external_sla_ok"
    | "external_sla_hours"
    | "last_external_settle_at"
    | "note"
    | "volume_note"
  >;
  always_note: string;
};

async function warmOne(url: string, method: "GET" | "POST" = "GET"): Promise<{ path: string; status: number }> {
  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: url.includes("txt") ? "text/plain" : "application/json",
        ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
      },
      body:
        method === "POST"
          ? JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} })
          : undefined,
    });
    return { path: url.replace(env.publicUrl.replace(/\/$/, ""), "") || url, status: res.status };
  } catch {
    return { path: url, status: 0 };
  }
}

export async function runExternalWatch(): Promise<ExternalWatchReport> {
  const base = env.publicUrl.replace(/\/$/, "");
  const warmed: Array<{ path: string; status: number }> = [];
  for (const path of PULL) {
    warmed.push(await warmOne(`${base}${path}`));
  }
  warmed.push(await warmOne(`${base}/mcp`, "POST"));
  for (const u of UI) {
    warmed.push(await warmOne(u));
  }

  const g = await measureOrganicGravity(1000);
  return {
    ok: true,
    warmed,
    gravity: {
      external_proof: g.external_proof,
      volume_proof: g.volume_proof,
      external_payers: g.external_payers,
      external_usdc: g.external_usdc,
      self_usdc: g.self_usdc,
      soak_usdc: g.soak_usdc,
      external_sla_ok: g.external_sla_ok,
      external_sla_hours: g.external_sla_hours,
      last_external_settle_at: g.last_external_settle_at,
      note: g.note,
      volume_note: g.volume_note,
    },
    always_note: g.external_sla_ok
      ? "External SLA green — foreign wallets settled inside the window."
      : "External SLA red — distribution must bring foreign OpenClaw/Agentverse/MCP wallets (no self-pay).",
  };
}

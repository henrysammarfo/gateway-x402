/**
 * Gravity — USDC micropays into GATEWAY merchant, split by payer class.
 *
 * - soak: known soak buyers (buyer/buyer2) — practice wash, never "organic"
 * - self: Henry fleet (scout + SELF_WALLETS) — still our money, NOT external
 * - organic/external: everyone else — only this flips organic_proof / volume_proof
 *
 * Chain truth via Algorand indexer. Ignore faucet dumps / large transfers.
 */
import { env } from "../env.js";
import { GITHUB_OPENCLAW, GITHUB_SKILL } from "../github.js";

const SOAK_WALLETS = new Set(
  [
    process.env.BUYER_WALLET_ADDRESS || "",
    process.env.BUYER2_WALLET_ADDRESS || "",
    "YWNGQUX52GXKC4BHS6GA5VZ5JLKG6LB7PACLDXWYGLWPNZ234U5W5KVWP4",
    "CM25PV7Z4OTZOA4HSCERHS36666XPOIPJVODUN4SB4DWFPOKEO2ELT56UY",
  ].filter(Boolean),
);

/** Henry-funded fleet — scout heartbeat etc. Does NOT count as external organic. */
const SELF_WALLETS = new Set(
  [
    process.env.SCOUT_WALLET_ADDRESS || "",
    process.env.SELF_WALLET_ADDRESS || "",
    ...(process.env.SELF_WALLETS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    // Known scout agent identity (created 2026-07-24)
    "ZLHP3NCTJVX34M74OEAPXHAOXHY2M6WGYW7J57THK2CCNMCNHKA2V2FCYU",
  ].filter(Boolean),
);

/** Discovery lattice prices are 0.001–0.01 USDC; allow headroom for peer probes. */
const MIN_SETTLE_USDC = 0.0005;
const MAX_SETTLE_USDC = 0.05;

/** External SLA window (hours). Default 24 — continuous foreign settles. */
const EXTERNAL_SLA_HOURS = Number(process.env.EXTERNAL_SLA_HOURS || "24");

/** External volume bar. Override with GRAVITY_VOLUME_TARGET_USDC. */
const VOLUME_TARGET_USDC = Number(process.env.GRAVITY_VOLUME_TARGET_USDC || "0.05");

type PayerRow = { address: string; txs: number; usdc: number };

function idxBase(): string {
  return env.isMainnet
    ? "https://mainnet-idx.algonode.cloud"
    : "https://testnet-idx.algonode.cloud";
}

function usdcAsa(): number {
  return env.isMainnet ? 31566704 : 10458941;
}

function isX402LikeSettle(t: {
  group?: string | null;
  "asset-transfer-transaction"?: { amount?: number };
}): boolean {
  const amt = Number(t["asset-transfer-transaction"]?.amount || 0) / 1e6;
  return amt >= MIN_SETTLE_USDC && amt <= MAX_SETTLE_USDC;
}

export type GravityReport = {
  network: string;
  merchant: string;
  usdc_asa: number;
  scanned_incoming: number;
  settle_like_incoming: number;
  ignored_non_settle: number;
  unique_payers: number;
  soak_payers: number;
  soak_txs: number;
  soak_usdc: number;
  self_payers: number;
  self_txs: number;
  self_usdc: number;
  /** Alias: external third-party payers only */
  organic_payers: number;
  organic_txs: number;
  organic_usdc: number;
  external_payers: number;
  external_txs: number;
  external_usdc: number;
  total_settle_usdc: number;
  /** True only when a non-Henry wallet paid */
  organic_proof: boolean;
  external_proof: boolean;
  volume_target_usdc: number;
  /** True only when external_usdc >= target */
  volume_proof: boolean;
  /** Hours without a foreign settle before SLA fails */
  external_sla_hours: number;
  external_sla_ok: boolean;
  last_external_settle_at: string | null;
  organic: PayerRow[];
  external: PayerRow[];
  self: PayerRow[];
  soak: PayerRow[];
  pull_surfaces: string[];
  note: string;
  volume_note: string;
};

export async function measureOrganicGravity(limit = 200): Promise<GravityReport> {
  const merchant = env.payTo;
  const asa = usdcAsa();
  const url =
    `${idxBase()}/v2/accounts/${merchant}/transactions` +
    `?asset-id=${asa}&tx-type=axfer&limit=${Math.min(limit, 1000)}`;

  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`indexer ${res.status}`);
  }
  const body = (await res.json()) as {
    transactions?: Array<{
      sender?: string;
      group?: string | null;
      "round-time"?: number;
      "asset-transfer-transaction"?: { receiver?: string; amount?: number };
    }>;
  };

  const bySender = new Map<string, { txs: number; usdc: number }>();
  let scanned = 0;
  let settleLike = 0;
  let ignored = 0;
  let lastExternalTs = 0;
  const nowSec = Math.floor(Date.now() / 1000);
  const slaCutoff = nowSec - Math.max(1, EXTERNAL_SLA_HOURS) * 3600;

  for (const t of body.transactions || []) {
    const ax = t["asset-transfer-transaction"] || {};
    if (ax.receiver !== merchant) continue;
    const amt = Number(ax.amount || 0);
    if (amt <= 0) continue;
    scanned += 1;
    if (!isX402LikeSettle(t)) {
      ignored += 1;
      continue;
    }
    settleLike += 1;
    const sender = t.sender || "";
    if (!sender) continue;
    const cur = bySender.get(sender) || { txs: 0, usdc: 0 };
    cur.txs += 1;
    cur.usdc += amt / 1e6;
    bySender.set(sender, cur);
    const ts = Number(t["round-time"] || 0);
    if (
      ts > 0 &&
      !SOAK_WALLETS.has(sender) &&
      !SELF_WALLETS.has(sender) &&
      ts > lastExternalTs
    ) {
      lastExternalTs = ts;
    }
  }

  const soak: PayerRow[] = [];
  const self: PayerRow[] = [];
  const external: PayerRow[] = [];
  for (const [address, v] of bySender) {
    const row: PayerRow = { address, txs: v.txs, usdc: Number(v.usdc.toFixed(6)) };
    if (SOAK_WALLETS.has(address)) soak.push(row);
    else if (SELF_WALLETS.has(address)) self.push(row);
    else external.push(row);
  }
  soak.sort((a, b) => b.txs - a.txs);
  self.sort((a, b) => b.txs - a.txs);
  external.sort((a, b) => b.txs - a.txs);

  const soakUsdc = Number(soak.reduce((s, r) => s + r.usdc, 0).toFixed(6));
  const selfUsdc = Number(self.reduce((s, r) => s + r.usdc, 0).toFixed(6));
  const externalUsdc = Number(external.reduce((s, r) => s + r.usdc, 0).toFixed(6));
  const totalUsdc = Number((soakUsdc + selfUsdc + externalUsdc).toFixed(6));
  const externalProof = external.length > 0;
  const volumeProof = externalUsdc >= VOLUME_TARGET_USDC;
  const externalSlaOk = lastExternalTs >= slaCutoff;
  const lastExternalIso = lastExternalTs
    ? new Date(lastExternalTs * 1000).toISOString()
    : null;

  const publicUrl = env.publicUrl;
  return {
    network: env.network,
    merchant,
    usdc_asa: asa,
    scanned_incoming: scanned,
    settle_like_incoming: settleLike,
    ignored_non_settle: ignored,
    unique_payers: bySender.size,
    soak_payers: soak.length,
    soak_txs: soak.reduce((s, r) => s + r.txs, 0),
    soak_usdc: soakUsdc,
    self_payers: self.length,
    self_txs: self.reduce((s, r) => s + r.txs, 0),
    self_usdc: selfUsdc,
    organic_payers: external.length,
    organic_txs: external.reduce((s, r) => s + r.txs, 0),
    organic_usdc: externalUsdc,
    external_payers: external.length,
    external_txs: external.reduce((s, r) => s + r.txs, 0),
    external_usdc: externalUsdc,
    total_settle_usdc: totalUsdc,
    organic_proof: externalProof,
    external_proof: externalProof,
    volume_target_usdc: VOLUME_TARGET_USDC,
    volume_proof: volumeProof,
    external_sla_hours: EXTERNAL_SLA_HOURS,
    external_sla_ok: externalSlaOk,
    last_external_settle_at: lastExternalIso,
    organic: external,
    external,
    self,
    soak,
    pull_surfaces: [
      `${publicUrl}/agents.txt`,
      `${publicUrl}/llms.txt`,
      `${publicUrl}/.well-known/x402.json`,
      `${publicUrl}/.well-known/ai-plugin.json`,
      `${publicUrl}/registry`,
      `${publicUrl}/mcp`,
      `${publicUrl}/orchestrate`,
      `${publicUrl}/pay`,
      `${publicUrl}/invoice`,
      `${publicUrl}/gravity`,
      "https://gateway-sand-two.vercel.app/for-agents",
      "https://gateway-sand-two.vercel.app/llms.txt",
      GITHUB_SKILL,
      GITHUB_OPENCLAW,
      "https://agentverse.ai/agents/agent1qgxxmkt8kje34qyf3wgjtggux08c3wg5muhkkux7amvzyxzr7pm9kfwm8f6",
    ],
    note: externalSlaOk
      ? `External SLA OK — last foreign settle ${lastExternalIso} (window ${EXTERNAL_SLA_HOURS}h).`
      : externalProof
        ? `External payers exist in scan but none inside ${EXTERNAL_SLA_HOURS}h SLA — last=${lastExternalIso || "never"}.`
        : self.length
          ? "No external payers yet — only soak + self-funded fleet (scout). OpenClaw/Agentverse/MCP must bring foreign wallets."
          : soak.length
            ? "Only soak wallets paid — pull surfaces live, zero external."
            : "Pull surfaces live; no x402-like settles in window (faucet dumps ignored).",
    volume_note: volumeProof
      ? `External volume conquered — ${externalUsdc} USDC from third parties (target ${VOLUME_TARGET_USDC}).`
      : `External volume pending — ${externalUsdc}/${VOLUME_TARGET_USDC} USDC foreign (self=${selfUsdc}, soak=${soakUsdc}).`,
  };
}

/** Best-effort payer from x402 PAYMENT-SIGNATURE / X-PAYMENT (base64 JSON). */
export function extractPayerFromPaymentHeader(raw: string | undefined | null): string | null {
  if (!raw) return null;
  try {
    let text = raw.trim();
    if (!text.startsWith("{")) {
      text = Buffer.from(text, "base64").toString("utf8");
    }
    const j = JSON.parse(text) as {
      payload?: { paymentGroup?: string[]; paymentIndex?: number };
    };
    const group = j.payload?.paymentGroup;
    const idx = j.payload?.paymentIndex ?? 1;
    if (!group?.[idx]) return null;
    return null;
  } catch {
    return null;
  }
}

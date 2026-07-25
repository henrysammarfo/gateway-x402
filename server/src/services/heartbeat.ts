/**
 * Heartbeat settles — guaranteed GATEWAY activity while infra is up.
 * GCP Cloud Scheduler → GET/POST /admin/heartbeat (same auth as reindex).
 *
 * Prefer SCOUT_WALLET_MNEMONIC (agent identity / organic gravity).
 * Fallback: BUYER2 → BUYER. Never claim soak as organic in /gravity.
 *
 * Mainnet locked unless HEARTBEAT_MAINNET=1 (Henry flip).
 */
import { Buffer } from "node:buffer";
import { x402Client, wrapFetchWithPayment } from "@x402/fetch";
import {
  toClientAvmSigner,
  ExactAvmScheme,
  ALGORAND_TESTNET_CAIP2,
  ALGORAND_MAINNET_CAIP2,
} from "@x402/avm";
import {
  ed25519SigningKeyFromWrappedSecret,
  type WrappedEd25519Seed,
} from "@algorandfoundation/algokit-utils/crypto";
import { seedFromMnemonic } from "@algorandfoundation/algokit-utils/algo25";
import { env } from "../env.js";
import { sql } from "../db.js";

export type HeartbeatSettle = {
  route: string;
  ok: boolean;
  status: number;
  ms: number;
  error?: string;
};

export type HeartbeatReport = {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  payer: string | null;
  role: "scout" | "buyer2" | "buyer" | null;
  organic_eligible: boolean;
  settles: HeartbeatSettle[];
  ok_count: number;
  fail_count: number;
  guaranteed_note: string;
};

const SOAK = new Set(
  [
    process.env.BUYER_WALLET_ADDRESS || "",
    process.env.BUYER2_WALLET_ADDRESS || "",
    "YWNGQUX52GXKC4BHS6GA5VZ5JLKG6LB7PACLDXWYGLWPNZ234U5W5KVWP4",
    "CM25PV7Z4OTZOA4HSCERHS36666XPOIPJVODUN4SB4DWFPOKEO2ELT56UY",
  ].filter(Boolean),
);

function heartbeatEnabled(): boolean {
  // Default OFF — self-funded heartbeat is practice only.
  // External volume must come from foreign wallets (OpenClaw / Agentverse / MCP).
  const raw = (process.env.HEARTBEAT_ENABLED || "0").toLowerCase();
  return ["1", "true", "yes", "on"].includes(raw);
}

function heartbeatMainnetAllowed(): boolean {
  return ["1", "true", "yes"].includes((process.env.HEARTBEAT_MAINNET || "").toLowerCase());
}

function settleCount(): number {
  const n = Number(process.env.HEARTBEAT_SETTLES || "2");
  return Math.max(1, Math.min(5, Number.isFinite(n) ? n : 2));
}

function pickMnemonic(): { mnemonic: string; role: "scout" | "buyer2" | "buyer" } | null {
  const scout = process.env.SCOUT_WALLET_MNEMONIC?.trim();
  if (scout) return { mnemonic: scout, role: "scout" };
  const b2 = process.env.BUYER2_WALLET_MNEMONIC?.trim();
  if (b2) return { mnemonic: b2, role: "buyer2" };
  const b1 = process.env.BUYER_WALLET_MNEMONIC?.trim();
  if (b1) return { mnemonic: b1, role: "buyer" };
  return null;
}

async function secretKeyFromMnemonic(avmMnemonic: string): Promise<string> {
  const seed = seedFromMnemonic(avmMnemonic);
  const seedCopy = new Uint8Array(seed);
  const wrappedSeed: WrappedEd25519Seed = {
    unwrapEd25519Seed: async () => seed,
    wrapEd25519Seed: async () => {},
  };
  const wrappedSecret = await ed25519SigningKeyFromWrappedSecret(wrappedSeed);
  return Buffer.concat([
    Buffer.from(seedCopy),
    Buffer.from(wrappedSecret.ed25519Pubkey),
  ]).toString("base64");
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function decodePaymentResponse(response: Response): string {
  const raw =
    response.headers.get("PAYMENT-RESPONSE") ||
    response.headers.get("payment-response") ||
    "";
  if (!raw) return "";
  try {
    return Buffer.from(raw, "base64").toString("utf8");
  } catch {
    return raw;
  }
}

function settledOk(response: Response, payRes: string): boolean {
  if (response.ok) return true;
  return /already in ledger/i.test(payRes);
}

let inflight = false;

export function heartbeatConfigured(): boolean {
  return heartbeatEnabled() && Boolean(pickMnemonic()) && (!env.isMainnet || heartbeatMainnetAllowed());
}

export async function runHeartbeat(): Promise<HeartbeatReport> {
  if (!heartbeatEnabled()) {
    return {
      ok: true,
      skipped: true,
      reason: "HEARTBEAT_ENABLED=0",
      payer: null,
      role: null,
      organic_eligible: false,
      settles: [],
      ok_count: 0,
      fail_count: 0,
      guaranteed_note: "Heartbeat disabled",
    };
  }
  if (env.isMainnet && !heartbeatMainnetAllowed()) {
    return {
      ok: true,
      skipped: true,
      reason: "mainnet_locked — set HEARTBEAT_MAINNET=1 only after Henry flip",
      payer: null,
      role: null,
      organic_eligible: false,
      settles: [],
      ok_count: 0,
      fail_count: 0,
      guaranteed_note: "Mainnet heartbeat locked",
    };
  }

  const picked = pickMnemonic();
  if (!picked) {
    return {
      ok: false,
      skipped: true,
      reason: "no_SCOUT_or_BUYER_mnemonic",
      payer: null,
      role: null,
      organic_eligible: false,
      settles: [],
      ok_count: 0,
      fail_count: 0,
      guaranteed_note: "Set SCOUT_WALLET_MNEMONIC (preferred) or BUYER*_MNEMONIC on Vercel",
    };
  }

  if (inflight) {
    return {
      ok: true,
      skipped: true,
      reason: "inflight",
      payer: null,
      role: picked.role,
      organic_eligible: picked.role === "scout",
      settles: [],
      ok_count: 0,
      fail_count: 0,
      guaranteed_note: "Previous heartbeat still running",
    };
  }

  inflight = true;
  try {
    // Non-blocking advisory lock — overlapping GCP ticks must not race one wallet.
    const locked = await sql<{ ok: boolean }[]>`select pg_try_advisory_lock(88442201) as ok`;
    if (!locked[0]?.ok) {
      return {
        ok: true,
        skipped: true,
        reason: "advisory_lock_busy",
        payer: null,
        role: picked.role,
        organic_eligible: picked.role === "scout",
        settles: [],
        ok_count: 0,
        fail_count: 0,
        guaranteed_note: "Another heartbeat holds the lock",
      };
    }

    try {
      const secretKey = await secretKeyFromMnemonic(picked.mnemonic);
      const avmSigner = toClientAvmSigner(secretKey);
      const organicEligible = picked.role === "scout" && !SOAK.has(avmSigner.address);
      const caip2 = env.isMainnet ? ALGORAND_MAINNET_CAIP2 : ALGORAND_TESTNET_CAIP2;
      const client = new x402Client();
      client.register(caip2, new ExactAvmScheme(avmSigner));
      const fetchWithPayment = wrapFetchWithPayment(fetch, client);

      const base = env.publicUrl.replace(/\/$/, "");
      const n = settleCount();
      const settles: HeartbeatSettle[] = [];
      const routes: Array<{ label: string; url: string }> = [];
      for (let i = 0; i < n; i++) {
        const kind = i % 3;
        if (kind === 0) {
          routes.push({
            label: "discover",
            url: `${base}/discover?q=${encodeURIComponent(`heartbeat ${Date.now()} ${i}`)}`,
          });
        } else if (kind === 1) {
          routes.push({
            label: "diff",
            url: `${base}/diff?since=${encodeURIComponent(new Date(Date.now() - 864e5).toISOString())}`,
          });
        } else {
          routes.push({
            label: "probe",
            url: `${base}/probe?url=${encodeURIComponent(`${base}/discover`)}`,
          });
        }
      }

      for (const r of routes) {
        const t0 = Date.now();
        try {
          const response = await fetchWithPayment(r.url, {
            method: "GET",
            headers: { Accept: "application/json", "User-Agent": "GATEWAY-heartbeat/1" },
          });
          const payRes = decodePaymentResponse(response);
          const ok = settledOk(response, payRes);
          try {
            await response.text();
          } catch {
            /* ignore */
          }
          settles.push({
            route: r.label,
            ok,
            status: response.status,
            ms: Date.now() - t0,
            error: ok ? undefined : payRes.slice(0, 160) || `status_${response.status}`,
          });
        } catch (e) {
          settles.push({
            route: r.label,
            ok: false,
            status: 0,
            ms: Date.now() - t0,
            error: e instanceof Error ? e.message.slice(0, 160) : "throw",
          });
        }
        await sleep(2200);
      }

      const okCount = settles.filter((s) => s.ok).length;
      const failCount = settles.length - okCount;
      const perDay =
        Math.floor((24 * 60) / Number(process.env.HEARTBEAT_EVERY_MINUTES || "5")) * n;
      return {
        ok: okCount > 0,
        payer: avmSigner.address,
        role: picked.role,
        organic_eligible: organicEligible,
        settles,
        ok_count: okCount,
        fail_count: failCount,
        guaranteed_note: `Cron heartbeat: ~${perDay} settles/day when Scheduler fires every ${process.env.HEARTBEAT_EVERY_MINUTES || "5"}m × ${n} settles (wallet funded).`,
      };
    } finally {
      await sql`select pg_advisory_unlock(88442201)`.catch(() => null);
    }
  } finally {
    inflight = false;
  }
}

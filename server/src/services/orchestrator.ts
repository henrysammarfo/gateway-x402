/**
 * Orchestrator rail (AF entry type): client pays GATEWAY → GATEWAY wallet pays
 * peer Exact AVM endpoints on the same network (testnet first).
 * Challenge-legal: we are in the payment flow; downstream settles are real.
 */
import { Buffer } from "node:buffer";
import { x402Client, wrapFetchWithPayment, x402HTTPClient } from "@x402/fetch";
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
import { discoverOnce, loadAliveCandidates } from "./discover.js";
import { formatEndpoint } from "./ranker.js";

export type DownstreamSettle = {
  url: string;
  name: string | null;
  ok: boolean;
  status: number;
  ms: number;
  settle?: unknown;
  error?: string;
  body_preview?: unknown;
};

function orchestratorMnemonic(): string | null {
  return (
    process.env.ORCHESTRATOR_WALLET_MNEMONIC?.trim() ||
    process.env.BUYER2_WALLET_MNEMONIC?.trim() ||
    process.env.BUYER_WALLET_MNEMONIC?.trim() ||
    process.env.GATEWAY_WALLET_MNEMONIC?.trim() ||
    null
  );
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

function isSelfUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const pub = new URL(env.publicUrl);
    if (u.hostname === pub.hostname) return true;
    if (/gateway-x402\.vercel\.app/i.test(u.hostname)) return true;
    if (/gateway-sand-two\.vercel\.app/i.test(u.hostname)) return true;
    if (/localhost|127\.0\.0\.1/i.test(u.hostname)) return true;
  } catch {
    return true;
  }
  return false;
}

function isPayCandidate(url: string): boolean {
  if (!url.startsWith("https://")) return false;
  if (isSelfUrl(url)) return false;
  return true;
}

let cachedFetch: typeof fetch | null = null;
let cachedAddress: string | null = null;

async function paidFetch(): Promise<{ fetch: typeof fetch; address: string; client: x402Client }> {
  const mnemonic = orchestratorMnemonic();
  if (!mnemonic) {
    throw new Error("orchestrator_wallet_missing");
  }
  const caip2 = env.isMainnet ? ALGORAND_MAINNET_CAIP2 : ALGORAND_TESTNET_CAIP2;
  const secretKey = await secretKeyFromMnemonic(mnemonic);
  const avmSigner = toClientAvmSigner(secretKey);
  const client = new x402Client();
  client.register(caip2, new ExactAvmScheme(avmSigner));
  const fetchWithPayment = wrapFetchWithPayment(fetch, client);
  cachedFetch = fetchWithPayment;
  cachedAddress = avmSigner.address;
  return { fetch: fetchWithPayment, address: avmSigner.address, client };
}

async function settlePeer(
  paid: { fetch: typeof fetch; client: x402Client },
  url: string,
  name: string | null,
): Promise<DownstreamSettle> {
  const start = Date.now();
  try {
    const res = await paid.fetch(url, {
      method: "GET",
      headers: { Accept: "application/json", "User-Agent": "GATEWAY-orchestrator/1" },
    });
    const ms = Date.now() - start;
    let settle: unknown = null;
    try {
      settle = new x402HTTPClient(paid.client).getPaymentSettleResponse((n) => res.headers.get(n));
    } catch {
      settle = null;
    }
    let body_preview: unknown = null;
    try {
      const text = await res.text();
      try {
        body_preview = JSON.parse(text);
      } catch {
        body_preview = text.slice(0, 240);
      }
    } catch {
      /* ignore */
    }
    return {
      url,
      name,
      ok: res.ok,
      status: res.status,
      ms,
      settle,
      body_preview,
    };
  } catch (e) {
    return {
      url,
      name,
      ok: false,
      status: 0,
      ms: Date.now() - start,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export function orchestratorConfigured(): boolean {
  return Boolean(orchestratorMnemonic());
}

export async function runOrchestrate(opts: {
  q: string;
  category?: string | null;
  limit?: number;
  maxDownstream?: number;
  feePaid: number;
}) {
  const maxDownstream = Math.min(Math.max(opts.maxDownstream ?? 3, 0), 5);
  const discovery = await discoverOnce({
    q: opts.q,
    category: opts.category ?? null,
    limit: Math.max(opts.limit ?? 8, maxDownstream + 3),
    feePaid: opts.feePaid,
  });

  let peers = (discovery.results || [])
    .filter((r: { url?: string }) => r.url && isPayCandidate(String(r.url)))
    .slice(0, maxDownstream * 3) as Array<{ url: string; name?: string | null }>;

  // If ranker returned only self / empty, still drive pond demand from alive catalog.
  if (peers.length < maxDownstream) {
    const alive = await loadAliveCandidates(opts.category ?? null, 60);
    const extra = alive
      .map(formatEndpoint)
      .filter((r) => r.url && isPayCandidate(String(r.url))) as Array<{ url: string; name?: string | null }>;
    const seen = new Set(peers.map((p) => p.url));
    for (const e of extra) {
      if (seen.has(e.url)) continue;
      peers.push(e);
      seen.add(e.url);
      if (peers.length >= maxDownstream * 3) break;
    }
  }

  if (!peers.length) {
    return {
      mode: "orchestrator" as const,
      network: env.network,
      discovery,
      downstream: [] as DownstreamSettle[],
      downstream_ok: 0,
      orchestrator_configured: orchestratorConfigured(),
      orchestrator_wallet: cachedAddress,
      note: "No https non-self peers in catalog; discovery-only.",
    };
  }

  const paid = await paidFetch();
  const downstream: DownstreamSettle[] = [];
  for (const peer of peers) {
    if (downstream.filter((d) => d.ok).length >= maxDownstream) break;
    const hit = await settlePeer(paid, peer.url, peer.name ?? null);
    // Keep failures for transparency, but stop once we have enough successes
    // or we've attempted maxDownstream*3
    downstream.push(hit);
    if (downstream.length >= maxDownstream * 3) break;
  }

  // Prefer reporting the best attempts (successes first, then first N tries)
  const ok = downstream.filter((d) => d.ok);
  const bad = downstream.filter((d) => !d.ok);
  const reported = [...ok, ...bad].slice(0, Math.max(maxDownstream, ok.length));

  return {
    mode: "orchestrator" as const,
    network: env.network,
    discovery,
    downstream: reported,
    downstream_ok: ok.length,
    attempted: downstream.length,
    orchestrator_configured: true,
    orchestrator_wallet: paid.address,
    note:
      ok.length > 0
        ? "Client paid GATEWAY; GATEWAY wallet paid peers (Exact AVM)."
        : "Client paid GATEWAY; peer catalog returned no successful Exact settles (dead 404s common on testnet).",
  };
}

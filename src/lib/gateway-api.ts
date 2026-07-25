/** Live GATEWAY API client — no mock fallbacks. Network-aware (testnet/mainnet). */

import { getGatewayApiUrl, normalizeApiBase } from "@/lib/network";

export function gatewayApiBase(): string {
  return getGatewayApiUrl();
}

/** @deprecated prefer gatewayApiBase() — kept for sitemap / static imports */
export const GATEWAY_API_URL = normalizeApiBase(
  typeof import.meta !== "undefined"
    ? (import.meta as { env?: Record<string, string> }).env?.VITE_GATEWAY_API_URL
    : undefined,
);

export type GatewayEndpoint = {
  id: string;
  name: string;
  description: string | null;
  url: string;
  method?: string;
  category: string | null;
  tags: string[];
  price_usdc: number | null;
  is_alive: boolean;
  uptime_pct: number | null;
  avg_response_ms: number | null;
  verified_count?: number | null;
  settled_count?: number | null;
  is_verified: boolean;
  challenge_participant: boolean;
  last_seen?: string | null;
  operator_address?: string;
  payment_scheme?: "exact" | "upto" | "stream";
  source?: string;
  discovered_at?: string;
  total_requests_routed?: number;
  total_usdc_routed?: number;
  gateway_earnings_usdc?: number;
};

export type RegistryResponse = {
  total_indexed: number;
  total_alive: number;
  endpoints: GatewayEndpoint[];
  categories: string[];
  network?: string;
};

export type GatewayStats = {
  endpoints_indexed: number;
  endpoints_alive: number;
  volume_routed_usdc: number;
  discovery_fees_usdc: number;
  discovery_queries_24h: number;
  discovery_queries_total: number;
  avg_latency_ms: number;
  avg_uptime_pct: number;
  settled_sum: number;
  fee_pct: number;
  discovery_price_usdc: number;
  network: string;
  traffic: { day: string; volume: number; queries: number }[];
};

export type DiscoveryRow = {
  id: string;
  query_text: string;
  category_filter: string;
  results_returned: number;
  fee_paid_usdc: number;
  agent_address: string;
  timestamp: string;
};

function normalize(ep: GatewayEndpoint): GatewayEndpoint {
  return {
    ...ep,
    description: ep.description || "",
    category: ep.category || "other",
    tags: ep.tags || [],
    price_usdc: ep.price_usdc ?? 0,
    uptime_pct: ep.uptime_pct ?? 0,
    avg_response_ms: ep.avg_response_ms ?? 0,
    operator_address: ep.operator_address || "",
    payment_scheme: ep.payment_scheme || "exact",
    source: ep.source || "goplausible",
    discovered_at: ep.discovered_at || ep.last_seen || new Date().toISOString(),
    total_requests_routed: ep.total_requests_routed ?? ep.settled_count ?? 0,
    total_usdc_routed: ep.total_usdc_routed ?? 0,
    gateway_earnings_usdc: ep.gateway_earnings_usdc ?? 0,
  };
}

/** Free keyword rank against live registry (UI demo — agents pay /discover for volume). */
export async function previewDiscover(q: string, limit = 5): Promise<GatewayEndpoint[]> {
  const params = new URLSearchParams();
  params.set("q", q);
  params.set("limit", String(limit));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetch(`${gatewayApiBase()}/rank?${params}`, {
      headers: { Accept: "application/json" },
      signal: ctrl.signal,
    });
    if (res.ok) {
      const data = (await res.json()) as { results?: GatewayEndpoint[] };
      return (data.results || []).map(normalize);
    }
  } catch {
    /* fall through to client-side rank */
  } finally {
    clearTimeout(timer);
  }

  // Fallback if /rank is down — still better than hanging forever on /registry
  const { endpoints } = await fetchRegistry({ limit: 40, aliveOnly: true });
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return endpoints
    .map((ep) => {
      const text = `${ep.name} ${ep.description} ${ep.category} ${ep.tags.join(" ")}`.toLowerCase();
      const hits = words.filter((w) => text.includes(w)).length;
      const score = (hits / Math.max(words.length, 1)) * 40 + ((ep.uptime_pct || 0) / 100) * 25;
      return { ep, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.ep);
}

export async function fetchRegistry(opts?: {
  category?: string;
  limit?: number;
  aliveOnly?: boolean;
}): Promise<RegistryResponse> {
  const params = new URLSearchParams();
  if (opts?.category) params.set("category", opts.category);
  params.set("limit", String(opts?.limit ?? 100));
  if (opts?.aliveOnly === false) params.set("alive_only", "false");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(`${gatewayApiBase()}/registry?${params}`, {
      headers: { Accept: "application/json" },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`registry ${res.status}`);
    const data = (await res.json()) as RegistryResponse;
    return {
      ...data,
      endpoints: (data.endpoints || []).map(normalize),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRegistryEndpoint(id: string): Promise<GatewayEndpoint | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetch(`${gatewayApiBase()}/registry/${id}`, {
      headers: { Accept: "application/json" },
      signal: ctrl.signal,
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`registry detail ${res.status}`);
    const data = (await res.json()) as { endpoint: GatewayEndpoint };
    return normalize(data.endpoint);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchStats(): Promise<GatewayStats> {
  const res = await fetch(`${gatewayApiBase()}/stats`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`stats ${res.status}`);
  return (await res.json()) as GatewayStats;
}

export async function fetchDiscoveries(opts?: {
  limit?: number;
  category?: string;
}): Promise<DiscoveryRow[]> {
  const params = new URLSearchParams();
  params.set("limit", String(opts?.limit ?? 200));
  if (opts?.category) params.set("category", opts.category);
  const res = await fetch(`${gatewayApiBase()}/discoveries?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`discoveries ${res.status}`);
  const data = (await res.json()) as { discoveries: DiscoveryRow[] };
  return data.discoveries || [];
}

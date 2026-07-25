import type { EndpointRow } from "../db.js";

export function formatEndpoint(ep: EndpointRow) {
  const settled = ep.settled_count || 0;
  const price = ep.price_usdc || 0;
  const volume = settled * price;
  const feePct = 0.02;
  const rawTags = ep.tags || [];
  // Cap tag flood so UI cards never explode boundaries
  const tags = rawTags
    .map((t) => String(t).slice(0, 32))
    .filter(Boolean)
    .slice(0, 8);
  const name = String(ep.name || "Endpoint").slice(0, 96);
  const description = ep.description ? String(ep.description).slice(0, 280) : null;
  return {
    id: ep.id,
    name,
    description,
    url: ep.url,
    method: ep.method,
    category: ep.category,
    price_usdc: ep.price_usdc,
    network: ep.network,
    operator_address: ep.operator_address,
    source: ep.source,
    is_alive: ep.is_alive,
    uptime_pct: ep.uptime_pct,
    avg_response_ms: ep.avg_response_ms,
    verified_count: ep.verified_count,
    settled_count: settled,
    settle_rate:
      ep.verified_count && ep.verified_count > 0
        ? Number(((settled) / ep.verified_count).toFixed(4))
        : null,
    is_verified: ep.is_verified,
    challenge_participant: ep.challenge_participant,
    tags,
    last_seen: ep.last_seen,
    discovered_at: ep.created_at || ep.last_seen,
    total_requests_routed: settled,
    total_usdc_routed: Number(volume.toFixed(4)),
    gateway_earnings_usdc: Number((volume * feePct).toFixed(4)),
    payment_scheme: "exact" as const,
  };
}

function scoreEndpoint(ep: EndpointRow, query: string): number {
  let score = 0;
  const q = query.toLowerCase().trim();
  const words = q.split(/\s+/).filter(Boolean);
  const text = `${ep.name} ${ep.description || ""} ${ep.category || ""} ${(ep.tags || []).join(" ")}`.toLowerCase();

  if (words.length) {
    const hits = words.filter((w) => text.includes(w)).length;
    score += (hits / words.length) * 35;
  }

  if (ep.is_alive) score += 25;
  const verified = Math.max(ep.verified_count || 0, 1);
  const settleRate = Math.min((ep.settled_count || 0) / verified, 1);
  score += settleRate * 20;

  if (ep.last_seen) {
    const ageH = (Date.now() - new Date(ep.last_seen).getTime()) / 3_600_000;
    score += Math.max(0, 10 - ageH) ; // fresher = better, up to 10
  }

  try {
    const host = new URL(ep.url).hostname;
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(host) && !host.includes("localhost")) score += 10;
  } catch {
    /* ignore */
  }

  if (ep.is_verified) score += 5;
  if (ep.challenge_participant) score += 5;
  return score;
}

export function rankEndpoints(endpoints: EndpointRow[], query: string, limit = 5): EndpointRow[] {
  return [...endpoints]
    .map((ep) => ({ ep, score: scoreEndpoint(ep, query) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.ep);
}

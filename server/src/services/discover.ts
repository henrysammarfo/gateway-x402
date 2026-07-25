import type { EndpointRow } from "../db.js";
import { sql } from "../db.js";
import { formatEndpoint, rankEndpoints } from "./ranker.js";

export async function loadAliveCandidates(category: string | null, limit = 80): Promise<EndpointRow[]> {
  if (category) {
    return sql<EndpointRow[]>`
      select * from endpoints
      where is_alive = true and category = ${category}
      order by uptime_pct desc nulls last
      limit ${limit}
    `;
  }
  return sql<EndpointRow[]>`
    select * from endpoints
    where is_alive = true
    order by uptime_pct desc nulls last
    limit ${limit}
  `;
}

export async function discoverOnce(opts: {
  q: string;
  category?: string | null;
  limit?: number;
  feePaid: number;
  /** Paying agent wallet when known (organic vs soak attribution) */
  agentAddress?: string | null;
}) {
  const q = opts.q.trim();
  const category = opts.category || null;
  const limit = Math.min(opts.limit ?? 5, 20);
  const candidates = await loadAliveCandidates(category, 80);
  const ranked = rankEndpoints(candidates, q, limit);
  const agent = opts.agentAddress?.trim() || null;

  await sql`
    insert into discovery_queries (query_text, category_filter, results_returned, fee_paid_usdc, agent_address)
    values (${q}, ${category}, ${ranked.length}, ${opts.feePaid}, ${agent})
  `;

  // Attribute routed intent: each ranked peer is "hit" via GATEWAY gravity well
  if (ranked.length) {
    const ids = ranked.map((r) => r.id);
    await sql`
      update endpoints set
        settled_count = coalesce(settled_count, 0) + 1,
        last_seen = now()
      where id = any(${ids}::uuid[])
    `;
  }

  const totals = await sql<{ alive: number }[]>`
    select count(*) filter (where is_alive)::int as alive from endpoints
  `;

  return {
    query: q,
    category,
    results: ranked.map(formatEndpoint),
    total_alive: totals[0]?.alive ?? 0,
  };
}

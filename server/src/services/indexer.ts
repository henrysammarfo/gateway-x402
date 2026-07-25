import { sql, type EndpointRow } from "../db.js";
import { env } from "../env.js";

const FACILITATOR = env.facilitatorUrl.replace(/\/$/, "");
const LOCALHOST_RE = /localhost|127\.0\.0\.1/i;

type DiscoveryResource = {
  resource?: string;
  resourceUrl?: string;
  url?: string;
  method?: string;
  network?: string;
  description?: string;
  name?: string;
  payTo?: string;
  price?: string | number;
  verified?: number;
  settled?: number;
  /** GoPlausible bazaar live field names */
  verifyCount?: number;
  settleCount?: number;
  lastSeen?: string;
  accepts?: Array<{ network?: string; amount?: string; payTo?: string; asset?: string }>;
};

function pickUrl(r: DiscoveryResource): string {
  return (r.resourceUrl || r.resource || r.url || "").trim();
}

function inferCategory(url: string, description: string): string {
  const text = `${url} ${description}`.toLowerCase();
  if (/yield|apy|defi|lending|borrow/.test(text)) return "yield";
  if (/price|market|data|feed|metrics/.test(text)) return "data";
  if (/compute|inference|model|ai|llm/.test(text)) return "compute";
  if (/translate|language|dub/.test(text)) return "translation";
  if (/risk|score|credit|verify|opinion/.test(text)) return "risk";
  if (/identity|kyc|prism/.test(text)) return "identity";
  return "other";
}

function parsePrice(r: DiscoveryResource): number | null {
  if (typeof r.price === "number") return r.price;
  if (typeof r.price === "string") {
    const n = Number(r.price.replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  const amt = r.accepts?.[0]?.amount;
  if (amt) return Number(amt) / 1_000_000;
  return null;
}

async function probeAlive(url: string): Promise<{ alive: boolean; ms: number }> {
  const start = Date.now();
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(url, { method: "GET", signal: ctrl.signal, redirect: "follow" });
    clearTimeout(t);
    const ms = Date.now() - start;
    // x402 resources should return 402 unpaid; 200 also means reachable
    return { alive: res.status === 402 || (res.status >= 200 && res.status < 500), ms };
  } catch {
    return { alive: false, ms: Date.now() - start };
  }
}

export async function runIndexerOnce(opts?: {
  /** Skip HTTP probes — catalog sync only (fits Vercel Hobby 60s) */
  probe?: boolean;
  probeLimit?: number;
}): Promise<{ found: number; alive: number; probed: number; skipped?: boolean }> {
  const doProbe = opts?.probe !== false;
  const probeLimit = opts?.probeLimit ?? 12;

  // Non-blocking lock — overlapping GCP cron must not pile up and starve /registry.
  const locked = await sql<{ ok: boolean }[]>`
    select pg_try_advisory_lock(420402) as ok
  `;
  if (!locked[0]?.ok) {
    return { found: 0, alive: 0, probed: 0, skipped: true };
  }

  const run = await sql<{ id: string }[]>`
    insert into index_runs default values returning id
  `;
  const runId = run[0].id;
  let found = 0;
  let alive = 0;

  try {
    const networkNeedle = env.isMainnet
      ? "algorand:wGHE2Pwdvd7S12BL5FaOP20EGYesN73ktiC1qzkkit8="
      : "algorand:SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=";

    let offset = 0;
    const limit = 50;
    const resources: DiscoveryResource[] = [];
    const maxPages = 4; // keep cron short so free reads stay responsive

    for (let page = 0; page < maxPages; page++) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 6_000);
      let res: Response;
      try {
        res = await fetch(
          `${FACILITATOR}/discovery/resources?limit=${limit}&offset=${offset}`,
          { headers: { Accept: "application/json" }, signal: ctrl.signal },
        );
      } finally {
        clearTimeout(t);
      }
      if (!res!.ok) break;
      const data = (await res!.json()) as {
        resources?: DiscoveryResource[];
        items?: DiscoveryResource[];
        data?: DiscoveryResource[];
        pagination?: { total?: number };
      };
      const batch = data.resources || data.items || data.data || [];
      if (!Array.isArray(batch) || batch.length === 0) break;
      resources.push(...batch);
      offset += batch.length;
      const total = data.pagination?.total;
      if (total != null && offset >= total) break;
      if (batch.length < limit) break;
    }

    for (const r of resources) {
      const url = pickUrl(r);
      if (!url || LOCALHOST_RE.test(url)) continue;

      const network = r.network || r.accepts?.[0]?.network || "";
      if (network && !network.includes("algorand:")) continue;
      if (network && !network.includes(networkNeedle.split("=")[0])) {
        // keep algorand resources; if network empty, still probe later
        if (env.isMainnet && network.includes("SGO1GKSzyE7")) continue;
        if (!env.isMainnet && network.includes("wGHE2Pwd")) continue;
      }

      const method = (r.method || "GET").toUpperCase();
      const description = r.description || "x402 endpoint on Algorand";
      const name = r.name || `Endpoint ${url.slice(0, 48)}`;
      const price = parsePrice(r);
      const category = inferCategory(url, description);
      const verified = Number(r.verifyCount ?? r.verified ?? 0) || 0;
      const settled = Number(r.settleCount ?? r.settled ?? 0) || 0;
      const payTo = r.payTo || r.accepts?.[0]?.payTo || null;

      const upsert = await sql`
        insert into endpoints (
          name, description, url, method, operator_address, category, price_usdc,
          network, source, verified_count, settled_count, last_seen,
          challenge_participant, is_alive
        ) values (
          ${name}, ${description}, ${url}, ${method}, ${payTo},
          ${category}, ${price}, ${network || null}, ${"goplausible"},
          ${verified}, ${settled},
          ${r.lastSeen ? new Date(r.lastSeen) : null},
          ${true}, ${true}
        )
        on conflict (url, method) do update set
          name = excluded.name,
          description = excluded.description,
          operator_address = coalesce(excluded.operator_address, endpoints.operator_address),
          price_usdc = coalesce(excluded.price_usdc, endpoints.price_usdc),
          network = coalesce(excluded.network, endpoints.network),
          verified_count = greatest(endpoints.verified_count, excluded.verified_count),
          settled_count = greatest(endpoints.settled_count, excluded.settled_count),
          last_seen = coalesce(excluded.last_seen, endpoints.last_seen)
        returning id
      `;
      if (upsert.length) found += 1;
    }

    // Probe a small subset in parallel — must finish under Vercel Hobby 60s
    let probed = 0;
    if (doProbe) {
      const candidates = await sql<EndpointRow[]>`
        select * from endpoints
        order by last_seen desc nulls last
        limit ${probeLimit}
      `;

      const concurrency = 6;
      for (let i = 0; i < candidates.length; i += concurrency) {
        const slice = candidates.slice(i, i + concurrency);
        const results = await Promise.all(
          slice.map(async (ep) => {
            const result = await probeAlive(ep.url);
            return { ep, ...result };
          }),
        );
        for (const { ep, alive: isAlive, ms } of results) {
          probed += 1;
          if (isAlive) alive += 1;
          await sql`
            update endpoints set
              is_alive = ${isAlive},
              avg_response_ms = ${ms},
              last_checked = now(),
              uptime_pct = case
                when ${isAlive} then least(100, coalesce(uptime_pct, 100) + 0.1)
                else greatest(0, coalesce(uptime_pct, 100) - 5)
              end
            where id = ${ep.id}
          `;
        }
      }
    } else {
      const totals = await sql<{ alive: number }[]>`
        select count(*) filter (where is_alive)::int as alive from endpoints
      `;
      alive = totals[0]?.alive ?? 0;
    }

    await sql`
      update index_runs set finished_at = now(), found_count = ${found}, alive_count = ${alive}
      where id = ${runId}
    `;
    return { found, alive, probed };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await sql`
      update index_runs set finished_at = now(), error = ${msg}
      where id = ${runId}
    `;
    throw e;
  } finally {
    await sql`select pg_advisory_unlock(420402)`.catch(() => undefined);
  }
}

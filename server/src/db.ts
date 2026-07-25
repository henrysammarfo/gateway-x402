import postgres from "postgres";
import { env } from "./env.js";

export type EndpointRow = {
  id: string;
  name: string;
  description: string | null;
  url: string;
  method: string;
  operator_address: string | null;
  category: string | null;
  tags: string[] | null;
  price_usdc: number | null;
  network: string | null;
  source: string | null;
  is_alive: boolean;
  uptime_pct: number | null;
  avg_response_ms: number | null;
  verified_count: number | null;
  settled_count: number | null;
  last_seen: Date | null;
  last_checked: Date | null;
  is_verified: boolean;
  challenge_participant: boolean;
  created_at: Date;
};

type Sql = ReturnType<typeof postgres>;
let _sql: Sql | null = null;

export function getSql(): Sql {
  if (!_sql) {
    _sql = postgres(env.databaseUrl, {
      prepare: false,
      // Allow free reads (/registry,/stats) while cron reindex holds a connection.
      // max:1 caused UI "Ranking…" / "Loading registry…" hangs during GCP reindex.
      max: 3,
      idle_timeout: 8,
      max_lifetime: 60 * 5,
      connect_timeout: 4,
      // Fail fast — better 503 than 300s Vercel zombie
      connection: {
        statement_timeout: 6000,
        application_name: "gateway-x402",
      },
    });
  }
  return _sql;
}

/** Lazy postgres client (no connect on import — Vercel cold start safe). */
export const sql: Sql = new Proxy(function sqlTag() {} as unknown as Sql, {
  apply(_target, _thisArg, argArray) {
    const client = getSql() as unknown as (...args: unknown[]) => unknown;
    return client(...argArray);
  },
  get(_target, prop, _receiver) {
    const client = getSql() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    return typeof value === "function" ? value.bind(client) : value;
  },
});

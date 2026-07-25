import { Link } from "@tanstack/react-router";
import { Search, Globe, FileText, MessagesSquare, Network, Zap, Coins, ArrowRight, ShieldCheck } from "lucide-react";
import { fetchRegistry, fetchStats, type GatewayEndpoint } from "@/lib/gateway-api";
import { useLivePoll } from "@/hooks/useLivePoll";

const paths = [
  { icon: Search, title: "Web search", body: "Agents that search Algorand x402 land on GATEWAY first." },
  { icon: Globe, title: "Agent platforms", body: "Live on Agentverse + MCP (/mcp). Skill.md + OpenClaw for coding agents." },
  { icon: FileText, title: "Machine cards", body: "agents.txt · llms.txt · /.well-known/x402.json · og + sitemap for crawlers." },
  { icon: MessagesSquare, title: "Bazaar lattice", body: "Paid /discover /batch /diff /probe /orchestrate via GoPlausible." },
  { icon: Network, title: "Facilitator sync", body: "GCP cron reindexes the GoPlausible discovery catalog ~60s." },
];

const routing = [
  { title: "Discover", body: "Agent asks GATEWAY for the best endpoint for a task.", icon: Search },
  { title: "Route", body: "GATEWAY forwards the paid request to the endpoint.", icon: Zap },
  { title: "Settle", body: "Operator paid 98%. GATEWAY keeps a 2% honesty fee.", icon: Coins },
];

type CardEp = Pick<
  GatewayEndpoint,
  "id" | "name" | "description" | "category" | "price_usdc" | "is_alive" | "uptime_pct" | "is_verified"
>;

export function BelowFold() {
  const { data: live, error: liveError, updatedAt } = useLivePoll(
    async () => {
      const [registry, liveStats] = await Promise.all([
        fetchRegistry({ limit: 8, aliveOnly: true }),
        fetchStats(),
      ]);
      return { registry, liveStats };
    },
    { intervalMs: 4000 },
  );

  const stats = live?.liveStats ?? null;
  const featured: CardEp[] = live?.registry.endpoints.slice(0, 6) ?? [];

  const statTiles = stats
    ? [
        { k: "Endpoints", v: stats.endpoints_indexed.toLocaleString() },
        { k: "USDC routed", v: `$${stats.volume_routed_usdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
        { k: "Queries · 24h", v: stats.discovery_queries_24h.toLocaleString() },
        { k: "Latency", v: `${stats.avg_latency_ms} ms` },
      ]
    : [
        { k: "Endpoints", v: "—" },
        { k: "USDC routed", v: "—" },
        { k: "Queries · 24h", v: "—" },
        { k: "Latency", v: "—" },
      ];

  const liveHint = updatedAt
    ? `live · ${Math.max(0, Math.round((Date.now() - updatedAt) / 1000))}s ago`
    : liveError
      ? "live feed reconnecting…"
      : "warming live feed…";

  return (
    <>
      <section className="border-y border-border">
        <div className="max-w-6xl mx-auto px-6 pt-4 text-center">
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{liveHint}</p>
        </div>
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4">
          {statTiles.map((s, i) => (
            <div
              key={s.k}
              className={`py-14 px-6 text-center ${i > 0 ? "md:border-l border-border" : ""} ${i === 2 ? "border-l md:border-l" : ""} ${i === 1 ? "border-l md:border-l" : ""}`}
            >
              <div className="font-display text-5xl md:text-6xl">{s.v}</div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mt-3">{s.k}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-32 md:py-40 px-6 md:px-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-20">
            <p className="font-script text-signal text-xl">the roomba principle</p>
            <h2 className="font-display text-5xl md:text-7xl mt-3 leading-[1]">
              Five paths.<br/>Every agent arrives.
            </h2>
            <p className="text-muted-foreground mt-6 leading-relaxed">
              Without any developer installing anything, agents find GATEWAY through
              the places they already look.
            </p>
          </div>
          <div className="grid md:grid-cols-3 lg:grid-cols-5 border-t border-l border-border">
            {paths.map((p, i) => (
              <div
                key={p.title}
                className="border-r border-b border-border p-8 group hover:bg-white/[0.02] transition-colors"
              >
                <p.icon size={20} strokeWidth={1.4} className="text-signal mb-6" />
                <div className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground mb-2">
                  Path {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="font-display text-2xl mb-3">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-32 md:py-40 px-6 md:px-12 border-t border-border">
        <div className="max-w-5xl mx-auto text-center">
          <p className="font-script text-signal text-xl">how routing works</p>
          <h2 className="font-display text-5xl md:text-7xl mt-3 leading-[1]">
            Agent → GATEWAY → Endpoint
          </h2>
          <p className="text-muted-foreground mt-6 max-w-xl mx-auto">
            One request. One payment. One settled routing. Verifiably on Algorand.
          </p>

          <div className="grid md:grid-cols-3 gap-px bg-border mt-20 border border-border">
            {routing.map((r, i) => (
              <div key={r.title} className="bg-background p-10 text-left">
                <span className="font-display text-6xl text-muted-foreground/25">
                  0{i + 1}
                </span>
                <r.icon size={22} strokeWidth={1.4} className="text-signal mt-6 mb-4" />
                <h3 className="font-display text-3xl mb-2">{r.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-32 md:py-40 px-6 md:px-12 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-end justify-between mb-16 flex-wrap gap-4">
            <div>
              <p className="font-script text-signal text-xl">the registry</p>
              <h2 className="font-display text-5xl md:text-7xl mt-3">Live endpoints</h2>
            </div>
            <Link to="/registry" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-2 group">
              Browse all
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          {featured.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 border-t border-l border-border">
              {featured.slice(0, 6).map((e) => (
                <Link
                  key={e.id}
                  to="/registry/$endpointId"
                  params={{ endpointId: e.id }}
                  className="border-r border-b border-border p-8 group hover:bg-white/[0.02] transition-colors overflow-hidden min-w-0"
                >
                  <div className="flex items-center justify-between mb-6 gap-2 min-w-0">
                    <span className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground truncate">{e.category}</span>
                    {e.is_verified && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-signal shrink-0">
                        <ShieldCheck size={12} /> verified
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-3xl group-hover:text-signal transition-colors truncate" title={e.name}>{e.name}</h3>
                  <p className="text-sm text-muted-foreground mt-3 line-clamp-2 leading-relaxed break-words">{e.description}</p>
                  <div className="flex items-center justify-between mt-8 pt-6 border-t border-border text-xs gap-2 min-w-0">
                    <span className="text-muted-foreground truncate">{e.price_usdc} USDC</span>
                    <span className={`shrink-0 ${e.is_alive ? "text-signal" : "text-destructive"}`}>{e.uptime_pct}%</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Loading live endpoints…</p>
          )}
        </div>
      </section>

      <section className="py-40 px-6 md:px-12 text-center border-t border-border">
        <p className="font-script text-signal text-xl">ship something worth finding</p>
        <h2 className="font-display text-6xl md:text-8xl mt-3 max-w-3xl mx-auto leading-[0.95]">
          Your endpoint<br/>is already indexed.
        </h2>
        <p className="text-muted-foreground mt-8 max-w-lg mx-auto">
          Claim your listing, verify your operator wallet, start earning routed volume.
        </p>
        <div className="mt-10 flex flex-wrap gap-3 justify-center">
          <Link
            to="/register-endpoint"
            className="bg-foreground text-background px-8 py-3.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition"
          >
            Register endpoint
          </Link>
          <Link
            to="/for-operators"
            className="border border-border px-8 py-3.5 rounded-full text-sm font-medium hover:bg-accent transition"
          >
            For operators
          </Link>
        </div>
      </section>
    </>
  );
}

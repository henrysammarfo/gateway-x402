import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { fetchRegistry, type GatewayEndpoint } from "@/lib/gateway-api";
import { useMemo, useState } from "react";
import { Search, ShieldCheck, Activity, ArrowUpDown } from "lucide-react";
import { useLivePoll } from "@/hooks/useLivePoll";
import { absUrl, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/registry")({
  head: () => ({
    meta: pageMeta({
      title: "Registry — every x402 endpoint on Algorand · GATEWAY",
      description:
        "Live GATEWAY registry: every indexed Algorand x402 endpoint, sorted by volume, uptime, category, and price. Auto-refreshed.",
      path: "/registry",
    }),
    links: [{ rel: "canonical", href: absUrl("/registry") }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absUrl("/") },
            { "@type": "ListItem", position: 2, name: "Registry", item: absUrl("/registry") },
          ],
        }),
      },
    ],
  }),
  component: Registry,
});

type Cat = "all" | "yield" | "data" | "compute" | "translation" | "risk" | "identity" | "other";
const categories: Cat[] = ["all", "yield", "data", "compute", "translation", "risk", "identity", "other"];

function Registry() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("all");
  const [sort, setSort] = useState<"volume" | "uptime" | "price">("volume");
  const { data, error, loading, updatedAt } = useLivePoll(
    () => fetchRegistry({ limit: 100, aliveOnly: false }),
    { intervalMs: 12_000 },
  );

  const endpoints = data?.endpoints ?? [];
  const totalAlive = data?.total_alive ?? null;

  const rows = useMemo(() => {
    return endpoints
      .filter((e) => cat === "all" || e.category === cat)
      .filter((e) => !q || `${e.name} ${e.description} ${e.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => {
        if (sort === "volume") return (b.total_requests_routed || 0) - (a.total_requests_routed || 0);
        if (sort === "uptime") return (b.uptime_pct || 0) - (a.uptime_pct || 0);
        return (a.price_usdc || 0) - (b.price_usdc || 0);
      });
  }, [endpoints, q, cat, sort]);

  const subtitle =
    totalAlive != null
      ? `Live catalog · ${totalAlive} alive · ${endpoints.length} indexed${updatedAt ? ` · ${Math.round((Date.now() - updatedAt) / 1000)}s ago` : ""}`
      : "Live catalog from gateway-x402.vercel.app";

  return (
    <PageShell>
      <PageHero eyebrow="registry" title="Every endpoint. Auto-indexed." subtitle={subtitle} />

      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="liquid-glass rounded-2xl p-4 flex flex-col md:flex-row gap-3 mb-8">
          <div className="flex-1 flex items-center gap-3 px-4 py-2.5 rounded-full bg-background/40 border border-border/40">
            <Search size={16} className="text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search endpoints, tags, operators…"
              className="bg-transparent outline-none text-sm w-full placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-full text-xs uppercase tracking-widest border transition ${cat === c ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                {c}
              </button>
            ))}
          </div>
          <button
            onClick={() => setSort(sort === "volume" ? "uptime" : sort === "uptime" ? "price" : "volume")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border text-xs text-muted-foreground hover:text-foreground transition"
          >
            <ArrowUpDown size={12} /> {sort}
          </button>
        </div>

        {loading && <p className="text-sm text-muted-foreground py-10 text-center">Loading live registry…</p>}
        {error && <p className="text-sm text-destructive py-10 text-center">Failed to load registry: {error}</p>}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((e) => (
            <Link
              key={e.id}
              to="/registry/$endpointId"
              params={{ endpointId: e.id }}
              className="liquid-glass rounded-2xl p-6 group hover:border-signal/40 transition-colors overflow-hidden min-w-0 flex flex-col"
            >
              <div className="flex items-center justify-between mb-4 gap-2 min-w-0">
                <span className="text-xs uppercase tracking-widest text-muted-foreground truncate">{e.category}</span>
                {e.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs text-signal shrink-0">
                    <ShieldCheck size={12} /> verified
                  </span>
                )}
              </div>
              <h3 className="font-display text-2xl group-hover:text-signal transition-colors truncate" title={e.name}>
                {e.name}
              </h3>
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2 break-words">{e.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5 min-w-0">
                {e.tags.slice(0, 6).map((t) => (
                  <span
                    key={t}
                    title={t}
                    className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full border border-border/60 text-muted-foreground max-w-[9rem] truncate"
                  >
                    {t}
                  </span>
                ))}
                {e.tags.length > 6 && (
                  <span className="text-[10px] text-muted-foreground px-1">+{e.tags.length - 6}</span>
                )}
              </div>
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/60 text-xs gap-2 min-w-0">
                <span className="text-muted-foreground truncate">${e.price_usdc} · {e.payment_scheme}</span>
                <span className={`shrink-0 ${e.is_alive ? "text-signal" : "text-destructive"}`}>
                  <Activity size={12} className="inline mr-1" />
                  {e.uptime_pct}%
                </span>
              </div>
            </Link>
          ))}
          {!loading && !error && rows.length === 0 && (
            <div className="col-span-full text-center text-muted-foreground py-20">
              No endpoints match. Try a different filter.
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}

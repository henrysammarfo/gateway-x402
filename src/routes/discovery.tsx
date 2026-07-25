import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { previewDiscover, type GatewayEndpoint } from "@/lib/gateway-api";
import { useState } from "react";
import { Search, Sparkles, ShieldCheck, Activity } from "lucide-react";
import { absUrl, pageMeta } from "@/lib/seo";

const API = "https://gateway-x402.vercel.app";

export const Route = createFileRoute("/discovery")({
  head: () => ({
    meta: pageMeta({
      title: "Discovery — search x402 endpoints on Algorand · GATEWAY",
      description:
        "Preview GATEWAY ranking against the live registry. Agents settle Exact AVM GET /discover (0.001 USDC) or /orchestrate for on-chain volume.",
      path: "/discovery",
    }),
    links: [{ rel: "canonical", href: absUrl("/discovery") }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absUrl("/") },
            { "@type": "ListItem", position: 2, name: "Discovery", item: absUrl("/discovery") },
          ],
        }),
      },
    ],
  }),
  component: Discovery,
});

function Discovery() {
  const [q, setQ] = useState("yield on stablecoins");
  const [results, setResults] = useState<GatewayEndpoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ran, setRan] = useState(false);

  async function runDiscover(query: string) {
    setLoading(true);
    setError(null);
    try {
      const ranked = await previewDiscover(query, 5);
      setResults(ranked);
      setRan(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <PageHero
        eyebrow="live preview"
        title="Ask. GATEWAY ranks. Route."
        subtitle="This page is a free rank preview over GET /rank. Agents settle GET /discover (0.001 USDC) or /orchestrate for on-chain volume."
      />

      <section className="max-w-4xl mx-auto px-6 pb-24">
        <p className="mb-6 text-sm text-muted-foreground border border-border/60 rounded-xl px-4 py-3">
          Human demo ≠ agent settle. Paid Exact AVM paths:{" "}
          <a className="underline underline-offset-2" href={`${API}/discover?q=yield`} target="_blank" rel="noreferrer">
            /discover
          </a>
          {" · "}
          <a className="underline underline-offset-2" href={`${API}/orchestrate?q=yield&n=2`} target="_blank" rel="noreferrer">
            /orchestrate
          </a>
          {" · "}
          <Link to="/for-agents" className="underline underline-offset-2">
            for agents
          </Link>
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runDiscover(q);
          }}
          className="liquid-glass rounded-2xl p-4 flex items-center gap-3"
        >
          <Search size={18} className="text-muted-foreground ml-2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Describe what your agent needs…"
            className="flex-1 bg-transparent outline-none text-base placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-medium hover:bg-white/90 transition disabled:opacity-60"
          >
            {loading ? "Ranking…" : "Discover"}
          </button>
        </form>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        {ran && (
          <div className="mt-8 space-y-3">
            <p className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Sparkles size={12} className="text-signal" /> {results.length} ranked results · live registry
            </p>
            {results.map((e, i) => (
              <div key={e.id} className="liquid-glass rounded-2xl p-5 flex items-center gap-6">
                <div className="font-display text-4xl text-muted-foreground/40 w-10 text-center">{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-xl truncate">{e.name}</h3>
                    {e.is_verified && <ShieldCheck size={12} className="text-signal" />}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{e.description}</p>
                </div>
                <div className="hidden md:block text-right text-xs">
                  <div className="text-muted-foreground">${e.price_usdc}</div>
                </div>
                <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground">
                  <Activity size={12} /> {e.uptime_pct}%
                </div>
              </div>
            ))}
            {!loading && results.length === 0 && (
              <p className="text-sm text-muted-foreground">No matches — try another query.</p>
            )}
          </div>
        )}
      </section>
    </PageShell>
  );
}

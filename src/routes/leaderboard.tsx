import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { fetchRegistry } from "@/lib/gateway-api";
import { useMemo, useState } from "react";
import { Trophy, ShieldCheck, Github, ExternalLink } from "lucide-react";
import { useLivePoll } from "@/hooks/useLivePoll";
import { absUrl, pageMeta } from "@/lib/seo";
import { API_ORIGIN, MACHINE_LINKS } from "@/lib/machine-links";
import { GITHUB_REPO } from "@/lib/github";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: pageMeta({
      title: "Leaderboard — top x402 endpoints on Algorand · GATEWAY",
      description:
        "Top Algorand x402 endpoints by routed volume — live from GATEWAY. Machine cards: agents.txt, llms.txt, x402.json, MCP, sitemap.",
      path: "/leaderboard",
    }),
    links: [{ rel: "canonical", href: absUrl("/leaderboard") }],
  }),
  component: Leaderboard,
});

function Leaderboard() {
  const [window, setWindow] = useState<"24h" | "7d" | "30d">("7d");
  const { data, loading, error, updatedAt } = useLivePoll(
    () => fetchRegistry({ limit: 100, aliveOnly: false }),
    { intervalMs: 12_000 },
  );
  const endpoints = data?.endpoints ?? [];

  const ranked = useMemo(
    () =>
      [...endpoints].sort((a, b) => {
        const volDiff = (b.total_usdc_routed ?? 0) - (a.total_usdc_routed ?? 0);
        if (volDiff !== 0) return volDiff;
        return (b.settled_count ?? b.total_requests_routed ?? 0) - (a.settled_count ?? a.total_requests_routed ?? 0);
      }),
    [endpoints],
  );

  const subtitle = updatedAt
    ? `Ranked by routed USDC · live ${Math.round((Date.now() - updatedAt) / 1000)}s ago`
    : "Ranked by routed USDC. Live from GATEWAY.";

  return (
    <PageShell>
      <PageHero eyebrow="leaderboard" title="Volume speaks." subtitle={subtitle} />
      <section className="max-w-5xl mx-auto px-6 pb-10">
        <div className="liquid-glass rounded-2xl p-6 md:p-8 mb-10">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">Machine surfaces</p>
              <h2 className="font-display text-3xl mt-2">Every door agents use.</h2>
              <p className="text-sm text-muted-foreground mt-2 max-w-xl">
                Not just the API root and one llms.txt — the full pull stack. Click GitHub for the
                repo; use these for the living well.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={GITHUB_REPO}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition"
              >
                <Github size={14} /> GitHub
              </a>
              <a
                href={API_ORIGIN}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-signal/40 text-xs uppercase tracking-widest text-signal hover:bg-signal/10 transition"
              >
                API <ExternalLink size={12} />
              </a>
            </div>
          </div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {MACHINE_LINKS.map((m) => (
              <li key={m.href}>
                <a
                  href={m.href}
                  {...(m.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-4 py-3 text-sm hover:border-signal/40 hover:bg-white/[0.02] transition"
                >
                  <span className="font-medium truncate">{m.label}</span>
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground shrink-0">
                    {m.hint}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-center gap-2 mb-8">
          {(["24h", "7d", "30d"] as const).map((w) => (
            <button
              key={w}
              onClick={() => setWindow(w)}
              className={`px-4 py-2 rounded-full text-xs uppercase tracking-widest border transition ${window === w ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
            >
              {w}
            </button>
          ))}
        </div>

        {error && <p className="text-sm text-destructive text-center mb-6">{error}</p>}
        {loading && !error && (
          <p className="text-sm text-muted-foreground text-center mb-6">Loading leaderboard…</p>
        )}

        <div className="liquid-glass rounded-2xl divide-y divide-border/60">
          {ranked.map((e, i) => (
            <Link
              key={e.id}
              to="/registry/$endpointId"
              params={{ endpointId: e.id }}
              className="flex items-center gap-6 p-5 hover:bg-white/[0.02] transition"
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center font-display text-xl shrink-0 ${i === 0 ? "bg-gold/20 text-gold" : i === 1 ? "bg-signal/20 text-signal" : i === 2 ? "bg-aurora/30 text-aurora" : "bg-white/5 text-muted-foreground"}`}
              >
                {i < 3 ? <Trophy size={18} /> : i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="font-display text-xl truncate">{e.name}</h3>
                  {e.is_verified && <ShieldCheck size={12} className="text-signal shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground truncate">{e.description}</p>
              </div>
              <div className="text-right shrink-0">
                <div className="font-display text-2xl">${(e.total_usdc_routed ?? 0).toFixed(2)}</div>
                <div className="text-xs text-muted-foreground">
                  {(e.settled_count ?? e.total_requests_routed ?? 0).toLocaleString()} calls
                </div>
              </div>
            </Link>
          ))}
          {!loading && ranked.length === 0 && (
            <p className="p-8 text-center text-sm text-muted-foreground">No endpoints indexed yet.</p>
          )}
        </div>
      </section>
    </PageShell>
  );
}

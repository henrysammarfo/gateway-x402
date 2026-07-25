import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { BookOpen, Code2, HelpCircle, Zap, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const sections = [
  { slug: "quickstart", icon: Zap, title: "Quickstart", body: "Make your first discovery + routed call in under 5 minutes.", tags: ["Getting started"], updated: "2026-07-18" },
  { slug: "api", icon: Code2, title: "API reference", body: "/discover, /route, /registry, /register — request and response shapes.", tags: ["Reference"], updated: "2026-07-15" },
  { slug: "x402", icon: BookOpen, title: "x402 primer", body: "How the x402 payment scheme works with the GoPlausible facilitator on Algorand.", tags: ["Concepts"], updated: "2026-07-10" },
  { slug: "faq", icon: HelpCircle, title: "FAQ", body: "Verification, ranking, fees, and operator questions.", tags: ["Support"], updated: "2026-07-05" },
];

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Docs · GATEWAY" },
      { name: "description", content: "Quickstart, API reference, and x402 fundamentals for GATEWAY on Algorand." },
      { property: "og:title", content: "Docs · GATEWAY" },
      { property: "og:description", content: "Quickstart, API reference, and x402 fundamentals for GATEWAY on Algorand." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/docs" },
    ],
    links: [{ rel: "canonical", href: "/docs" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "Docs", item: "/docs" }] }) },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "GATEWAY Documentation",
          itemListElement: sections.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.title,
            url: `/docs/${s.slug}`,
          })),
        }),
      },
    ],
  }),
  component: Docs,
});

const allTags = Array.from(new Set(sections.flatMap((s) => s.tags)));
const PAGE_SIZE = 6;

function score(text: string, q: string) {
  if (!q) return 0;
  const t = text.toLowerCase();
  let s = 0;
  for (const term of q.toLowerCase().split(/\s+/).filter(Boolean)) if (t.includes(term)) s += term.length;
  return s;
}

function Docs() {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [sort, setSort] = useState<"newest" | "relevance">("newest");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = sections.filter((s) => {
      const matchesQ = !query || s.title.toLowerCase().includes(query) || s.body.toLowerCase().includes(query);
      const matchesT = !active || s.tags.includes(active);
      return matchesQ && matchesT;
    });
    if (sort === "relevance" && query) {
      return [...list].sort((a, b) => score(b.title + " " + b.body, query) - score(a.title + " " + a.body, query));
    }
    return [...list].sort((a, b) => b.updated.localeCompare(a.updated));
  }, [q, active, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <PageShell>
      <PageHero eyebrow="documentation" title="Build with GATEWAY." subtitle="Everything you need to route paid agent traffic on Algorand." />

      <section className="max-w-5xl mx-auto px-6 pt-16 pb-8">
        <div className="flex items-center gap-3 border border-border rounded-full px-5 py-3 focus-within:border-signal/60 transition">
          <Search size={16} className="text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search documentation…"
            className="bg-transparent outline-none flex-1 text-sm placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-5">
          <button
            onClick={() => { setActive(null); setPage(1); }}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs border transition",
              active === null ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            All
          </button>
          {allTags.map((t) => (
            <button
              key={t}
              onClick={() => { setActive(t); setPage(1); }}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs border transition",
                active === t ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2 text-xs">
            <label className="text-muted-foreground">Sort</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "relevance")}
              className="bg-transparent border border-border rounded-full px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-signal/60"
            >
              <option value="newest">Recently updated</option>
              <option value="relevance" disabled={!q.trim()}>Relevance</option>
            </select>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-16">
        {pageItems.length === 0 ? (
          <div className="py-24 text-center text-muted-foreground text-sm border-t border-border">No docs match your filter.</div>
        ) : (
          <div className="grid md:grid-cols-2 border-t border-l border-border">
            {pageItems.map((s) => (
              <Link
                key={s.slug}
                to="/docs/$slug"
                params={{ slug: s.slug }}
                className="border-r border-b border-border p-10 hover:bg-foreground/[0.03] transition-colors group"
              >
                <s.icon size={22} strokeWidth={1.4} className="text-signal mb-6" />
                <h3 className="font-display text-3xl group-hover:text-signal transition">{s.title}</h3>
                <p className="text-muted-foreground mt-3 leading-relaxed">{s.body}</p>
                <div className="mt-5 flex gap-2">
                  {s.tags.map((t) => (
                    <span key={t} className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">{t}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {filtered.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 pb-32 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            Page {current} of {totalPages} · {filtered.length} article{filtered.length === 1 ? "" : "s"}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={current === 1}
              className="p-2 rounded-full border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition"
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={current === totalPages}
              className="p-2 rounded-full border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition"
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </section>
      )}
    </PageShell>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { journalPosts } from "@/content/journal";
import { absUrl, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: pageMeta({
      title: "Journal — field notes from GATEWAY · Henry Sam Marfo",
      description:
        "Notes on x402, Algorand, agent commerce, and building the discovery layer — written by Henry.",
      path: "/blog",
    }),
    links: [{ rel: "canonical", href: absUrl("/blog") }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "GATEWAY Journal",
          url: absUrl("/blog"),
          author: { "@type": "Person", name: "Henry Sam Marfo" },
          blogPost: journalPosts.map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            datePublished: p.iso,
            description: p.excerpt,
            url: absUrl(`/blog/${p.slug}`),
            keywords: p.tags.join(", "),
          })),
        }),
      },
    ],
  }),
  component: Blog,
});

/** @deprecated use journalPosts — kept for any lingering imports */
export const posts = journalPosts;

const allTags = Array.from(new Set(journalPosts.flatMap((p) => p.tags)));
const PAGE_SIZE = 6;

function score(text: string, q: string) {
  if (!q) return 0;
  const t = text.toLowerCase();
  let s = 0;
  for (const term of q.toLowerCase().split(/\s+/).filter(Boolean)) {
    if (t.includes(term)) s += term.length;
  }
  return s;
}

function Blog() {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [sort, setSort] = useState<"newest" | "relevance">("newest");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = journalPosts.filter((p) => {
      const matchesQ =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.excerpt.toLowerCase().includes(query) ||
        p.body.some((b) => b.toLowerCase().includes(query));
      const matchesT = !active || p.tags.includes(active);
      return matchesQ && matchesT;
    });
    if (sort === "relevance" && query) {
      return [...list].sort(
        (a, b) =>
          score(b.title + " " + b.excerpt + " " + b.body.join(" "), query) -
          score(a.title + " " + a.excerpt + " " + a.body.join(" "), query),
      );
    }
    return [...list].sort((a, b) => b.iso.localeCompare(a.iso));
  }, [q, active, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <PageShell>
      <PageHero
        eyebrow="journal"
        title="Field notes."
        subtitle="Written as I build — accurate to the challenge rails, honest about gravity."
      />

      <section className="max-w-4xl mx-auto px-6 pt-16 pb-8">
        <div className="flex items-center gap-3 border border-border rounded-full px-5 py-3 focus-within:border-signal/60 transition">
          <Search size={16} className="text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search posts…"
            className="bg-transparent outline-none flex-1 text-sm placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-5">
          <button
            onClick={() => {
              setActive(null);
              setPage(1);
            }}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs border transition",
              active === null
                ? "bg-foreground text-background border-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            All
          </button>
          {allTags.map((t) => (
            <button
              key={t}
              onClick={() => {
                setActive(t);
                setPage(1);
              }}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs border transition",
                active === t
                  ? "bg-foreground text-background border-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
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
              <option value="newest">Newest</option>
              <option value="relevance" disabled={!q.trim()}>
                Relevance
              </option>
            </select>
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-16 divide-y divide-border border-t border-border">
        {pageItems.length === 0 && (
          <div className="py-24 text-center text-muted-foreground text-sm">No posts match your filter.</div>
        )}
        {pageItems.map((p) => (
          <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="block py-10 group">
            <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
              <span>{p.date}</span>
              {p.tags.map((t) => (
                <span key={t} className="text-signal/80">
                  {t}
                </span>
              ))}
            </div>
            <h2 className="font-display text-4xl md:text-5xl mt-3 group-hover:text-signal transition-colors">
              {p.title}
            </h2>
            <p className="text-muted-foreground mt-4 leading-relaxed max-w-2xl">{p.excerpt}</p>
          </Link>
        ))}
      </section>

      {filtered.length > 0 && (
        <section className="max-w-4xl mx-auto px-6 pb-32 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            Page {current} of {totalPages} · {filtered.length} post{filtered.length === 1 ? "" : "s"}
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

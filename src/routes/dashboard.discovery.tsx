import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { fetchDiscoveries, type DiscoveryRow } from "@/lib/gateway-api";
import { Search, Filter, ChevronLeft, ChevronRight } from "lucide-react";

const SORT_OPTIONS = ["newest", "oldest", "fee", "results"] as const;
type SortOption = (typeof SORT_OPTIONS)[number];
const PAGE_SIZES = [10, 25, 50] as const;
type PageSize = (typeof PAGE_SIZES)[number];

const searchSchema = z.object({
  q: z.string().optional().default(""),
  category: z.string().optional().default("all"),
  sort: z
    .enum(SORT_OPTIONS)
    .catch("newest")
    .default("newest"),
  page: z.coerce.number().int().min(1).catch(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .transform((v) => (PAGE_SIZES.includes(v as PageSize) ? (v as PageSize) : 10))
    .catch(10)
    .default(10),
});

export const Route = createFileRoute("/dashboard/discovery")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Discovery log · GATEWAY" },
      { name: "description", content: "Every agent discovery query routed through GATEWAY." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Discovery,
});

function Discovery() {
  const navigate = useNavigate();
  const { q: query, category: cat, sort, page, pageSize } = Route.useSearch();
  const [discoveryLog, setDiscoveryLog] = useState<DiscoveryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchDiscoveries({ limit: 200 })
      .then((rows) => {
        if (!cancelled) setDiscoveryLog(rows);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(discoveryLog.map((q) => q.category_filter).filter(Boolean)))],
    [discoveryLog]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = discoveryLog.filter((q) => {
      if (cat !== "all" && q.category_filter !== cat) return false;
      if (needle && !q.query_text.toLowerCase().includes(needle)) return false;
      return true;
    });
    const sorted = [...rows];
    switch (sort) {
      case "oldest":
        sorted.sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp));
        break;
      case "fee":
        sorted.sort((a, b) => b.fee_paid_usdc - a.fee_paid_usdc);
        break;
      case "results":
        sorted.sort((a, b) => b.results_returned - a.results_returned);
        break;
      case "newest":
      default:
        sorted.sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp));
    }
    return sorted;
  }, [discoveryLog, query, cat, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const pageRows = filtered.slice(pageStart, pageStart + pageSize);

  const updateSearch = (patch: Record<string, unknown>) =>
    navigate({
      to: "/dashboard/discovery",
      search: (p: any) => ({ ...p, ...patch }),
      replace: true,
    });

  const setQuery = (value: string) => updateSearch({ q: value, page: 1 });
  const setCat = (value: string) => updateSearch({ category: value, page: 1 });
  const setSort = (value: SortOption) => updateSearch({ sort: value, page: 1 });
  const setPageSize = (value: PageSize) => updateSearch({ pageSize: value, page: 1 });
  const setPage = (value: number) => updateSearch({ page: Math.max(1, Math.min(totalPages, value)) });

  return (
    <div className="p-8 md:p-12 max-w-7xl mx-auto space-y-10">
      <header>
        <p className="font-script text-signal text-lg">agent queries</p>
        <h1 className="font-display text-4xl mt-1">Discovery log</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-xl">
          Live tail of discovery calls agents made against the registry.
        </p>
      </header>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading && !error && <p className="text-sm text-muted-foreground">Loading discovery log…</p>}

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <label className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search queries…"
            aria-label="Search discovery queries"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-border bg-card text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by category">
          <Filter size={12} className="text-muted-foreground self-center mr-1" aria-hidden />
          {categories.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-full text-xs uppercase tracking-[0.16em] border transition ${
                cat === c
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground/50"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
          <label htmlFor="disc-sort">Sort</label>
          <select
            id="disc-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="px-3 py-1.5 rounded-full border border-border bg-card text-foreground text-xs uppercase tracking-[0.16em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="fee">Highest fee</option>
            <option value="results">Most results</option>
          </select>
          <label htmlFor="disc-size" className="ml-3">Per page</label>
          <select
            id="disc-size"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value) as PageSize)}
            className="px-3 py-1.5 rounded-full border border-border bg-card text-foreground text-xs uppercase tracking-[0.16em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <p className="text-xs text-muted-foreground">
          {filtered.length === 0
            ? "No results"
            : `Showing ${pageStart + 1}–${Math.min(pageStart + pageSize, filtered.length)} of ${filtered.length}`}
        </p>
      </div>

      <div className="rounded-2xl border border-border overflow-hidden bg-card">
        <table className="w-full text-sm">
          <thead className="text-[11px] text-muted-foreground uppercase tracking-[0.18em]">
            <tr className="border-b border-border">
              <th className="text-left px-6 py-5">Query</th>
              <th className="text-left px-4 py-5">Category</th>
              <th className="text-left px-4 py-5">Results</th>
              <th className="text-left px-4 py-5">Agent</th>
              <th className="text-left px-4 py-5">Fee</th>
              <th className="text-left px-4 py-5">When</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((q) => (
              <tr key={q.id} className="border-b border-border last:border-b-0 hover:bg-foreground/[0.03] transition">
                <td className="px-6 py-4">&ldquo;{q.query_text}&rdquo;</td>
                <td className="px-4 py-4 text-muted-foreground">{q.category_filter}</td>
                <td className="px-4 py-4">{q.results_returned}</td>
                <td className="px-4 py-4 font-mono text-xs text-muted-foreground">{q.agent_address}</td>
                <td className="px-4 py-4 text-signal">${q.fee_paid_usdc}</td>
                <td className="px-4 py-4 text-xs text-muted-foreground">{new Date(q.timestamp).toLocaleString()}</td>
              </tr>
            ))}
            {!loading && pageRows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm text-muted-foreground">
                  No queries match those filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center justify-between gap-3" aria-label="Discovery pagination">
          <button
            type="button"
            onClick={() => setPage(safePage - 1)}
            disabled={safePage <= 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border text-xs uppercase tracking-[0.16em] disabled:opacity-40 disabled:cursor-not-allowed hover:border-foreground/50 transition"
          >
            <ChevronLeft size={14} aria-hidden /> Prev
          </button>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Page {safePage} of {totalPages}
          </p>
          <button
            type="button"
            onClick={() => setPage(safePage + 1)}
            disabled={safePage >= totalPages}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border text-xs uppercase tracking-[0.16em] disabled:opacity-40 disabled:cursor-not-allowed hover:border-foreground/50 transition"
          >
            Next <ChevronRight size={14} aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}

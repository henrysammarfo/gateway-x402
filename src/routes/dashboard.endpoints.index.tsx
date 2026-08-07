import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { fetchRegistry, type GatewayEndpoint } from "@/lib/gateway-api";
import { prefetchRoute } from "@/lib/prefetch";
import { Skeleton } from "@/components/site/Skeleton";
import { Plus, ShieldCheck, MoreVertical, Pencil, Pause, Trash2, Eye, Search, X, ArrowRight, Link2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

const searchSchema = z.object({
  q: z.string().optional().default(""),
  category: z.string().optional().default("all"),
  selected: z.string().optional(),
});

const LAST_FOCUS_KEY = "gateway:endpoints:last-focus";

export const Route = createFileRoute("/dashboard/endpoints/")({
  validateSearch: (s) => searchSchema.parse(s),
  component: EndpointsList,
});

function EndpointsList() {
  const navigate = useNavigate();
  const router = useRouter();
  const { q, category, selected } = Route.useSearch();
  const tbodyRef = useRef<HTMLTableSectionElement>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [endpoints, setEndpoints] = useState<GatewayEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchRegistry({ limit: 100, aliveOnly: false })
      .then((data) => {
        if (!cancelled) setEndpoints(data.endpoints);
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

  const preloadDetail = useCallback(
    (id: string) =>
      prefetchRoute(router, { to: "/dashboard/endpoints/$id", params: { id } } as any),
    [router]
  );

  useEffect(() => {
    if (!selected) {
      setPreviewLoading(false);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    preloadDetail(selected).finally(() => {
      if (!cancelled) setPreviewLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selected, preloadDetail]);

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(endpoints.map((e) => e.category).filter((c): c is string => Boolean(c))))],
    [endpoints]
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return endpoints.filter((e) => {
      if (category !== "all" && e.category !== category) return false;
      if (needle && !e.name.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [endpoints, q, category]);

  const selectedEndpoint = useMemo(
    () => (selected ? endpoints.find((e) => e.id === selected) ?? null : null),
    [selected, endpoints]
  );

  useEffect(() => {
    filtered.slice(0, 6).forEach((e) => preloadDetail(e.id));
  }, [filtered, preloadDetail]);

  useEffect(() => {
    const tbody = tbodyRef.current;
    if (!tbody) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).dataset.endpointId;
          if (id) preloadDetail(id);
        }
      },
      { root: null, rootMargin: "200px 0px", threshold: 0.01 }
    );
    tbody.querySelectorAll<HTMLElement>("[data-endpoint-id]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filtered, preloadDetail]);

  useEffect(() => {
    const lastId = selected ?? sessionStorage.getItem(LAST_FOCUS_KEY);
    if (!lastId || !tbodyRef.current) return;
    const el = tbodyRef.current.querySelector<HTMLElement>(
      `[data-endpoint-id="${CSS.escape(lastId)}"]`
    );
    if (el) {
      requestAnimationFrame(() => {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "center", behavior: "auto" });
      });
    }
  }, [selected, filtered]);

  const rememberFocus = (id: string) => sessionStorage.setItem(LAST_FOCUS_KEY, id);

  const selectRow = (id: string) => {
    rememberFocus(id);
    preloadDetail(id);
    navigate({
      to: "/dashboard/endpoints",
      search: (p: any) => ({ ...p, selected: id }),
      replace: true,
    });
  };

  const clearSelection = () => {
    navigate({
      to: "/dashboard/endpoints",
      search: (p: any) => ({ ...p, selected: undefined }),
      replace: true,
    });
  };

  const onSearchChange = (value: string) => {
    navigate({ to: "/dashboard/endpoints", search: (p: any) => ({ ...p, q: value }), replace: true });
  };
  const onCategoryChange = (value: string) => {
    navigate({ to: "/dashboard/endpoints", search: (p: any) => ({ ...p, category: value }), replace: true });
  };

  return (
    <div className="p-8 md:p-12 max-w-7xl mx-auto space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-script text-signal text-lg">your endpoints</p>
          <h1 className="font-display text-4xl mt-1">Endpoints</h1>
        </div>
        <Link
          to="/dashboard/endpoints/new"
          className="inline-flex items-center gap-2 bg-foreground text-background px-5 py-2.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition button-glow"
        >
          <Plus size={14} /> Register endpoint
        </Link>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading && !error && <p className="text-sm text-muted-foreground">Loading endpoints…</p>}

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <label className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search endpoints…"
            aria-label="Search endpoints"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-border bg-card text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by category">
          {categories.map((c) => {
            const active = c === category;
            return (
              <button
                key={c}
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(c)}
                className={`px-3 py-1.5 rounded-full text-xs uppercase tracking-[0.16em] transition border ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground/50 text-muted-foreground"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`grid gap-6 transition-all ${selectedEndpoint ? "lg:grid-cols-[minmax(0,1fr)_360px]" : "grid-cols-1"}`}
      >
        <div
          className="rounded-2xl border border-border overflow-hidden bg-card"
          data-scroll-persist="endpoints-table"
        >
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground uppercase tracking-[0.18em]">
              <tr className="border-b border-border">
                <th className="text-left px-6 py-5">Name</th>
                <th className="text-left px-4 py-5">Category</th>
                <th className="text-left px-4 py-5">Price</th>
                <th className="text-left px-4 py-5">Uptime</th>
                <th className="text-left px-4 py-5">Requests</th>
                <th className="text-left px-4 py-5">Earnings</th>
                <th className="px-4 py-5"></th>
              </tr>
            </thead>
            <tbody ref={tbodyRef}>
              {filtered.map((e) => {
                const isSelected = e.id === selected;
                const requests = e.total_requests_routed ?? e.settled_count ?? 0;
                const earnings = e.gateway_earnings_usdc ?? 0;
                return (
                  <tr
                    key={e.id}
                    tabIndex={-1}
                    data-endpoint-id={e.id}
                    aria-selected={isSelected}
                    className={`border-b border-border last:border-b-0 transition focus-visible:outline-none cursor-pointer ${
                      isSelected
                        ? "bg-foreground/[0.06]"
                        : "hover:bg-foreground/[0.03] focus-visible:bg-foreground/[0.05]"
                    }`}
                    onMouseEnter={() => preloadDetail(e.id)}
                    onFocus={() => {
                      preloadDetail(e.id);
                      rememberFocus(e.id);
                    }}
                    onClick={() => selectRow(e.id)}
                  >
                    <td className="px-6 py-5">
                      <span className="flex items-center gap-2.5">
                        <span className={`w-2 h-2 rounded-full ${e.is_alive ? "bg-signal" : "bg-destructive"}`} />
                        <span className="truncate">{e.name}</span>
                        {e.is_verified && <ShieldCheck size={12} className="text-signal" />}
                      </span>
                    </td>
                    <td className="px-4 py-5 text-muted-foreground">{e.category}</td>
                    <td className="px-4 py-5">${e.price_usdc}</td>
                    <td className="px-4 py-5">{e.uptime_pct}%</td>
                    <td className="px-4 py-5">{requests.toLocaleString()}</td>
                    <td className="px-4 py-5 text-signal">${earnings.toFixed(3)}</td>
                    <td className="px-4 py-5" onClick={(ev) => ev.stopPropagation()}>
                      <DropdownMenu onOpenChange={(open) => { if (open) preloadDetail(e.id); }}>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="p-1.5 hover:bg-accent rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label={`More actions for ${e.name}`}
                            onMouseEnter={() => preloadDetail(e.id)}
                            onFocus={() => {
                              preloadDetail(e.id);
                              rememberFocus(e.id);
                            }}
                          >
                            <MoreVertical size={14} aria-hidden />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem
                            onClick={() => {
                              rememberFocus(e.id);
                              navigate({ to: "/dashboard/endpoints/$id", params: { id: e.id } });
                            }}
                          >
                            <Eye className="h-4 w-4 mr-2" /> View details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              rememberFocus(e.id);
                              toast.success(`Editing ${e.name}`);
                              navigate({ to: "/dashboard/endpoints/$id", params: { id: e.id } });
                            }}
                          >
                            <Pencil className="h-4 w-4 mr-2" /> Edit endpoint
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toast(`${e.name} paused`)}>
                            <Pause className="h-4 w-4 mr-2" /> Pause routing
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => toast.error(`${e.name} deleted`)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-muted-foreground">
                    No endpoints match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selectedEndpoint && (
          <aside
            aria-label="Endpoint preview"
            className="rounded-2xl border border-border bg-card p-6 h-fit lg:sticky lg:top-6 space-y-5 animate-in fade-in slide-in-from-right-2 duration-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-script text-signal text-sm">preview</p>
                <h2 className="font-display text-2xl mt-0.5 truncate">{selectedEndpoint.name}</h2>
                <p className="text-xs text-muted-foreground uppercase tracking-[0.16em] mt-1">
                  {selectedEndpoint.category}
                </p>
              </div>
              <button
                onClick={clearSelection}
                aria-label="Close preview"
                className="p-1.5 rounded-full hover:bg-accent transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={14} aria-hidden />
              </button>
            </div>

            {previewLoading ? (
              <div className="space-y-4" aria-busy="true" aria-live="polite">
                <div className="grid grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <span className="sr-only">Loading endpoint preview…</span>
              </div>
            ) : (
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground uppercase tracking-[0.14em]">Status</dt>
                  <dd className="mt-1 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${selectedEndpoint.is_alive ? "bg-signal" : "bg-destructive"}`} />
                    {selectedEndpoint.is_alive ? "Live" : "Down"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground uppercase tracking-[0.14em]">Price</dt>
                  <dd className="mt-1">${selectedEndpoint.price_usdc}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground uppercase tracking-[0.14em]">Uptime</dt>
                  <dd className="mt-1">{selectedEndpoint.uptime_pct}%</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground uppercase tracking-[0.14em]">Requests</dt>
                  <dd className="mt-1">{(selectedEndpoint.total_requests_routed ?? selectedEndpoint.settled_count ?? 0).toLocaleString()}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground uppercase tracking-[0.14em]">Earnings</dt>
                  <dd className="mt-1 text-signal">${(selectedEndpoint.gateway_earnings_usdc ?? 0).toFixed(3)}</dd>
                </div>
              </dl>
            )}

            <div className="flex flex-col gap-2">
              <Link
                to="/dashboard/endpoints/$id"
                params={{ id: selectedEndpoint.id }}
                onMouseEnter={() => preloadDetail(selectedEndpoint.id)}
                onFocus={() => preloadDetail(selectedEndpoint.id)}
                className="inline-flex items-center gap-2 w-full justify-center bg-foreground text-background px-4 py-2.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition"
              >
                Open full details <ArrowRight size={14} aria-hidden />
              </Link>
              <button
                onClick={async () => {
                  const origin =
                    typeof window !== "undefined" && window.location?.origin
                      ? window.location.origin
                      : "";
                  const url = `${origin}/dashboard/endpoints?selected=${encodeURIComponent(selectedEndpoint.id)}`;
                  try {
                    await navigator.clipboard.writeText(url);
                    toast.success("Link copied", { description: url });
                  } catch {
                    toast.error("Clipboard blocked", { description: url });
                  }
                }}
                className="inline-flex items-center gap-2 w-full justify-center border border-border px-4 py-2.5 rounded-full text-sm hover:bg-accent transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Link2 size={14} aria-hidden /> Copy link
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

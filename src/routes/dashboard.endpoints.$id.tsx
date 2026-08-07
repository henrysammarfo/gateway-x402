import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { fetchRegistryEndpoint } from "@/lib/gateway-api";
import { ArrowLeft, Pause, Trash2, Pencil, ShieldCheck } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageSkeleton } from "@/components/site/Skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/endpoints/$id")({
  head: ({ loaderData }: { loaderData?: { endpoint: { name: string; description: string | null } } }) => ({
    meta: [
      { title: loaderData ? `${loaderData.endpoint.name} · GATEWAY` : "Endpoint · GATEWAY" },
      { name: "description", content: loaderData?.endpoint.description ?? "Endpoint details." },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ params }) => {
    const e = await fetchRegistryEndpoint(params.id);
    if (!e) throw notFound();
    return { endpoint: e };
  },
  component: EndpointDetail,
  pendingComponent: () => <PageSkeleton label="Loading endpoint" />,
  pendingMs: 0,
  errorComponent: ({ error, reset }) => (
    <div className="p-8 md:p-12 max-w-3xl mx-auto" role="alert">
      <p className="font-script text-signal">something broke</p>
      <h1 className="font-display text-3xl mt-1">Couldn't load this endpoint.</h1>
      <p className="text-sm text-muted-foreground mt-3">{error.message}</p>
      <div className="mt-6 flex gap-3">
        <button onClick={reset} className="px-4 py-2 rounded-full border border-border text-sm hover:bg-accent">Retry</button>
        <Link to="/dashboard/endpoints" search={{ q: "", category: "all" }} className="px-4 py-2 rounded-full border border-border text-sm hover:bg-accent">Back to endpoints</Link>
      </div>
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-8 md:p-12 max-w-3xl mx-auto">
      <p className="font-script text-signal">not found</p>
      <h1 className="font-display text-4xl mt-1">This endpoint isn't registered.</h1>
      <Link to="/dashboard/endpoints" search={{ q: "", category: "all" }} className="mt-6 inline-flex px-4 py-2 rounded-full border border-border text-sm hover:bg-accent">Back to endpoints</Link>
    </div>
  ),
});


function EndpointDetail() {
  const { endpoint: e } = Route.useLoaderData();
  const settled = e.settled_count ?? e.total_requests_routed ?? 0;
  const series = Array.from({ length: 14 }, (_, i) => ({ d: `D${i + 1}`, v: settled }));
  const requests = e.total_requests_routed ?? e.settled_count ?? 0;
  const earnings = e.gateway_earnings_usdc ?? 0;

  return (
    <div className="p-8 md:p-12 max-w-7xl mx-auto space-y-10">
      <Link
        to="/dashboard/endpoints"
        search={{ selected: e.id, q: "", category: "all" }}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={14} aria-hidden /> Endpoints
      </Link>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-widest">
            <span>{e.category}</span>
            {e.is_verified && <span className="inline-flex items-center gap-1 text-signal"><ShieldCheck size={12} /> verified</span>}
          </div>
          <h1 className="font-display text-4xl md:text-5xl mt-1">{e.name}</h1>
          <div className="text-sm text-muted-foreground mt-2 font-mono">{e.url}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => toast.success(`Editing ${e.name}`)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border text-sm hover:bg-accent transition"><Pencil size={14} /> Edit</button>
          <button onClick={() => toast(`${e.name} paused`)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border text-sm hover:bg-accent transition"><Pause size={14} /> Pause</button>
          <button onClick={() => toast.error(`${e.name} deleted`)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-destructive/40 text-destructive text-sm hover:bg-destructive/10 transition"><Trash2 size={14} /> Delete</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { l: "Uptime", v: `${e.uptime_pct}%` },
          { l: "Latency", v: `${e.avg_response_ms} ms` },
          { l: "Requests", v: requests.toLocaleString() },
          { l: "Earnings", v: `$${earnings.toFixed(3)}` },
        ].map((m) => (
          <div key={m.l} className="rounded-2xl border border-border bg-card p-5">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{m.l}</div>
            <div className="font-display text-3xl mt-2">{m.v}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-2xl mb-4">Calls · 14 days</h2>
        <div className="h-56">
          <ResponsiveContainer>
            <AreaChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ep" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-signal)" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="var(--color-signal)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
              <XAxis dataKey="d" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={36} />
              <Tooltip
                cursor={{ stroke: "var(--color-signal)", strokeOpacity: 0.4, strokeDasharray: "3 3" }}
                contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
              />
              <Area type="monotone" dataKey="v" stroke="var(--color-signal)" strokeWidth={2} fill="url(#ep)" activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--color-background)" }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-2xl mb-4">Recent routed calls</h2>
        <p className="text-sm text-muted-foreground py-6 text-center">
          No per-call routing history is available for this endpoint yet.
        </p>
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchRegistry, fetchStats, fetchDiscoveries, type GatewayEndpoint, type GatewayStats, type DiscoveryRow } from "@/lib/gateway-api";
import { Coins, ArrowLeftRight, Search, Activity, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

export const Route = createFileRoute("/dashboard/")({
  component: Overview,
});

function Overview() {
  const [stats, setStats] = useState<GatewayStats | null>(null);
  const [endpoints, setEndpoints] = useState<GatewayEndpoint[]>([]);
  const [discoveries, setDiscoveries] = useState<DiscoveryRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchStats(), fetchRegistry({ limit: 100, aliveOnly: false }), fetchDiscoveries({ limit: 20 })])
      .then(([s, reg, d]) => {
        if (cancelled) return;
        setStats(s);
        setEndpoints(reg.endpoints);
        setDiscoveries(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = stats
    ? [
        {
          label: "Discovery fees",
          value: `$${stats.discovery_fees_usdc.toFixed(4)}`,
          sub: "USDC · GATEWAY settles",
          icon: Coins,
          delta: "live",
        },
        {
          label: "Catalog volume",
          value: `$${stats.volume_routed_usdc.toFixed(2)}`,
          sub: "est. settled × price",
          icon: ArrowLeftRight,
          delta: "live",
        },
        {
          label: "Discovery queries",
          value: stats.discovery_queries_24h.toLocaleString(),
          sub: "last 24h",
          icon: Search,
          delta: `${stats.discovery_queries_total} total`,
        },
        {
          label: "Uptime",
          value: `${stats.avg_uptime_pct}%`,
          sub: `${stats.endpoints_alive}/${stats.endpoints_indexed} alive`,
          icon: Activity,
          delta: `${stats.avg_latency_ms} ms`,
        },
      ]
    : [];

  const top = [...endpoints].sort((a, b) => (b.total_usdc_routed || 0) - (a.total_usdc_routed || 0)).slice(0, 5);

  return (
    <div className="p-8 md:p-12 space-y-12 max-w-7xl mx-auto">
      <div>
        <p className="font-script text-signal text-lg">live catalog</p>
        <h1 className="font-display text-4xl md:text-5xl mt-1">Overview</h1>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {!stats && !error && <p className="text-sm text-muted-foreground">Loading live stats…</p>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border p-7 bg-card">
            <div className="flex items-center justify-between">
              <k.icon size={18} strokeWidth={1.4} className="text-signal" />
              <span className="text-[11px] text-signal flex items-center gap-1">
                <TrendingUp size={12} /> {k.delta}
              </span>
            </div>
            <div className="font-display text-4xl mt-8">{k.value}</div>
            <div className="text-[11px] text-muted-foreground mt-3 uppercase tracking-[0.2em]">{k.label}</div>
            <div className="text-xs text-muted-foreground/70 mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-border p-8 bg-card">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-display text-2xl">Discovery fees · 14 days</h2>
            <p className="text-xs text-muted-foreground mt-1">USDC paid into GATEWAY /discover settles</p>
          </div>
        </div>
        <div className="h-72">
          {(stats?.traffic?.length || 0) === 0 ? (
            <p className="text-sm text-muted-foreground py-20 text-center">No discovery volume yet — paid /discover will fill this.</p>
          ) : (
            <ResponsiveContainer>
              <AreaChart data={stats!.traffic} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-signal)" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="var(--color-signal)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={40} />
                <Tooltip
                  cursor={{ stroke: "var(--color-signal)", strokeOpacity: 0.4, strokeDasharray: "3 3" }}
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "var(--color-muted-foreground)" }}
                />
                <Area type="monotone" dataKey="volume" stroke="var(--color-signal)" strokeWidth={2} fill="url(#vol)" activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--color-background)" }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border p-8 bg-card">
          <h2 className="font-display text-2xl mb-6">Recent discoveries</h2>
          <ul className="divide-y divide-border">
            {discoveries.slice(0, 6).map((t) => (
              <li key={t.id} className="flex items-center justify-between text-sm py-3.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="truncate">&ldquo;{t.query_text}&rdquo;</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{new Date(t.timestamp).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="text-signal">+${Number(t.fee_paid_usdc).toFixed(4)}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{t.results_returned} hits</div>
                </div>
              </li>
            ))}
            {discoveries.length === 0 && <li className="text-sm text-muted-foreground py-6">No discovery log yet.</li>}
          </ul>
        </div>
        <div className="rounded-2xl border border-border p-8 bg-card">
          <h2 className="font-display text-2xl mb-6">Top endpoints</h2>
          <ul className="divide-y divide-border">
            {top.map((e, i) => (
              <li key={e.id} className="flex items-center gap-4 text-sm py-3.5 first:pt-0 last:pb-0">
                <span className="w-6 text-muted-foreground">{i + 1}</span>
                <div className="flex-1 truncate">{e.name}</div>
                <div className="text-right">
                  <div>${(e.total_usdc_routed || 0).toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{e.uptime_pct}% up</div>
                </div>
              </li>
            ))}
            {top.length === 0 && <li className="text-sm text-muted-foreground py-6">Catalog empty.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

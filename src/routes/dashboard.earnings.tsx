import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchStats, fetchDiscoveries, type DiscoveryRow, type GatewayStats } from "@/lib/gateway-api";
import { ArrowDownToLine } from "lucide-react";

export const Route = createFileRoute("/dashboard/earnings")({
  component: Earnings,
});

function Earnings() {
  const [stats, setStats] = useState<GatewayStats | null>(null);
  const [discoveries, setDiscoveries] = useState<DiscoveryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([fetchStats(), fetchDiscoveries({ limit: 50 })])
      .then(([s, rows]) => {
        if (!cancelled) {
          setStats(s);
          setDiscoveries(rows);
        }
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

  const balance = stats?.discovery_fees_usdc ?? 0;

  return (
    <div className="p-8 md:p-12 max-w-6xl mx-auto space-y-10">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="font-script text-signal text-lg">the treasury</p>
          <h1 className="font-display text-4xl mt-1">Earnings</h1>
        </div>
        <button className="inline-flex items-center gap-2 bg-foreground text-background px-5 py-2.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition button-glow">
          <ArrowDownToLine size={14} /> Withdraw
        </button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="rounded-3xl border border-border p-14 text-center bg-card">
        <div className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">Available balance</div>
        <div className="font-display text-7xl mt-4 text-glow">
          {loading && !stats ? "…" : `$${balance.toFixed(2)}`}
        </div>
        <div className="text-sm text-muted-foreground mt-3">USDC · settled on Algorand</div>
      </div>

      <div className="rounded-2xl border border-border p-8 bg-card">
        <h2 className="font-display text-2xl mb-6">Payout history</h2>
        {loading && !error && (
          <p className="text-sm text-muted-foreground">Loading payout history…</p>
        )}
        {!loading && discoveries.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">No discovery fees recorded yet.</p>
        )}
        <ul className="divide-y divide-border text-sm">
          {discoveries.slice(0, 10).map((d) => (
            <li key={d.id} className="py-4 flex items-center justify-between first:pt-0 last:pb-0">
              <div>
                <div>&ldquo;{d.query_text}&rdquo;</div>
                <div className="text-xs text-muted-foreground mt-0.5">{new Date(d.timestamp).toLocaleString()}</div>
              </div>
              <div className="text-signal">+${d.fee_paid_usdc.toFixed(4)}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchDiscoveries, type DiscoveryRow } from "@/lib/gateway-api";
import { Download } from "lucide-react";

export const Route = createFileRoute("/dashboard/traffic")({
  component: Traffic,
});

function Traffic() {
  const [rows, setRows] = useState<DiscoveryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchDiscoveries({ limit: 200 })
      .then((discoveries) => {
        if (!cancelled) setRows(discoveries);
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

  return (
    <div className="p-8 md:p-12 max-w-7xl mx-auto space-y-10">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="font-script text-signal text-lg">every route</p>
          <h1 className="font-display text-4xl mt-1">Traffic</h1>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border text-sm hover:bg-accent transition">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading && !error && <p className="text-sm text-muted-foreground">Loading traffic…</p>}

      <div className="rounded-2xl border border-border overflow-hidden bg-card">
        <table className="w-full text-sm">
          <thead className="text-[11px] text-muted-foreground uppercase tracking-[0.2em]">
            <tr className="border-b border-border">
              <th className="text-left px-6 py-5">Endpoint</th>
              <th className="text-left px-4 py-5">In tx</th>
              <th className="text-left px-4 py-5">Out tx</th>
              <th className="text-left px-4 py-5">Paid</th>
              <th className="text-left px-4 py-5">Fee</th>
              <th className="text-left px-4 py-5">Latency</th>
              <th className="text-left px-4 py-5">Status</th>
              <th className="text-left px-4 py-5">When</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-b border-border last:border-b-0 hover:bg-foreground/[0.03] transition">
                <td className="px-6 py-4 truncate max-w-[200px]">{t.query_text}</td>
                <td className="px-4 py-4 font-mono text-xs text-muted-foreground">N/A</td>
                <td className="px-4 py-4 font-mono text-xs text-muted-foreground">N/A</td>
                <td className="px-4 py-4">${t.fee_paid_usdc.toFixed(3)}</td>
                <td className="px-4 py-4 text-signal">${t.fee_paid_usdc.toFixed(4)}</td>
                <td className="px-4 py-4">{t.results_returned} results</td>
                <td className="px-4 py-4">
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-signal/10 text-signal">
                    ok
                  </span>
                </td>
                <td className="px-4 py-4 text-xs text-muted-foreground">{new Date(t.timestamp).toLocaleString()}</td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-sm text-muted-foreground">
                  No traffic recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site/PageShell";
import { fetchRegistryEndpoint, type GatewayEndpoint } from "@/lib/gateway-api";
import { ShieldCheck, Activity, ArrowLeft, ExternalLink, Coins, Clock, Zap } from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/registry_/$endpointId")({
  head: () => ({
    meta: [
      { title: "Endpoint · GATEWAY registry" },
      { name: "description", content: "x402 endpoint indexed by GATEWAY on Algorand." },
    ],
  }),
  // Client fetch — SSR loader was hanging when /registry/:id waited behind reindex.
  component: EndpointDetail,
});

function EndpointDetail() {
  const { endpointId } = Route.useParams();
  const [endpoint, setEndpoint] = useState<GatewayEndpoint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchRegistryEndpoint(endpointId)
      .then((e) => {
        if (cancelled) return;
        if (!e) setError("not_found");
        else setEndpoint(e);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [endpointId]);

  if (loading) {
    return (
      <PageShell>
        <div className="min-h-[60vh] flex items-center justify-center text-sm text-muted-foreground">
          Loading endpoint…
        </div>
      </PageShell>
    );
  }

  if (error === "not_found" || !endpoint) {
    return (
      <PageShell>
        <div className="min-h-[60vh] flex items-center justify-center text-center px-6">
          <div>
            <p className="font-script text-signal text-xl">not indexed</p>
            <h1 className="font-display text-5xl mt-2">Endpoint not found</h1>
            {error && error !== "not_found" && (
              <p className="mt-3 text-sm text-destructive">{error}</p>
            )}
            <Link to="/registry" className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft size={14} /> Back to registry
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  const e = endpoint;
  const metrics = [
    { label: "Uptime", value: `${e.uptime_pct}%`, icon: Activity },
    { label: "Avg latency", value: `${e.avg_response_ms} ms`, icon: Clock },
    { label: "Requests routed", value: (e.total_requests_routed || 0).toLocaleString(), icon: Zap },
    { label: "USDC routed", value: `$${(e.total_usdc_routed || 0).toFixed(2)}`, icon: Coins },
  ];
  return (
    <PageShell>
      <section className="pt-32 pb-16 px-6 md:px-12">
        <div className="max-w-6xl mx-auto">
          <Link to="/registry" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft size={14} /> Back to registry
          </Link>
          <div className="flex items-start justify-between flex-wrap gap-6">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">{e.category}</span>
                {e.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs text-signal">
                    <ShieldCheck size={12} /> verified
                  </span>
                )}
                {e.challenge_participant && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gold/10 text-gold">Challenge</span>
                )}
              </div>
              <h1 className="font-display text-5xl md:text-6xl break-words">{e.name}</h1>
              <p className="mt-4 text-muted-foreground max-w-2xl leading-relaxed">{e.description}</p>
              <a href={e.url} className="mt-4 inline-flex items-center gap-2 text-signal hover:underline text-sm break-all">
                {e.url} <ExternalLink size={12} className="shrink-0" />
              </a>
            </div>
            <div className="liquid-glass rounded-2xl p-6 min-w-[260px] shrink-0">
              <div className="text-xs text-muted-foreground uppercase tracking-widest">Price per call</div>
              <div className="font-display text-5xl mt-1">${e.price_usdc}</div>
              <div className="text-xs text-muted-foreground mt-1">Scheme · {e.payment_scheme}</div>
              <a
                href={`https://gateway-x402.vercel.app/discover?q=${encodeURIComponent(e.name)}`}
                className="mt-6 block w-full text-center bg-white text-black px-6 py-3 rounded-full text-sm font-medium hover:bg-white/90 transition button-glow"
              >
                Discover via GATEWAY
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
            {metrics.map((m) => (
              <div key={m.label} className="liquid-glass rounded-2xl p-5">
                <m.icon size={16} className="text-signal mb-3" />
                <div className="font-display text-3xl">{m.value}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-widest mt-1">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="liquid-glass rounded-2xl p-6 overflow-hidden">
              <h3 className="font-display text-2xl mb-4">Metadata</h3>
              <dl className="grid grid-cols-3 gap-y-3 text-sm">
                <dt className="text-muted-foreground">Operator</dt>
                <dd className="col-span-2 font-mono text-xs break-all">{e.operator_address || "—"}</dd>
                <dt className="text-muted-foreground">Source</dt>
                <dd className="col-span-2">{e.source}</dd>
                <dt className="text-muted-foreground">Discovered</dt>
                <dd className="col-span-2">{new Date(e.discovered_at || Date.now()).toLocaleDateString()}</dd>
                <dt className="text-muted-foreground">Tags</dt>
                <dd className="col-span-2 flex flex-wrap gap-1.5">
                  {(e.tags || []).slice(0, 12).map((t: string) => (
                    <span key={t} className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full border border-border/60 max-w-full truncate">
                      {t}
                    </span>
                  ))}
                </dd>
              </dl>
            </div>
            <div className="liquid-glass rounded-2xl p-6 overflow-hidden">
              <h3 className="font-display text-2xl mb-4">Sample call</h3>
              <pre className="text-xs bg-background/60 rounded-xl p-4 overflow-x-auto text-signal/90 font-mono">
{`# Unpaid → 402 Payment Required
curl "https://gateway-x402.vercel.app/discover?q=${encodeURIComponent(e.name)}"

# Registry detail
curl "https://gateway-x402.vercel.app/registry/${e.id}"`}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

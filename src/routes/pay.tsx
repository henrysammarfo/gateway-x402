import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { useMemo, useState } from "react";
import { absUrl, pageMeta } from "@/lib/seo";
import { API_ORIGIN, UI_ORIGIN } from "@/lib/machine-links";

export const Route = createFileRoute("/pay")({
  validateSearch: (search: Record<string, unknown>) => ({
    to: typeof search.to === "string" ? search.to : "",
    amount: typeof search.amount === "string" ? search.amount : "",
  }),
  head: () => ({
    meta: pageMeta({
      title: "Pay anyone · GATEWAY",
      description:
        "Share an Algorand USDC pay link. Friends Exact-pay GATEWAY (hop fee), then GATEWAY forwards USDC to the destination.",
      path: "/pay",
    }),
    links: [{ rel: "canonical", href: absUrl("/pay") }],
  }),
  component: PayPage,
});

function PayPage() {
  const initial = Route.useSearch();
  const [to, setTo] = useState(initial.to);
  const [amount, setAmount] = useState(initial.amount || "0.05");

  const links = useMemo(() => {
    const q = new URLSearchParams();
    if (to.trim()) q.set("to", to.trim());
    if (amount.trim()) q.set("amount", amount.trim());
    const qs = q.toString();
    return {
      invoice: `${API_ORIGIN}/invoice${qs ? `?${qs}` : ""}`,
      pay: `${API_ORIGIN}/pay${qs ? `?${qs}` : ""}`,
      share: `${UI_ORIGIN}/pay${qs ? `?${qs}` : ""}`,
    };
  }, [to, amount]);

  return (
    <PageShell>
      <PageHero
        eyebrow="pay hop"
        title="Send USDC through GATEWAY."
        subtitle="Payer Exact-settles a hop fee to GATEWAY. GATEWAY then forwards amount to the destination address. Challenge volume = hop fee (~0.01 USDC)."
      />
      <section className="max-w-xl mx-auto px-6 pb-24 space-y-4">
        <form
          className="liquid-glass rounded-2xl p-6 space-y-4"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="block text-xs uppercase tracking-widest text-muted-foreground">
            Destination (Algorand)
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="ALGORAND ADDRESS"
              className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50 font-mono"
            />
          </label>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground">
            Amount to forward (USDC)
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.05"
              className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Unpaid <code className="text-signal">GET /pay</code> returns HTTP 402. Use an Exact AVM
            client (Pera + x402, or GATEWAY skill). Need USDC first?{" "}
            <Link to="/onramp" className="underline underline-offset-2">
              On-ramp notes
            </Link>
            .
          </p>
        </form>
        <div className="liquid-glass rounded-2xl p-6 space-y-2 text-sm break-all">
          <div>
            <span className="text-muted-foreground">Share this page · </span>
            <a className="text-signal underline" href={links.share}>
              {links.share}
            </a>
          </div>
          <div>
            <span className="text-muted-foreground">Free invoice JSON · </span>
            <a className="text-signal underline" href={links.invoice}>
              {links.invoice}
            </a>
          </div>
          <div>
            <span className="text-muted-foreground">Paid hop (402) · </span>
            <a className="text-signal underline" href={links.pay}>
              {links.pay}
            </a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

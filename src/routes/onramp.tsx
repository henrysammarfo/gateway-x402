import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { absUrl, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/onramp")({
  head: () => ({
    meta: pageMeta({
      title: "On-ramp · GATEWAY",
      description:
        "How to get Algorand mainnet USDC into a wallet so you can Exact-pay GATEWAY. Card/mobile-money checkout is not live yet.",
      path: "/onramp",
    }),
    links: [{ rel: "canonical", href: absUrl("/onramp") }],
  }),
  component: OnrampPage,
});

function OnrampPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="plan C — later"
        title="Get USDC, then hit GATEWAY."
        subtitle="Card and mobile-money checkout is not shipped. Today: Pera (or any Algo wallet) → mainnet USDC ASA 31566704 → Exact-pay GATEWAY."
      />
      <section className="max-w-2xl mx-auto px-6 pb-24 space-y-6 text-sm text-muted-foreground leading-relaxed">
        <ol className="list-decimal pl-5 space-y-3">
          <li>Install Pera Wallet. Create or import an Algorand account.</li>
          <li>
            Opt in to Circle USDC on <strong className="text-foreground">mainnet</strong> — ASA{" "}
            <code className="text-signal">31566704</code>. Keep a little ALGO for min-balance.
          </li>
          <li>Buy or receive USDC into that address (exchange, friend, or later a card on-ramp).</li>
          <li>
            Agents: pay{" "}
            <code className="text-signal">GET https://gateway-x402.vercel.app/discover?q=…</code>
          </li>
          <li>
            Humans: share a pay link on{" "}
            <Link to="/pay" className="text-signal underline underline-offset-2">
              /pay
            </Link>
            .
          </li>
        </ol>
        <p>
          GATEWAY never takes your mnemonic. Volume that counts is Exact AVM to GATEWAY&apos;s payTo —
          not a raw A→B send.
        </p>
      </section>
    </PageShell>
  );
}

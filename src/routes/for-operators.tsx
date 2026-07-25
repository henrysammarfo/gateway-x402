import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { ShieldCheck, TrendingUp, Coins, Radar } from "lucide-react";

export const Route = createFileRoute("/for-operators")({
  head: () => ({
    meta: [
      { title: "For endpoint operators · GATEWAY" },
      { name: "description", content: "Your x402 endpoint is already indexed. Verify your wallet, get the checkmark, and earn routed volume from every agent on Algorand." },
      { property: "og:title", content: "For endpoint operators · GATEWAY" },
      { property: "og:description", content: "Your x402 endpoint is already indexed. Verify your wallet, get the checkmark, and earn routed volume from every agent on Algorand." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/for-operators" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/for-operators" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "For operators", item: "/for-operators" }] }) },
    ],
  }),
  component: ForOperators,
});

const perks = [
  { icon: Radar, title: "Auto-indexed", body: "The moment your endpoint hits GoPlausible or Algorand mainnet, GATEWAY sees it." },
  { icon: ShieldCheck, title: "Get verified", body: "Claim your listing with a signed transaction to earn a verified checkmark." },
  { icon: TrendingUp, title: "Ranked fairly", body: "Uptime, latency, and price feed the ranker. No pay-to-rank." },
  { icon: Coins, title: "Keep 98%", body: "GATEWAY routes at 2%. Your service is paid on the same transaction." },
];

function ForOperators() {
  return (
    <PageShell>
      <PageHero
        eyebrow="for endpoint operators"
        title="You're already listed."
        subtitle="You didn't sign up. You didn't install anything. GATEWAY indexed you within 15 minutes of your first mainnet transaction."
      >
        <Link
          to="/register-endpoint"
          className="inline-flex items-center bg-white text-black px-8 py-3.5 rounded-full text-sm font-medium hover:bg-white/90 transition button-glow"
        >
          Claim your listing
        </Link>
      </PageHero>

      <section className="max-w-6xl mx-auto px-6 pb-24 grid md:grid-cols-2 gap-4">
        {perks.map((p) => (
          <div key={p.title} className="liquid-glass rounded-3xl p-8">
            <p.icon size={22} className="text-signal mb-4" />
            <h3 className="font-display text-3xl">{p.title}</h3>
            <p className="text-muted-foreground mt-3 leading-relaxed">{p.body}</p>
          </div>
        ))}
      </section>

      <section className="px-6 pb-32">
        <div className="max-w-4xl mx-auto liquid-glass rounded-3xl p-10 text-center">
          <p className="font-script text-signal text-lg">the 2% honesty fee</p>
          <h2 className="font-display text-4xl mt-2">Aligned incentives.</h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
            GATEWAY only earns when your endpoint earns. No listing fees, no subscription,
            no priority slots. Route revenue is your revenue.
          </p>
        </div>
      </section>
    </PageShell>
  );
}

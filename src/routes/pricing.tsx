import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Check } from "lucide-react";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — 0.001 USDC per query, 2% routing fee · GATEWAY" },
      { name: "description", content: "Transparent, on-chain pricing: 0.001 USDC per discovery query, 2% routing fee on paid endpoint calls. No subscriptions." },
      { property: "og:title", content: "Pricing — 0.001 USDC per query, 2% routing fee · GATEWAY" },
      { property: "og:description", content: "Transparent, on-chain pricing: 0.001 USDC per discovery query, 2% routing fee on paid endpoint calls. No subscriptions." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/pricing" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/pricing" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "Pricing", item: "/pricing" }] }) },
    ],
  }),
  component: Pricing,
});

const tiers = [
  {
    tag: "for agents",
    title: "Discovery",
    price: "0.001",
    unit: "USDC / query",
    features: ["Ranked endpoint results", "Category filters", "Health-scored ranking", "On-chain receipt", "SDKs for Python & TS"],
  },
  {
    tag: "for operators",
    title: "Routing",
    price: "2%",
    unit: "of routed transaction",
    features: ["Instant 98% payout", "Verified listing", "Auto-indexed, no signup", "Metrics dashboard", "No monthly fees"],
    highlight: true,
  },
];

const faqs = [
  { q: "Do I pay to list my endpoint?", a: "No. GATEWAY auto-indexes your endpoint from GoPlausible and the Algorand blockchain within 15 minutes. There's no listing fee, ever." },
  { q: "Can I pay for higher ranking?", a: "No. Ranking is a function of uptime, latency, price, and query relevance. Pay-to-rank breaks the trust that makes GATEWAY useful." },
  { q: "How is the 2% fee collected?", a: "The routed payment is split at settlement — 98% streams to the operator, 2% to the GATEWAY treasury. Both legs are visible on Algorand." },
  { q: "Do I need to run a GATEWAY node?", a: "No. GATEWAY is a hosted service you call over HTTPS. You keep operating your endpoint exactly as you do today." },
];

function Pricing() {
  return (
    <PageShell>
      <PageHero
        eyebrow="pricing"
        title="Two prices. Both honest."
        subtitle="No subscriptions. No tiers. No priority slots. Just an on-chain fee for each thing GATEWAY does."
      />

      <section className="max-w-5xl mx-auto px-6 pb-16 grid md:grid-cols-2 gap-4">
        {tiers.map((t) => (
          <div
            key={t.title}
            className={`liquid-glass rounded-3xl p-8 md:p-10 ${t.highlight ? "border-signal/40" : ""}`}
          >
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{t.tag}</p>
            <h3 className="font-display text-4xl mt-1">{t.title}</h3>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="font-display text-6xl text-glow">{t.price}</span>
              <span className="text-muted-foreground text-sm">{t.unit}</span>
            </div>
            <ul className="mt-8 space-y-3">
              {t.features.map((f) => (
                <li key={f} className="flex items-center gap-3 text-sm">
                  <Check size={14} className="text-signal" /> {f}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="max-w-3xl mx-auto px-6 pb-32">
        <h2 className="font-display text-4xl text-center mb-8">Questions</h2>
        <Accordion type="single" collapsible className="liquid-glass rounded-2xl px-6">
          {faqs.map((f, i) => (
            <AccordionItem key={i} value={`f${i}`}>
              <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </PageShell>
  );
}

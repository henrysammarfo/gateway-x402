import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { Search, Radar, Compass, Zap, Coins, Shield, Database, Repeat, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How GATEWAY works — Indexer, ranker, router, beacon" },
      { name: "description", content: "GATEWAY auto-indexes every x402 endpoint on Algorand, ranks by relevance, routes paid requests, and beacons itself to every agent platform." },
      { property: "og:title", content: "How GATEWAY works — Indexer, ranker, router, beacon" },
      { property: "og:description", content: "GATEWAY auto-indexes every x402 endpoint on Algorand, ranks by relevance, routes paid requests, and beacons itself to every agent platform." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/how-it-works" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/how-it-works" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "How it works", item: "/how-it-works" }] }) },
    ],
  }),
  component: HowItWorks,
});

const steps = [
  { icon: Radar, title: "Index", body: "GCP cron (~60s) pulls GoPlausible discovery resources into a cleaned alive catalog. No Discord scrape. No opt-in required for indexed peers." },
  { icon: Compass, title: "Rank", body: "The ranker matches free-text agent queries against endpoint categories, tags, price, uptime, and latency." },
  { icon: Zap, title: "Route", body: "Agents settle Exact AVM on GATEWAY first (/discover, /probe, /orchestrate). Humans use /pay hop or shareable /invoice links." },
  { icon: Coins, title: "Settle", body: "Discovery fees land on GATEWAY payTo. Peer economy volume is tracked via facilitator settle counts." },
  { icon: Shield, title: "Beacon", body: "GATEWAY beacons via Agentverse, MCP (/mcp), agents.txt, llms.txt, and Skill.md — agents find it without being DM'd." },
];

function HowItWorks() {
  return (
    <PageShell>
      <PageHero
        eyebrow="how it works"
        title="Discovery, made invisible."
        subtitle="GATEWAY is five services stacked into one endpoint. Here's what each does — and why it means every agent finds you first."
      />

      <section className="max-w-5xl mx-auto px-6 pb-24 space-y-6">
        {steps.map((s, i) => (
          <div key={s.title} className="liquid-glass rounded-3xl p-8 md:p-10 grid md:grid-cols-[auto_1fr] gap-8 items-center">
            <div className="w-16 h-16 rounded-full bg-signal/10 text-signal flex items-center justify-center">
              <s.icon size={26} strokeWidth={1.4} />
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Step 0{i + 1}</div>
              <h3 className="font-display text-3xl md:text-4xl mt-1">{s.title}</h3>
              <p className="text-muted-foreground mt-3 leading-relaxed">{s.body}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="px-6 pb-32">
        <div className="max-w-5xl mx-auto liquid-glass rounded-3xl p-10 md:p-14 text-center">
          <p className="font-script text-signal text-lg">what this means for you</p>
          <h2 className="font-display text-4xl md:text-5xl mt-2">Your endpoint is already listed.</h2>
          <p className="text-muted-foreground mt-4 max-w-xl mx-auto">
            You didn't sign up. You didn't install anything. The Roomba found the network.
          </p>
          <Link
            to="/registry"
            className="mt-8 inline-flex items-center gap-2 bg-white text-black px-8 py-3.5 rounded-full text-sm font-medium hover:bg-white/90 transition button-glow"
          >
            See your listing <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}

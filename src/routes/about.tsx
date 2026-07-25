import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { LogoMark } from "@/components/brand/Logo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About · GATEWAY" },
      { name: "description", content: "GATEWAY is the DNS of x402 on Algorand — built by Henry Sam Marfo for the 2026 Algorand Global x402 Challenge." },
      { property: "og:title", content: "About · GATEWAY" },
      { property: "og:description", content: "GATEWAY is the DNS of x402 on Algorand — built by Henry Sam Marfo for the 2026 Algorand Global x402 Challenge." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/about" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "About", item: "/about" }] }) },
    ],
  }),
  component: About,
});

function About() {
  return (
    <PageShell>
      <PageHero
        eyebrow="about"
        title="Built to be found."
        subtitle="A single-founder project for the Algorand Global x402 Challenge, engineered as the default discovery layer for a whole payment protocol."
      />
      <section className="max-w-4xl mx-auto px-6 pb-24 space-y-10">
        <div className="liquid-glass rounded-3xl p-10">
          <p className="font-script text-signal text-lg">the founder</p>
          <h2 className="font-display text-4xl mt-2">Henry Sam Marfo</h2>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            Henry is a systems engineer working at the intersection of blockchain infrastructure
            and agent commerce. GATEWAY is his answer to a simple question: what would it take for
            every AI agent on Earth to find every paid Algorand service, without a single line of
            integration code on the operator side?
          </p>
        </div>

        <div className="liquid-glass rounded-3xl p-10">
          <p className="font-script text-signal text-lg">the mission</p>
          <h2 className="font-display text-4xl mt-2">Discovery that disappears.</h2>
          <p className="text-muted-foreground mt-4 leading-relaxed">
            Every generation of infrastructure earns the right to be forgotten. DNS, TLS, TCP —
            we don't think about them, we just use them. GATEWAY is designed to earn that same
            invisibility for x402 on Algorand.
          </p>
        </div>

        <div className="text-center py-10">
          <LogoMark size={64} className="text-signal mx-auto" />
          <p className="mt-4 text-muted-foreground text-sm">
            Made with intention · Accra & everywhere · 2026
          </p>
        </div>
      </section>
    </PageShell>
  );
}

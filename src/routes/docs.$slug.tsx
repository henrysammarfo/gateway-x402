import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PageShell } from "@/components/site/PageShell";
import { ArrowLeft } from "lucide-react";

const docs: Record<string, { title: string; body: string[] }> = {
  quickstart: {
    title: "Quickstart",
    body: [
      "GATEWAY exposes two paid endpoints — /discover (0.001 USDC) and /route (service price + 2%).",
      "1. POST to /discover with a free-text query.",
      "2. Receive a ranked list of x402 endpoints.",
      "3. POST to /route with the endpoint_id and your payload.",
      "4. GATEWAY forwards the paid request, splits the payment, and returns the response.",
    ],
  },
  api: {
    title: "API reference",
    body: [
      "GET /registry — free — list all indexed endpoints.",
      "GET /registry/{id} — free — endpoint detail.",
      "POST /discover — 0.001 USDC — search endpoints by natural-language query.",
      "POST /route — service price + 2% — route a paid call through GATEWAY.",
      "POST /register — free — manually submit an endpoint for verification.",
    ],
  },
  x402: {
    title: "x402 primer",
    body: [
      "x402 is a payment-required HTTP scheme that lets endpoints charge per request.",
      "On Algorand, GoPlausible operates the facilitator that verifies each USDC payment.",
      "GATEWAY sits on top: it discovers every x402 endpoint on Algorand and lets agents call any of them through a single URL.",
    ],
  },
  faq: {
    title: "FAQ",
    body: [
      "Q: Do I need to sign up to appear in the registry? A: No.",
      "Q: How is the 2% fee split? A: 98% to operator, 2% to GATEWAY, in the same on-chain settlement.",
      "Q: How do I get verified? A: Sign a claim transaction with your operator wallet from the Register endpoint page.",
      "Q: Can I opt out? A: Yes. Contact us and we'll remove your listing.",
    ],
  },
};

export const Route = createFileRoute("/docs/$slug")({
  head: ({ params }) => {
    const d = docs[params.slug];
    const title = d?.title ?? "Docs";
    const desc = d?.body[0] ?? "GATEWAY documentation.";
    const scripts: Array<{ type: string; children: string }> = [];
    if (params.slug === "faq" && d) {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: d.body
            .map((line) => {
              const m = line.match(/^Q:\s*(.+?)\s*A:\s*(.+)$/);
              if (!m) return null;
              return {
                "@type": "Question",
                name: m[1],
                acceptedAnswer: { "@type": "Answer", text: m[2] },
              };
            })
            .filter(Boolean),
        }),
      });
    } else if (d) {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "TechArticle",
          headline: title,
          description: desc,
          mainEntityOfPage: `/docs/${params.slug}`,
        }),
      });
    }
    return {
      meta: [
        { title: `${title} · GATEWAY` },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { property: "og:url", content: `/docs/${params.slug}` },
      ],
      links: [{ rel: "canonical", href: `/docs/${params.slug}` }],
      scripts,
    };
  },
  loader: ({ params }) => {
    const d = docs[params.slug];
    if (!d) throw notFound();
    return { doc: d };
  },
  component: Doc,
});


function Doc() {
  const data = Route.useLoaderData() as { doc: { title: string; body: string[] } };
  const { doc } = data;
  return (
    <PageShell>
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-3xl mx-auto">
          <Link to="/docs" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
            <ArrowLeft size={14} /> All docs
          </Link>
          <h1 className="font-display text-5xl md:text-6xl mb-8">{doc.title}</h1>
          <div className="space-y-4 text-muted-foreground leading-relaxed">
            {doc.body.map((p: string, i: number) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}

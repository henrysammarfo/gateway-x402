import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { useState } from "react";
import { Mail, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact · GATEWAY" },
      { name: "description", content: "Reach the GATEWAY team — for endpoint verification, partnerships, press, or general questions." },
      { property: "og:title", content: "Contact · GATEWAY" },
      { property: "og:description", content: "Reach the GATEWAY team — for endpoint verification, partnerships, press, or general questions." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/contact" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "Contact", item: "/contact" }] }) },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <PageShell>
      <PageHero eyebrow="contact" title="Say hello." subtitle="For endpoint verification, partnerships, press, or a note." />
      <section className="max-w-5xl mx-auto px-6 pb-24 grid md:grid-cols-[1fr_1.2fr] gap-6">
        <div className="space-y-4">
          <div className="liquid-glass rounded-2xl p-6">
            <Mail size={18} className="text-signal mb-3" />
            <div className="font-display text-2xl">Email</div>
            <p className="text-muted-foreground text-sm mt-1">
              Use the form — we do not publish a personal inbox on this page.
            </p>
          </div>
          <div className="liquid-glass rounded-2xl p-6">
            <MessageCircle size={18} className="text-signal mb-3" />
            <div className="font-display text-2xl">Discord</div>
            <p className="text-muted-foreground text-sm mt-1">
              Algorand Discord — help-first in agentic / x402 channels.{" "}
              <a
                href="https://discord.gg/algorand"
                target="_blank"
                rel="noreferrer"
                className="text-signal hover:underline"
              >
                discord.gg/algorand
              </a>
            </p>
          </div>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); setSent(true); }}
          className="liquid-glass rounded-2xl p-6 space-y-4"
        >
          {sent ? (
            <div className="text-center py-14">
              <p className="font-script text-signal text-lg">received</p>
              <h3 className="font-display text-3xl mt-2">We'll be in touch.</h3>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Name" className="bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50" />
                <input required type="email" placeholder="Email" className="bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50" />
              </div>
              <select className="w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50">
                <option>Purpose — general</option>
                <option>Endpoint verification</option>
                <option>Partnership</option>
                <option>Press</option>
              </select>
              <textarea required rows={6} placeholder="Message" className="w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50 resize-none" />
              <button className="w-full bg-white text-black px-6 py-3 rounded-full text-sm font-medium hover:bg-white/90 transition button-glow">
                Send message
              </button>
            </>
          )}
        </form>
      </section>
    </PageShell>
  );
}

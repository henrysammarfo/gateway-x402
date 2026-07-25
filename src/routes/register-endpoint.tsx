import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { useState } from "react";
import { Check } from "lucide-react";

export const Route = createFileRoute("/register-endpoint")({
  head: () => ({
    meta: [
      { title: "Register your endpoint · GATEWAY" },
      { name: "description", content: "Manually register or claim an x402 endpoint on GATEWAY to earn a verified checkmark." },
      { property: "og:title", content: "Register your endpoint · GATEWAY" },
      { property: "og:description", content: "Manually register or claim an x402 endpoint on GATEWAY to earn a verified checkmark." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/register-endpoint" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/register-endpoint" }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "/" }, { "@type": "ListItem", position: 2, name: "Register endpoint", item: "/register-endpoint" }] }) },
    ],
  }),
  component: RegisterEndpoint,
});

function RegisterEndpoint() {
  const [step, setStep] = useState(0);
  const steps = ["Endpoint", "Pricing", "Operator", "Confirm"];
  return (
    <PageShell>
      <PageHero eyebrow="register endpoint" title="Claim your listing." subtitle="You're likely already indexed. Fill this out to verify your operator wallet and get the checkmark." />
      <section className="max-w-3xl mx-auto px-6 pb-24">
        <div className="liquid-glass rounded-3xl p-8">
          <div className="flex items-center justify-between mb-8">
            {steps.map((s, i) => (
              <div key={s} className="flex-1 flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${i <= step ? "bg-signal text-background" : "bg-white/5 text-muted-foreground"}`}>
                  {i < step ? <Check size={12} /> : i + 1}
                </div>
                <span className={`text-xs uppercase tracking-widest ${i <= step ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
                {i < steps.length - 1 && <div className="flex-1 h-px bg-border/60" />}
              </div>
            ))}
          </div>

          {step === 0 && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Endpoint URL</span>
                <input placeholder="https://your-service.com/x402/…" className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50" />
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Name</span>
                <input className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50" />
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Description</span>
                <textarea rows={4} className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50 resize-none" />
              </label>
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Category</span>
                <select className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50">
                  {["yield", "data", "compute", "translation", "risk", "identity", "other"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Price (USDC)</span>
                <input type="number" step="0.001" defaultValue="0.01" className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50" />
              </label>
              <div>
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Payment scheme</span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {["exact", "upto", "stream"].map((s) => (
                    <label key={s} className="liquid-glass rounded-lg p-3 text-center cursor-pointer">
                      <input type="radio" name="scheme" defaultChecked={s === "exact"} className="sr-only peer" />
                      <span className="text-sm peer-checked:text-signal">{s}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Tags</span>
                <input placeholder="defi, algorand, streaming" className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50" />
              </label>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Operator address</span>
                <input placeholder="ALGO wallet address" className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50 font-mono" />
              </label>
              <p className="text-xs text-muted-foreground">
                You'll be asked to sign a $0.00 verification transaction from this wallet to prove ownership.
              </p>
            </div>
          )}
          {step === 3 && (
            <div className="text-center py-8">
              <p className="font-script text-signal text-lg">ready</p>
              <h3 className="font-display text-3xl mt-2">Submit for verification</h3>
              <p className="text-muted-foreground mt-3">
                GATEWAY will review within 24 hours. Your endpoint stays live in the meantime.
              </p>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between">
            <button
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className="px-6 py-2.5 rounded-full border border-border text-sm disabled:opacity-30"
            >
              Back
            </button>
            <button
              onClick={() => setStep(Math.min(3, step + 1))}
              className="bg-white text-black px-8 py-2.5 rounded-full text-sm font-medium hover:bg-white/90 transition button-glow"
            >
              {step === 3 ? "Submit" : "Continue"}
            </button>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

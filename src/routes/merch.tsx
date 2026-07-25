import { createFileRoute } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { pageMeta, absUrl } from "@/lib/seo";

export const Route = createFileRoute("/merch")({
  head: () => ({
    meta: pageMeta({
      title: "Merch — GATEWAY Drop 01 · coming soon",
      description:
        "GATEWAY Drop 01 — archival streetwear, password-room energy, coming soon. Capsule, not catalog.",
      path: "/merch",
    }),
    links: [{ rel: "canonical", href: absUrl("/merch") }],
  }),
  component: Merch,
});

const looks = [
  {
    code: "01",
    title: "Arch Heavy",
    line: "400gsm fleece · tonal arch embroidery · boxy crop",
    note: "Civil Regime energy, GATEWAY restraint.",
  },
  {
    code: "02",
    title: "Beacon Jersey",
    line: "Mesh panel · photochromic ink · number 402",
    note: "Sun reveals the mark. Night keeps the secret.",
  },
  {
    code: "03",
    title: "Exact Cap",
    line: "Unstructured 6-panel · micro-arch · washed black",
    note: "No loud logo. Just the beam.",
  },
  {
    code: "04",
    title: "Settle Tote",
    line: "Heavy canvas · raw edge · stencil payTo fragment",
    note: "Utility for people who ship agents.",
  },
];

function Merch() {
  return (
    <PageShell>
      <section className="relative min-h-[70vh] flex flex-col justify-end overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(900px 500px at 15% 10%, rgba(94,234,212,0.14), transparent 55%), linear-gradient(160deg, #0a0908 0%, #12100e 45%, #1a1612 100%)",
          }}
        />
        <div className="relative max-w-7xl mx-auto w-full px-6 md:px-12 pb-16 pt-36">
          <p className="font-script text-signal text-xl">drop 01 · coming soon</p>
          <h1 className="font-display text-6xl md:text-8xl tracking-tight mt-3 max-w-4xl leading-[0.92]">
            Wear the well.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
            Not mall merch. A small capsule — 2026 streetwear language, fashion-week silence,
            password-room drop. When it ships, it ships once.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <span className="text-[10px] uppercase tracking-[0.28em] px-3 py-2 border border-border/70 text-muted-foreground">
              Limited run
            </span>
            <span className="text-[10px] uppercase tracking-[0.28em] px-3 py-2 border border-border/70 text-muted-foreground">
              No restock
            </span>
            <span className="text-[10px] uppercase tracking-[0.28em] px-3 py-2 border border-signal/40 text-signal">
              Notify opens soon
            </span>
          </div>
        </div>
      </section>

      <PageHero
        eyebrow="lookbook"
        title="Four silhouettes. Zero noise."
        subtitle="Inspired by how Gen Z actually drops in 2026 — capsules, storytelling, subtle marks — not clipart hoodies."
      />

      <section className="max-w-7xl mx-auto px-6 pb-8 grid md:grid-cols-2 gap-px bg-border/40 border border-border">
        {looks.map((look) => (
          <article key={look.code} className="bg-background p-8 md:p-12 min-h-[320px] flex flex-col justify-between group">
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-xs text-signal tracking-widest">{look.code}</span>
                <span className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">preview</span>
              </div>
              <h3 className="font-display text-4xl md:text-5xl mt-6 group-hover:text-signal transition-colors">
                {look.title}
              </h3>
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-md">{look.line}</p>
            </div>
            <div className="mt-10 pt-6 border-t border-border/60">
              <p className="font-script text-signal/90 text-lg">{look.note}</p>
              <div
                className="mt-8 h-40 rounded-sm"
                style={{
                  background:
                    "linear-gradient(135deg, #151311 0%, #2a2620 40%, #0e1f1c 100%), repeating-linear-gradient(90deg, transparent, transparent 11px, rgba(94,234,212,0.04) 11px, rgba(94,234,212,0.04) 12px)",
                }}
                aria-hidden
              />
            </div>
          </article>
        ))}
      </section>

      <section className="max-w-3xl mx-auto px-6 py-28 text-center">
        <p className="font-script text-signal text-xl">not for sale yet</p>
        <h2 className="font-display text-4xl md:text-6xl mt-3 leading-tight">
          The drop lands when the gravity does.
        </h2>
        <p className="text-muted-foreground mt-6 leading-relaxed">
          Leave the page. Keep shipping. When Drop 01 opens, the notify list gets the password —
          same energy as the best 2026 capsules: small, intentional, gone.
        </p>
        <button
          type="button"
          disabled
          className="mt-10 px-8 py-3 rounded-full border border-border text-xs uppercase tracking-[0.22em] text-muted-foreground cursor-not-allowed"
        >
          Notify list — sealed
        </button>
      </section>
    </PageShell>
  );
}

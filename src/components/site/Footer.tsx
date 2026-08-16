import { Link } from "@tanstack/react-router";
import { LogoWordmark } from "@/components/brand/Logo";
import { Github } from "lucide-react";
import { MACHINE_LINKS } from "@/lib/machine-links";
import { GITHUB_REPO } from "@/lib/github";

const cols = [
  {
    title: "Product",
    links: [
      { to: "/how-it-works", label: "How it works" },
      { to: "/registry", label: "Registry" },
      { to: "/discovery", label: "Discovery" },
      { to: "/leaderboard", label: "Leaderboard" },
      { to: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Build",
    links: [
      { to: "/for-agents", label: "For agents" },
      { to: "/pay", label: "Pay / invoice" },
      { to: "/onramp", label: "On-ramp notes" },
      { to: "/for-operators", label: "For operators" },
      { to: "/docs", label: "Docs" },
      { to: "/register-endpoint", label: "Register endpoint" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/blog", label: "Journal" },
      { to: "/contact", label: "Contact" },
      { to: "/merch", label: "Merch" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="relative border-t border-border/60 bg-background pt-20 pb-10 px-6 md:px-12">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-10">
        <div className="col-span-2">
          <LogoWordmark showTagline />
          <p className="mt-6 text-sm text-muted-foreground max-w-xs leading-relaxed">
            The automatic discovery and routing layer for x402 on Algorand. Every agent finds you
            first.
          </p>
          <div className="mt-6 flex gap-3">
            <a
              href={GITHUB_REPO}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-full liquid-glass hover:text-signal transition"
              aria-label="GitHub"
            >
              <Github size={16} />
            </a>
          </div>
          <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Machine</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {MACHINE_LINKS.map((m) => (
              <li key={m.href + m.label}>
                <a
                  href={m.href}
                  className="text-xs text-muted-foreground hover:text-foreground transition underline-offset-2 hover:underline"
                  title={m.hint}
                  {...(m.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {m.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="font-display text-lg mb-4">{c.title}</h4>
            <ul className="space-y-2.5">
              {c.links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm text-muted-foreground hover:text-foreground transition">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="max-w-7xl mx-auto mt-16 pt-6 border-t border-border/60 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">
          © 2026 GATEWAY · Built for the Algorand Global x402 Challenge · testnet Zeus
        </p>
        <p className="text-xs text-muted-foreground">
          Made with intention by <span className="font-script text-signal">Henry Sam Marfo</span>
        </p>
      </div>
    </footer>
  );
}

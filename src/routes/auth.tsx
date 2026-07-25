import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { PageShell } from "@/components/site/PageShell";
import { LogoWordmark } from "@/components/brand/Logo";
import { Wallet, Mail } from "lucide-react";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in · GATEWAY" },
      { name: "description", content: "Sign in to GATEWAY to manage endpoints, view earnings, and issue agent API keys." },
      { property: "og:title", content: "Sign in · GATEWAY" },
      { property: "og:description", content: "Sign in to GATEWAY to manage endpoints, view earnings, and issue agent API keys." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/auth" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/auth" }],
  }),
  component: Auth,
});

function Auth() {
  const { mode: initialMode } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === "signup";

  const setModeAndUrl = (next: "signin" | "signup") => {
    setMode(next);
    navigate({ to: "/auth", search: { mode: next }, replace: true });
  };

  const handleContinue = (e: React.MouseEvent) => {
    e.preventDefault();
    setSubmitting(true);
    // Simulate a brief auth step so the loading state is visible.
    window.setTimeout(() => {
      navigate({ to: "/dashboard" });
    }, 550);
  };

  return (
    <PageShell hideFooter>
      <section className="min-h-screen flex items-center justify-center px-6 pt-24">
        <div className="w-full max-w-md liquid-glass rounded-3xl p-10">
          <div className="text-center mb-8">
            <LogoWordmark />
            <p className="font-script text-signal mt-3">
              {isSignup ? "start routing" : "welcome back"}
            </p>
            <h1 className="font-display text-3xl mt-1">
              {isSignup ? "Create your GATEWAY account" : "Sign in to GATEWAY"}
            </h1>
          </div>
          <div className="space-y-3">
            <button className="w-full flex items-center justify-center gap-3 bg-white text-black px-6 py-3 rounded-full text-sm font-medium hover:bg-white/90 transition button-glow">
              <Wallet size={16} /> {isSignup ? "Sign up with Pera" : "Connect Pera Wallet"}
            </button>
            <button className="w-full flex items-center justify-center gap-3 border border-border px-6 py-3 rounded-full text-sm font-medium hover:bg-accent transition">
              <Wallet size={16} /> {isSignup ? "Sign up with Defly" : "Connect Defly Wallet"}
            </button>
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-border/60" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="flex-1 h-px bg-border/60" />
            </div>
            {isSignup && (
              <label className="block">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Operator name</span>
                <input
                  type="text"
                  placeholder="Acme Labs"
                  className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50"
                />
              </label>
            )}
            <label className="block">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Email</span>
              <input
                type="email"
                placeholder="you@studio.xyz"
                className="mt-2 w-full bg-background/40 rounded-lg px-4 py-3 text-sm border border-border/40 outline-none focus:border-signal/50"
              />
            </label>
            <button
              type="button"
              onClick={handleContinue}
              disabled={submitting}
              aria-busy={submitting}
              className="w-full flex items-center justify-center gap-3 bg-foreground/10 hover:bg-foreground/20 border border-border px-6 py-3 rounded-full text-sm font-medium transition disabled:opacity-70 disabled:cursor-wait"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-foreground/40 border-t-foreground animate-spin" aria-hidden />
                  {isSignup ? "Creating account…" : "Signing in…"}
                </>
              ) : (
                <>
                  <Mail size={16} /> {isSignup ? "Create account" : "Continue with email"}
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-center text-muted-foreground mt-6">
            {isSignup ? "Already have an account? " : "No account? "}
            <button
              type="button"
              onClick={() => setModeAndUrl(isSignup ? "signin" : "signup")}
              className="text-foreground hover:underline"
            >
              {isSignup ? "Sign in" : "Create one"}
            </button>
          </p>
        </div>
      </section>
    </PageShell>
  );
}

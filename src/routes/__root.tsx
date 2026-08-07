import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { getQueryPersister, QUERY_CACHE_BUSTER } from "@/lib/query-persister";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  ScriptOnce,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportClientError } from "../lib/client-error-reporting";
import { RouteTransition } from "../components/site/RouteTransition";
import { RouteProgressBar } from "../components/site/RouteProgressBar";
import { ScrollPersistence } from "../components/system/ScrollPersistence";
import { Toaster } from "@/components/ui/sonner";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  OG_IMAGE,
  SITE_URL,
  absUrl,
  orgJsonLd,
  pageMeta,
} from "@/lib/seo";
import { GITHUB_REPO } from "@/lib/github";


const quickLinks: Array<{ to: string; label: string; desc: string }> = [
  { to: "/", label: "Home", desc: "The discovery layer for x402." },
  { to: "/dashboard", label: "Dashboard", desc: "Operator control room." },
  { to: "/dashboard/endpoints", label: "Endpoints", desc: "Manage your registered endpoints." },
  { to: "/registry", label: "Registry", desc: "Browse every indexed endpoint." },
  { to: "/how-it-works", label: "How it works", desc: "Discover → route → settle." },
  { to: "/docs", label: "Docs", desc: "Quickstart, API, and x402 primer." },
];

function NotFoundComponent() {
  return (
    <main className="min-h-dvh bg-background text-foreground px-6 py-24 flex items-center">
      <div className="max-w-3xl w-full mx-auto">
        <p className="font-script text-signal text-2xl">gateway</p>
        <h1 className="mt-3 font-display text-7xl md:text-9xl leading-[0.9] tracking-tight">404</h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-xl">
          This path isn't in the GATEWAY registry. Pick a signal below and we'll route you back.
        </p>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 py-2.5 text-sm font-medium hover:bg-foreground/90 transition"
          >
            Open dashboard →
          </Link>
          <Link
            to="/dashboard/endpoints"
            search={{ q: "", category: "all" }}
            className="inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent transition"
          >
            Manage endpoints
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent transition"
          >
            Back home
          </Link>
        </div>

        <ul className="mt-12 grid sm:grid-cols-2 gap-px border border-border rounded-2xl overflow-hidden bg-border/40" role="list">
          {quickLinks.map((l) => (
            <li key={l.to} className="bg-background">
              <Link
                to={l.to}
                className="block p-6 h-full hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.06] focus-visible:outline-none transition-colors"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-2xl">{l.label}</span>
                  <span aria-hidden className="text-muted-foreground">→</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{l.desc}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportClientError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <main className="min-h-dvh bg-background text-foreground px-6 py-24 flex items-center" role="alert" aria-live="assertive">
      <div className="max-w-2xl w-full mx-auto">
        <p className="font-script text-signal text-2xl">gateway</p>
        <h1 className="mt-3 font-display text-5xl md:text-6xl leading-[0.95] tracking-tight">
          The route stalled.
        </h1>
        <p className="mt-6 text-muted-foreground max-w-lg">
          Something interrupted the gateway. You can retry the current route or head somewhere solid.
        </p>

        {error?.message && (
          <pre className="mt-6 p-4 rounded-xl border border-border bg-card text-xs text-muted-foreground overflow-x-auto max-w-full">
            {error.message}
          </pre>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 py-2.5 text-sm font-medium hover:bg-foreground/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background transition"
          >
            Try again
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background transition"
          >
            Back to home
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring transition"
          >
            Open dashboard
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring transition"
          >
            Contact support
          </Link>
        </div>
      </div>
    </main>
  );
}


export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "GATEWAY · Henry Sam Marfo" },
      ...pageMeta({
        title: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        path: "/",
      }),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "canonical", href: absUrl("/") },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "alternate icon", href: "/favicon.svg" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.svg" },
      { rel: "mask-icon", href: "/favicon.svg", color: "#5eead4" },
      { rel: "alternate", type: "text/plain", href: "/llms.txt", title: "llms.txt" },
      { rel: "alternate", type: "text/plain", href: "https://gateway-x402.vercel.app/agents.txt", title: "agents.txt" },
      { rel: "alternate", type: "application/json", href: "https://gateway-x402.vercel.app/.well-known/x402.json", title: "x402.json" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "preconnect", href: "https://gateway-x402.vercel.app" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700;800;900&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(orgJsonLd()),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "GATEWAY",
          url: SITE_URL,
          description: DEFAULT_DESCRIPTION,
          potentialAction: {
            "@type": "SearchAction",
            target: `${SITE_URL}/discovery?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "GATEWAY",
          url: SITE_URL,
          logo: OG_IMAGE,
          sameAs: [GITHUB_REPO, "https://x.com/gateway_x402"],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});


function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ScriptOnce>{`(function(){try{var t=localStorage.getItem('gateway-theme');if(t!=='light'&&t!=='dark')t='dark';document.documentElement.classList.add(t);document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.classList.add('dark');}})();`}</ScriptOnce>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const unsub = router.subscribe("onLoad", () => {
      const failing = router.state.matches.find((m) => m.status === "error");
      if (!failing?.error) return;

      const err = failing.error as Error;
      const url =
        typeof window !== "undefined" ? window.location.pathname + window.location.search : failing.pathname;
      const action = router.state.location.state?.__TSR_index !== undefined ? "navigate" : "load";
      const message = err?.message ?? String(err);

      // Structured console log so failures are easy to trace.
      console.error("[gateway] navigation failure", {
        url,
        routeId: failing.routeId,
        action,
        message,
        error: err,
      });

      import("sonner").then(({ toast }) => {
        toast.error("Navigation failed", {
          description: message,
          action: {
            label: "Details",
            onClick: () => {
              console.groupCollapsed(`[gateway] navigation failure · ${url}`);
              console.log("route:", failing.routeId);
              console.log("action:", action);
              console.log("message:", message);
              console.log("error:", err);
              if (err?.stack) console.log("stack:\n" + err.stack);
              console.groupEnd();
            },
          },
        });
      });
    });
    return () => unsub();
  }, [router]);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: getQueryPersister(),
        buster: QUERY_CACHE_BUSTER,
        maxAge: 1000 * 60 * 60 * 24, // 24h
      }}
    >
      <RouteProgressBar />
      <ScrollPersistence />
      <RouteTransition>
        <Outlet />
      </RouteTransition>
      <Toaster />
    </PersistQueryClientProvider>
  );
}



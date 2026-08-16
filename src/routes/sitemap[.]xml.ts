import { createFileRoute } from "@tanstack/react-router";
import { GATEWAY_API_URL } from "@/lib/gateway-api";
import { journalPosts } from "@/content/journal";

const BASE_URL = "https://gateway-sand-two.vercel.app";

interface Entry {
  path: string;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: string;
  lastmod?: string;
}

const staticRoutes: Entry[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/how-it-works", changefreq: "monthly", priority: "0.8" },
  { path: "/registry", changefreq: "daily", priority: "0.9" },
  { path: "/discovery", changefreq: "daily", priority: "0.85" },
  { path: "/for-agents", changefreq: "daily", priority: "0.95" },
  { path: "/pay", changefreq: "weekly", priority: "0.85" },
  { path: "/onramp", changefreq: "monthly", priority: "0.5" },
  { path: "/for-operators", changefreq: "monthly", priority: "0.8" },
  { path: "/pricing", changefreq: "monthly", priority: "0.7" },
  { path: "/leaderboard", changefreq: "daily", priority: "0.85" },
  { path: "/docs", changefreq: "weekly", priority: "0.8" },
  { path: "/blog", changefreq: "weekly", priority: "0.8" },
  { path: "/about", changefreq: "monthly", priority: "0.6" },
  { path: "/contact", changefreq: "monthly", priority: "0.5" },
  { path: "/merch", changefreq: "monthly", priority: "0.6" },
  { path: "/register-endpoint", changefreq: "monthly", priority: "0.6" },
];

const docSlugs = ["quickstart", "api", "x402", "faq"];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const today = new Date().toISOString().slice(0, 10);
        let endpointEntries: Entry[] = [];
        try {
          const res = await fetch(`${GATEWAY_API_URL}/registry?limit=200&alive_only=false`, {
            headers: { Accept: "application/json" },
          });
          if (res.ok) {
            const data = (await res.json()) as { endpoints?: { id: string }[] };
            endpointEntries = (data.endpoints || []).map((e) => ({
              path: `/registry/${e.id}`,
              changefreq: "weekly" as const,
              priority: "0.5",
              lastmod: today,
            }));
          }
        } catch {
          /* omit endpoint URLs if API unavailable */
        }

        const entries: Entry[] = [
          ...staticRoutes.map((e) => ({ ...e, lastmod: e.lastmod || today })),
          ...journalPosts.map((p) => ({
            path: `/blog/${p.slug}`,
            changefreq: "monthly" as const,
            priority: "0.6",
            lastmod: today,
          })),
          ...docSlugs.map((s) => ({
            path: `/docs/${s}`,
            changefreq: "monthly" as const,
            priority: "0.7",
            lastmod: today,
          })),
          ...endpointEntries,
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=900",
          },
        });
      },
    },
  },
});

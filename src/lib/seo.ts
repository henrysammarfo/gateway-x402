/** Absolute SEO / social URLs — UI is the public face agents + Google see. */

import { normalizeApiBase } from "@/lib/network";
import { GITHUB_REPO } from "@/lib/github";

export const SITE_URL = normalizeApiBase(
  typeof import.meta !== "undefined"
    ? (import.meta as { env?: Record<string, string> }).env?.VITE_SITE_URL
    : undefined,
  "https://gateway-sand-two.vercel.app",
);

export const API_URL = normalizeApiBase(
  typeof import.meta !== "undefined"
    ? (import.meta as { env?: Record<string, string> }).env?.VITE_GATEWAY_API_URL
    : undefined,
);

export const OG_IMAGE = `${SITE_URL}/og.svg`;

export const DEFAULT_TITLE = "GATEWAY — Algorand x402 discovery (testnet Zeus)";
export const DEFAULT_DESCRIPTION =
  "The air Algorand x402 agents breathe. Ranked alive discovery, Exact AVM micropays, MCP, OpenClaw skill, orchestrator rail — conquer testnet before mainnet.";

export function absUrl(path = "/"): string {
  if (!path || path === "/") return SITE_URL + "/";
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  type?: string;
}) {
  const url = absUrl(opts.path);
  return [
    { title: opts.title },
    { name: "description", content: opts.description },
    { name: "robots", content: "index,follow,max-image-preview:large" },
    { name: "theme-color", content: "#0c0b09" },
    { property: "og:title", content: opts.title },
    { property: "og:description", content: opts.description },
    { property: "og:type", content: opts.type || "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "GATEWAY" },
    { property: "og:image", content: OG_IMAGE },
    { property: "og:locale", content: "en_US" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: opts.title },
    { name: "twitter:description", content: opts.description },
    { name: "twitter:image", content: OG_IMAGE },
    { name: "twitter:site", content: "@gateway_x402" },
  ];
}

export function orgJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "GATEWAY",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    url: SITE_URL,
    description: DEFAULT_DESCRIPTION,
    offers: {
      "@type": "Offer",
      price: "0.001",
      priceCurrency: "USD",
      description: "Discovery micropay via x402 Exact AVM USDC on Algorand",
    },
    sameAs: [
      GITHUB_REPO,
      "https://gateway-x402.vercel.app",
      API_URL + "/agents.txt",
      "https://x.com/gateway_x402",
    ],
  };
}

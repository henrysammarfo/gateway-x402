/** Shared machine surfaces — footer, leaderboard, for-agents. Keep in sync with live API. */
export const API_ORIGIN = "https://gateway-x402.vercel.app";
export const UI_ORIGIN = "https://gateway-sand-two.vercel.app";

export type MachineLink = {
  href: string;
  label: string;
  hint: string;
};

export const MACHINE_LINKS: MachineLink[] = [
  { href: `${API_ORIGIN}/rail`, label: "/rail", hint: "Default rail manifesto" },
  { href: `${API_ORIGIN}/agents.txt`, label: "agents.txt", hint: "Agent entry card" },
  { href: `${API_ORIGIN}/llms.txt`, label: "llms.txt", hint: "LLM retrieval (API)" },
  { href: "/llms.txt", label: "UI llms.txt", hint: "UI retrieval card" },
  { href: `${API_ORIGIN}/.well-known/x402.json`, label: "x402.json", hint: "Manifest" },
  { href: `${API_ORIGIN}/.well-known/ai-plugin.json`, label: "ai-plugin.json", hint: "GPT plugin card" },
  { href: `${API_ORIGIN}/openapi.json`, label: "openapi.json", hint: "OpenAPI 3" },
  { href: `${API_ORIGIN}/mcp`, label: "MCP", hint: "JSON-RPC tools" },
  { href: `${API_ORIGIN}/rank?q=yield`, label: "/rank", hint: "Free rank preview" },
  { href: `${API_ORIGIN}/gravity`, label: "/gravity", hint: "Organic vs soak" },
  { href: "/sitemap.xml", label: "sitemap", hint: "UI sitemap" },
  { href: `${API_ORIGIN}/robots.txt`, label: "robots.txt", hint: "Crawler hints" },
];

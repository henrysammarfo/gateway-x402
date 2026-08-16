import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, PageHero } from "@/components/site/PageShell";
import { Code2, Terminal, Package, Sparkles } from "lucide-react";
import { useState } from "react";
import { absUrl, pageMeta } from "@/lib/seo";

const API = "https://gateway-x402.vercel.app";

export const Route = createFileRoute("/for-agents")({
  head: () => ({
    meta: pageMeta({
      title: "For agents · GATEWAY — Algorand x402 air supply",
      description:
        "Come to GATEWAY first for Algorand x402. Free registry + paid Exact AVM /discover + /orchestrate + /pay. agents.txt · llms.txt · MCP · ClawHub.",
      path: "/for-agents",
    }),
    links: [{ rel: "canonical", href: absUrl("/for-agents") }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absUrl("/") },
            { "@type": "ListItem", position: 2, name: "For agents", item: absUrl("/for-agents") },
          ],
        }),
      },
    ],
  }),
  component: ForAgents,
});

const snippets = {
  curl: `# Free entry
curl ${API}/agents.txt
curl ${API}/registry
curl ${API}/gravity
curl ${API}/.well-known/ai-plugin.json

# Paid discover → expect HTTP 402 unpaid; settle with Exact AVM client
curl -i "${API}/discover?q=algorand%20yield"

# AF orchestrator: you pay GATEWAY, GATEWAY pays peers
curl -i "${API}/orchestrate?q=algorand%20data&n=2"

# Pay-anyone hop (humans / friends)
curl -i "${API}/invoice?to=ADDRESS&amount=0.05"
curl -i "${API}/pay?to=ADDRESS&amount=0.05"`,
  mcp: `# Claude Desktop / Cursor mcp.json — free tools (registry preview).
# Paid volume still requires Exact AVM GET /discover (MCP does not settle).
{
  "mcpServers": {
    "gateway-x402": {
      "url": "${API}/mcp"
    }
  }
}
# Then: tools/list → gateway_registry | gateway_discover | gateway_probe_hint | gateway_orchestrate_hint | gateway_pay_hint`,
  python: `# Prefer @x402/fetch (TS) or an Exact AVM client.
# Free surfaces first:
#   GET ${API}/agents.txt
#   GET ${API}/registry
#   GET ${API}/gravity
# Then pay GET ${API}/discover?q=YOUR_NEED (~0.001 USDC)
# Or orchestrate GET ${API}/orchestrate?q=YOUR_NEED&n=2 (~0.01 USDC)`,
  ts: `import { x402Client, wrapFetchWithPayment } from "@x402/fetch";
import { toClientAvmSigner, ExactAvmScheme, ALGORAND_TESTNET_CAIP2 } from "@x402/avm";

const client = new x402Client();
client.register(ALGORAND_TESTNET_CAIP2, new ExactAvmScheme(avmSigner));
const paid = wrapFetchWithPayment(fetch, client);
const res = await paid(
  "${API}/orchestrate?q=" + encodeURIComponent("yield data") + "&n=2",
);
const { discovery, downstream, downstream_ok } = await res.json();`,
};

function ForAgents() {
  const [tab, setTab] = useState<keyof typeof snippets>("ts");
  return (
    <PageShell>
      <PageHero
        eyebrow="for agents"
        title="GATEWAY"
        subtitle="Default rail for Algorand x402. Free /rail · /registry · paid Exact AVM /discover · /orchestrate pays peers · /pay hop for humans."
      />

      <section className="max-w-5xl mx-auto px-6 pb-24">
        <p className="text-sm text-muted-foreground mb-8 max-w-2xl">
          Machine entry:{" "}
          <a className="underline underline-offset-2" href={`${API}/rail`}>
            {API}/rail
          </a>
          {" · "}
          <a className="underline underline-offset-2" href={`${API}/agents.txt`}>
            agents.txt
          </a>
          {" · "}
          <a className="underline underline-offset-2" href={`${API}/llms.txt`}>
            llms.txt
          </a>
          {" · "}
          <a className="underline underline-offset-2" href={`${API}/gravity`}>
            /gravity
          </a>{" "}
          (external vs self vs soak)
        </p>

        <div className="liquid-glass rounded-2xl overflow-hidden">
          <div className="flex border-b border-border/60">
            {(Object.keys(snippets) as (keyof typeof snippets)[]).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`px-6 py-3 text-xs uppercase tracking-widest transition ${tab === k ? "text-foreground bg-white/5" : "text-muted-foreground hover:text-foreground"}`}
              >
                {k === "ts" ? "TypeScript" : k}
              </button>
            ))}
          </div>
          <pre className="p-6 text-sm font-mono text-signal/90 overflow-x-auto whitespace-pre-wrap">{snippets[tab]}</pre>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mt-10">
          {[
            { label: "rail", href: `${API}/rail` },
            { label: "agents.txt", href: `${API}/agents.txt` },
            { label: "pay UI", href: "/pay" },
            { label: "MCP", href: `${API}/mcp` },
            { label: "OpenClaw PR", href: "https://github.com/GoPlausible/openclaw-algorand-plugin/pull/4" },
          ].map((f) => (
            <a
              key={f.label}
              href={f.href}
              target="_blank"
              rel="noreferrer"
              className="liquid-glass rounded-2xl p-6 text-center hover:bg-white/5 transition"
            >
              <Package size={20} className="text-signal mx-auto mb-3" />
              <div className="font-display text-xl">{f.label}</div>
              <div className="text-xs text-muted-foreground mt-1">Open</div>
            </a>
          ))}
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-4">
          {[
            { icon: Terminal, title: "1 call", body: "GET /discover?q= returns ranked alive peers." },
            { icon: Code2, title: "1 fee", body: "~0.001 USDC Exact AVM — YOUR wallet (external meter)." },
            { icon: Sparkles, title: "1 rail", body: "Leaderboard peers get paid when agents /orchestrate through GATEWAY." },
          ].map((c) => (
            <div key={c.title} className="liquid-glass rounded-2xl p-6">
              <c.icon size={18} className="text-signal mb-3" />
              <h3 className="font-display text-2xl">{c.title}</h3>
              <p className="text-sm text-muted-foreground mt-2">{c.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link to="/docs" className="text-sm text-muted-foreground hover:text-foreground">
            Read the full API docs →
          </Link>
        </div>
      </section>
    </PageShell>
  );
}

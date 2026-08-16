import { env } from "./env.js";
import { activeNetwork } from "./networks.js";
import { x402Asset, x402Network } from "./x402.js";

const UI = "https://gateway-sand-two.vercel.app";
const LOGO = `${UI}/og.svg`;
const FAVICON = `${UI}/favicon.svg`;

/** Pretty merchant home for browsers / GoPlausible crawlers. JSON for agents. */
export function merchantLandingHtml(): string {
  const api = env.publicUrl.replace(/\/$/, "");
  const net = activeNetwork();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GATEWAY — Algorand x402 discovery router</title>
  <meta name="description" content="Canonical Algorand x402 discovery router. Agents come here first for ranked alive endpoints. Exact AVM USDC · dual-accept testnet+mainnet · tag x402-global-challenge." />
  <meta name="application-name" content="GATEWAY" />
  <meta name="author" content="Henry Sam Marfo" />
  <link rel="canonical" href="${api}/" />
  <link rel="icon" href="${FAVICON}" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="${LOGO}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="GATEWAY" />
  <meta property="og:title" content="GATEWAY — Algorand x402 discovery router" />
  <meta property="og:description" content="Ranked alive x402 endpoints on Algorand. Free /registry · paid Exact AVM /discover · /orchestrate." />
  <meta property="og:url" content="${api}/" />
  <meta property="og:image" content="${LOGO}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="GATEWAY" />
  <meta name="twitter:description" content="Algorand x402 discovery router — agents come here first." />
  <meta name="twitter:image" content="${LOGO}" />
  <style>
    :root { color-scheme: dark; --bg:#070708; --fg:#f4f1ea; --muted:#9a958c; --line:#2a2926; --signal:#5eead4; --card:#111113; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: ui-sans-serif, system-ui, Segoe UI, sans-serif; background: radial-gradient(1200px 600px at 20% -10%, #12352f 0%, transparent 55%), var(--bg); color: var(--fg); min-height: 100vh; }
    main { max-width: 720px; margin: 0 auto; padding: 48px 24px 80px; }
    .brand { display:flex; align-items:center; gap:14px; margin-bottom: 28px; }
    .brand img { width:48px; height:48px; border-radius:12px; }
    h1 { font-size: clamp(2.4rem, 6vw, 3.6rem); letter-spacing:-0.03em; margin:0; line-height:1.05; }
    .lede { color: var(--muted); font-size:1.05rem; line-height:1.55; margin: 16px 0 28px; max-width: 42rem; }
    .meta { display:grid; gap:8px; padding:16px 18px; border:1px solid var(--line); border-radius:16px; background: var(--card); font-size:0.85rem; margin-bottom: 28px; }
    .meta div { display:flex; gap:12px; flex-wrap:wrap; }
    .meta span { color: var(--muted); min-width: 88px; }
    .meta code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:0.78rem; word-break: break-all; }
    h2 { font-size:0.75rem; text-transform:uppercase; letter-spacing:0.14em; color: var(--muted); margin: 0 0 12px; }
    .links { display:grid; gap:10px; margin-bottom: 32px; }
    a.card { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:14px 16px; border:1px solid var(--line); border-radius:14px; text-decoration:none; color: var(--fg); background: rgba(17,17,19,0.85); transition: border-color .15s, background .15s; }
    a.card:hover { border-color: var(--signal); background: #15171a; }
    a.card strong { font-weight:600; }
    a.card em { font-style:normal; color: var(--muted); font-size:0.8rem; }
    .pill { color: var(--signal); font-size:0.75rem; }
    footer { color: var(--muted); font-size:0.8rem; line-height:1.5; }
    footer a { color: var(--signal); }
  </style>
</head>
<body>
  <main>
    <div class="brand">
      <img src="${LOGO}" width="48" height="48" alt="GATEWAY logo" />
      <div>
        <div class="pill">x402 · Algorand · ${net.label}</div>
        <h1>GATEWAY</h1>
      </div>
    </div>
    <p class="lede">Canonical Algorand x402 discovery router. Agents land here first for a cleaned, ranked catalog — not raw facilitator dumps. Dual-accept Exact AVM (testnet + mainnet). Challenge tag <code>x402-global-challenge</code>.</p>

    <div class="meta">
      <div><span>Merchant</span><code>${env.payTo}</code></div>
      <div><span>Network</span><code>${x402Network}</code></div>
      <div><span>USDC ASA</span><code>${x402Asset}</code></div>
      <div><span>Facilitator</span><code>${env.facilitatorUrl}</code></div>
    </div>

    <h2>Machine cards</h2>
    <div class="links">
      <a class="card" href="${api}/.well-known/x402.json"><strong>x402 manifest</strong><em>/.well-known/x402.json</em></a>
      <a class="card" href="${api}/openapi.json"><strong>OpenAPI</strong><em>/openapi.json</em></a>
      <a class="card" href="${api}/agents.txt"><strong>agents.txt</strong><em>agent entry card</em></a>
      <a class="card" href="${api}/llms.txt"><strong>llms.txt</strong><em>LLM retrieval</em></a>
      <a class="card" href="${api}/registry"><strong>Discovery catalog</strong><em>GET /registry (free)</em></a>
      <a class="card" href="${api}/discover?q=yield"><strong>Paid discover</strong><em>GET /discover · ${env.discoveryPrice} USDC</em></a>
      <a class="card" href="${api}/pay"><strong>Pay hop</strong><em>GET /pay · hop fee then forward</em></a>
      <a class="card" href="${UI}/pay"><strong>Pay / invoice UI</strong><em>shareable human link</em></a>
      <a class="card" href="${UI}/"><strong>Product UI</strong><em>gateway-sand-two</em></a>
      <a class="card" href="${UI}/docs"><strong>Documentation</strong><em>human docs</em></a>
    </div>

    <footer>
      Prefer <code>Accept: application/json</code> on this URL for the machine index.
      Gravity proof: <a href="${api}/gravity">/gravity</a> · God-mode: <a href="${api}/supreme">/supreme</a>.
    </footer>
  </main>
</body>
</html>`;
}

export function merchantLandingJson(footer: Record<string, unknown>) {
  return {
    name: "GATEWAY",
    description:
      "Universal x402 discovery and routing for Algorand — agents come here first for ranked alive endpoints.",
    entry_type: "orchestrator+composite",
    logo: LOGO,
    ui: UI,
    docs: `${UI}/docs`,
    network: env.network,
    network_id: activeNetwork().id,
    payTo: env.payTo,
    endpoints: {
      "GET /health": "free",
      "GET /registry": "free — cleaned catalog",
      "GET /rank?q=": "free — rank preview (UI / agents)",
      "GET /stats": "free — live dashboard aggregates",
      "GET /gravity": "free — organic vs soak payer proof (on-chain)",
      "GET /supreme": "free — testnet god-mode readiness checklist",
      "GET /discoveries": "free — discovery query log",
      "GET /robots.txt": "free — crawler hints",
      "GET /agents.txt": "free — agent entry card",
      "GET /llms.txt": "free — LLM retrieval",
      "GET /discover?q=": `${env.discoveryPrice} USDC`,
      "GET /discover/batch?q=a,b": `${env.batchPrice} USDC`,
      "GET /diff?since=": `${env.diffPrice} USDC`,
      "GET /probe?url=": `${env.probePrice} USDC`,
      "POST /probe": `${env.probePrice} USDC`,
      "GET /orchestrate?q=": `${env.orchestratePrice} USDC — client→GATEWAY→peer settles`,
      "GET /pay?to=": "hop fee then optional USDC forward",
      "GET /invoice?to=": "free shareable pay link",
      "POST /mcp": "free MCP JSON-RPC (tools/list, tools/call)",
      "POST /admin/reindex": "secret/cron — refresh catalog",
      "GET /admin/heartbeat": "secret/cron — guaranteed Exact settles (scout preferred)",
      "POST /register": "secret — manual endpoint register",
    },
    _gateway: footer,
  };
}

export function wantsHtml(accept: string | undefined): boolean {
  if (!accept) return false;
  const a = accept.toLowerCase();
  if (a.includes("text/html")) return true;
  if (a.includes("application/xhtml")) return true;
  // curl / browsers that send */* still get JSON — prefer HTML only when HTML is listed first-ish
  return false;
}

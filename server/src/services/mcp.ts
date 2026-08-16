import type { Context } from "hono";
import { env } from "../env.js";
import { sql } from "../db.js";
import { formatEndpoint } from "./ranker.js";
import { discoverOnce } from "./discover.js";
import { invoicePayload, payHopPriceUsdc } from "./pay-hop.js";
import type { EndpointRow } from "../db.js";

type JsonRpcReq = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "gateway_registry",
    description: "Free: list cleaned live Algorand x402 endpoints indexed by GATEWAY",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string" },
        limit: { type: "number" },
        alive_only: { type: "boolean" },
      },
    },
  },
  {
    name: "gateway_discover",
    description:
      "Paid path description for agents: call GET /discover?q= on GATEWAY (0.001 USDC x402). Returns how to pay; does not settle from MCP alone.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string", description: "What you need" },
        category: { type: "string" },
        limit: { type: "number" },
      },
      required: ["q"],
    },
  },
  {
    name: "gateway_probe_hint",
    description: "Returns the paid POST /probe URL and body shape for Exact AVM liveness checks",
    inputSchema: {
      type: "object",
      properties: { url: { type: "string" } },
      required: ["url"],
    },
  },
  {
    name: "gateway_orchestrate_hint",
    description:
      "AF orchestrator path: client pays GET /orchestrate?q= then GATEWAY Exact-AVM-pays top peers. Returns how to call; MCP does not settle.",
    inputSchema: {
      type: "object",
      properties: {
        q: { type: "string" },
        n: { type: "number", description: "Max peers to pay (1-5)" },
      },
      required: ["q"],
    },
  },
  {
    name: "gateway_pay_hint",
    description:
      "Pay-anyone hop: Exact GET/POST /pay (hop fee to GATEWAY) then GATEWAY forwards amount USDC to an Algorand address. MCP does not settle.",
    inputSchema: {
      type: "object",
      properties: {
        to: { type: "string", description: "Destination Algorand address" },
        amount: { type: "number", description: "USDC to forward after hop fee (optional)" },
      },
      required: ["to"],
    },
  },
];

async function callTool(name: string, params: Record<string, unknown>) {
  if (name === "gateway_registry") {
    const category = params.category ? String(params.category) : null;
    const limit = Math.min(Number(params.limit || 50), 200);
    const aliveOnly = params.alive_only !== false;
    const rows = category
      ? await sql<EndpointRow[]>`
          select * from endpoints
          where (${!aliveOnly} or is_alive = true) and category = ${category}
          order by settled_count desc nulls last
          limit ${limit}
        `
      : await sql<EndpointRow[]>`
          select * from endpoints
          where (${!aliveOnly} or is_alive = true)
          order by settled_count desc nulls last
          limit ${limit}
        `;
    return { endpoints: rows.map(formatEndpoint), count: rows.length };
  }

  if (name === "gateway_discover") {
    const q = String(params.q || "").trim();
    if (!q) throw new Error("q required");
    // Free preview ranking for MCP (same ranker); agents still pay HTTP /discover for on-chain volume
    const preview = await discoverOnce({
      q,
      category: params.category ? String(params.category) : null,
      limit: Number(params.limit || 5),
      feePaid: 0,
    });
    return {
      preview,
      pay_to_settle: {
        method: "GET",
        url: `${env.publicUrl}/discover?q=${encodeURIComponent(q)}`,
        price_usdc: Number(env.discoveryPrice),
        note: "Use an x402-capable client (Exact AVM) to settle — MCP preview is not challenge volume.",
      },
    };
  }

  if (name === "gateway_probe_hint") {
    const url = String(params.url || "");
    return {
      preferred: "GET",
      get: {
        method: "GET",
        url: `${env.publicUrl}/probe?url=${encodeURIComponent(url || "https://example.com")}`,
      },
      post: {
        method: "POST",
        url: `${env.publicUrl}/probe`,
        body: { url },
      },
      price_usdc: Number(env.probePrice),
      note: "Prefer GET /probe?url= for bazaar indexing; POST JSON also works.",
    };
  }

  if (name === "gateway_orchestrate_hint") {
    const q = String(params.q || "").trim() || "algorand data";
    const n = Math.min(Math.max(Number(params.n || 3), 1), 5);
    return {
      method: "GET",
      url: `${env.publicUrl}/orchestrate?q=${encodeURIComponent(q)}&n=${n}`,
      price_usdc: Number(env.orchestratePrice),
      flow: "client_pays_GATEWAY_then_GATEWAY_pays_peers",
      note: "Use Exact AVM x402 client. Mainnet ASA 31566704 (challenge). Testnet dual-accepted.",
    };
  }

  if (name === "gateway_pay_hint") {
    const to = String(params.to || "").trim();
    const amount = params.amount !== undefined ? Number(params.amount) : null;
    const inv = to ? invoicePayload(to, amount) : null;
    return {
      method: "GET",
      hop_fee_usdc: payHopPriceUsdc(),
      url: inv?.pay_url || `${env.publicUrl}/pay?to=ADDRESS&amount=0.05`,
      share_url: inv?.share_url || "https://gateway-sand-two.vercel.app/pay",
      invoice: inv,
      post: { method: "POST", url: `${env.publicUrl}/pay`, body: { to, amount } },
      note: "Challenge volume = hop fee to GATEWAY. Forward to `to` is a normal USDC axfer from treasury.",
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function handleMcp(c: Context) {
  const body = (await c.req.json().catch(() => ({}))) as JsonRpcReq;
  const id = body.id ?? null;

  if (body.method === "tools/list" || body.method === "tools/listTools") {
    return c.json({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }

  if (body.method === "tools/call" || body.method === "tools/callTool") {
    const name = String(body.params?.name || body.params?.tool || "");
    const args = (body.params?.arguments || body.params?.args || {}) as Record<string, unknown>;
    try {
      const result = await callTool(name, args);
      return c.json({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] },
      });
    } catch (e) {
      return c.json({
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: e instanceof Error ? e.message : String(e) },
      });
    }
  }

  if (body.method === "initialize") {
    return c.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "gateway-x402", version: "1.0.0" },
      },
    });
  }

  return c.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${body.method}` },
  });
}

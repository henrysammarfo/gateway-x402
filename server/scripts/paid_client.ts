/**
 * Shared Exact AVM paid fetch for GATEWAY smoke / fleet scripts.
 */
import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Buffer } from "node:buffer";
import { x402Client, wrapFetchWithPayment, x402HTTPClient } from "@x402/fetch";
import {
  toClientAvmSigner,
  ExactAvmScheme,
  ALGORAND_TESTNET_CAIP2,
  ALGORAND_MAINNET_CAIP2,
} from "@x402/avm";
import {
  ed25519SigningKeyFromWrappedSecret,
  type WrappedEd25519Seed,
} from "@algorandfoundation/algokit-utils/crypto";
import { seedFromMnemonic } from "@algorandfoundation/algokit-utils/algo25";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });

export async function getSecretKeyFromMnemonic(avmMnemonic: string): Promise<string> {
  const seed = seedFromMnemonic(avmMnemonic);
  const seedCopy = new Uint8Array(seed);
  const wrappedSeed: WrappedEd25519Seed = {
    unwrapEd25519Seed: async () => seed,
    wrapEd25519Seed: async () => {},
  };
  const wrappedSecret = await ed25519SigningKeyFromWrappedSecret(wrappedSeed);
  return Buffer.concat([
    Buffer.from(seedCopy),
    Buffer.from(wrappedSecret.ed25519Pubkey),
  ]).toString("base64");
}

export function gatewayBase(): string {
  return (
    process.env.GATEWAY_SMOKE_URL ||
    process.env.GATEWAY_PUBLIC_URL ||
    "https://gateway-x402.vercel.app"
  ).replace(/\/$/, "");
}

export async function makePaidFetch() {
  const mnemonic = process.env.BUYER_WALLET_MNEMONIC;
  if (!mnemonic) throw new Error("BUYER_WALLET_MNEMONIC missing");
  const network = (process.env.ALGORAND_NETWORK || "testnet").toLowerCase();
  const caip2 = network === "mainnet" ? ALGORAND_MAINNET_CAIP2 : ALGORAND_TESTNET_CAIP2;
  const secretKey = await getSecretKeyFromMnemonic(mnemonic);
  const avmSigner = toClientAvmSigner(secretKey);
  const client = new x402Client();
  client.register(caip2, new ExactAvmScheme(avmSigner));
  const fetchWithPayment = wrapFetchWithPayment(fetch, client);
  return {
    network,
    caip2,
    buyer: avmSigner.address,
    base: gatewayBase(),
    client,
    fetchWithPayment,
    readSettle(response: Response) {
      return new x402HTTPClient(client).getPaymentSettleResponse((name) => response.headers.get(name));
    },
  };
}

/** Facilitator sometimes returns 402 after the Exact group already confirmed ("already in ledger"). */
function settleAlreadyConfirmed(response: Response, settle: unknown): boolean {
  if (response.ok) return true;
  const fromSettle =
    settle &&
    typeof settle === "object" &&
    "errorReason" in settle &&
    typeof (settle as { errorReason?: unknown }).errorReason === "string"
      ? String((settle as { errorReason: string }).errorReason)
      : "";
  const raw =
    response.headers.get("PAYMENT-RESPONSE") ||
    response.headers.get("payment-response") ||
    "";
  let fromHeader = "";
  if (raw) {
    try {
      fromHeader = Buffer.from(raw, "base64").toString("utf8");
    } catch {
      fromHeader = raw;
    }
  }
  return /already in ledger/i.test(fromSettle) || /already in ledger/i.test(fromHeader);
}

export async function paidGet(
  fetchWithPayment: typeof fetch,
  url: string,
  readSettle: (r: Response) => unknown,
) {
  // Warm serverless — cuts cold 504s before paid path
  try {
    const base = new URL(url).origin;
    await fetch(`${base}/health`, { method: "GET" }).catch(() => null);
  } catch {
    /* ignore */
  }
  const t0 = Date.now();
  const response = await fetchWithPayment(url, { method: "GET" });
  const ms = Date.now() - t0;
  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text.slice(0, 200);
  }
  let settle: unknown = null;
  try {
    settle = readSettle(response);
  } catch {
    settle = null;
  }
  const ok = response.ok || settleAlreadyConfirmed(response, settle);
  return { ok, status: response.status, ms, settle, json };
}

export async function paidPost(
  fetchWithPayment: typeof fetch,
  url: string,
  body: unknown,
  readSettle: (r: Response) => unknown,
) {
  const t0 = Date.now();
  const response = await fetchWithPayment(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const ms = Date.now() - t0;
  const text = await response.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text.slice(0, 200);
  }
  let settle: unknown = null;
  try {
    settle = readSettle(response);
  } catch {
    settle = null;
  }
  const ok = response.ok || settleAlreadyConfirmed(response, settle);
  return { ok, status: response.status, ms, settle, json };
}

/** Serialize paid calls — same Algorand buyer wallet cannot safely race txs. */
export async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

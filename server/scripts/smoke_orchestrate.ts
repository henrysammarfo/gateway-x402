/**
 * Paid orchestrator smoke: buyer pays GET /orchestrate; API pays peers.
 * Usage: cd server && npx tsx scripts/smoke_orchestrate.ts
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

async function getSecretKeyFromMnemonic(avmMnemonic: string): Promise<string> {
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

async function main() {
  const mnemonic = process.env.BUYER_WALLET_MNEMONIC;
  if (!mnemonic) throw new Error("BUYER_WALLET_MNEMONIC missing");

  const network = (process.env.ALGORAND_NETWORK || "testnet").toLowerCase();
  const caip2 = network === "mainnet" ? ALGORAND_MAINNET_CAIP2 : ALGORAND_TESTNET_CAIP2;
  const base = (
    process.env.GATEWAY_SMOKE_URL ||
    process.env.GATEWAY_PUBLIC_URL ||
    "http://127.0.0.1:8787"
  ).replace(/\/$/, "");
  const url = `${base}/orchestrate?q=${encodeURIComponent("algorand data verification")}&n=2`;

  const secretKey = await getSecretKeyFromMnemonic(mnemonic);
  const avmSigner = toClientAvmSigner(secretKey);
  const client = new x402Client();
  client.register(caip2, new ExactAvmScheme(avmSigner));

  console.log("buyer", avmSigner.address);
  console.log("network", network, caip2);
  console.log("GET", url);

  const fetchWithPayment = wrapFetchWithPayment(fetch, client);
  const response = await fetchWithPayment(url, { method: "GET" });
  console.log("status", response.status, response.statusText);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Orchestrate failed: ${response.status} ${text.slice(0, 800)}`);
  }

  const paymentResponse = new x402HTTPClient(client).getPaymentSettleResponse((name) =>
    response.headers.get(name),
  );
  console.log("clientSettle", JSON.stringify(paymentResponse, null, 2));

  const data = await response.json();
  console.log(
    "downstream_ok",
    data.downstream_ok,
    "/",
    data.downstream?.length,
    "wallet",
    data.orchestrator_wallet,
  );
  console.log("ORCHESTRATE OK");
}

main().catch((e) => {
  console.error("FAIL", e?.response?.data?.error ?? e);
  process.exit(1);
});

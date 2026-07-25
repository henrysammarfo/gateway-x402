import { config } from "dotenv";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Local only — on Vercel, process.env is already populated
if (!process.env.VERCEL) {
  const here = fileURLToPath(new URL(".", import.meta.url));
  config({ path: resolve(here, "../../.env") });
  config({ path: resolve(here, "../.env") });
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

const network = (process.env.ALGORAND_NETWORK || "testnet").toLowerCase();
const isMainnet = network === "mainnet";

export const env = {
  network,
  isMainnet,
  port: Number(process.env.PORT || 8787),
  payTo: requireEnv("GATEWAY_WALLET_ADDRESS"),
  facilitatorUrl: process.env.FACILITATOR_URL || "https://facilitator.goplausible.xyz",
  publicUrl: process.env.GATEWAY_PUBLIC_URL || `http://localhost:${process.env.PORT || 8787}`,
  databaseUrl: requireEnv("DATABASE_URL"),
  discoveryPrice: process.env.DISCOVERY_PRICE_USDC || "0.001",
  probePrice: process.env.PROBE_PRICE_USDC || "0.002",
  batchPrice: process.env.BATCH_PRICE_USDC || "0.005",
  diffPrice: process.env.DIFF_PRICE_USDC || "0.002",
  /** Client pays GATEWAY; GATEWAY wallet then pays peer endpoints */
  orchestratePrice: process.env.ORCHESTRATE_PRICE_USDC || "0.01",
  /** GoPlausible gasless fee payer (Exact AVM) */
  feePayer:
    process.env.GOPLAUSIBLE_FEE_PAYER ||
    "ZMFK2OI7ZBD2U27ISERZC4S6LKM6WMFJPZQ4MYNJDZ2VNBNMBA67RA22AA",
  challengeTag: "x402-global-challenge",
  reindexSecret: process.env.REINDEX_SECRET || process.env.CRON_SECRET || "",
};

/**
 * Conquer organic VOLUME (not soak wash).
 * Scout Exact AVM lattice → /discover /batch /diff /probe until /gravity volume_proof.
 *
 * Usage: cd server && npm run drive:volume
 * Needs: SCOUT_WALLET_MNEMONIC + funded testnet USDC ASA 10458941
 */
import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Buffer } from "node:buffer";
import { x402Client, wrapFetchWithPayment } from "@x402/fetch";
import {
  toClientAvmSigner,
  ExactAvmScheme,
  ALGORAND_TESTNET_CAIP2,
} from "@x402/avm";
import {
  ed25519SigningKeyFromWrappedSecret,
  type WrappedEd25519Seed,
} from "@algorandfoundation/algokit-utils/crypto";
import { seedFromMnemonic } from "@algorandfoundation/algokit-utils/algo25";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });
config({ path: resolve(here, "../.env") });

const BASE = (
  process.env.GATEWAY_PUBLIC_URL ||
  process.env.GATEWAY_SMOKE_URL ||
  "https://gateway-x402.vercel.app"
).replace(/\/$/, "");

const SOAK = new Set(
  [
    process.env.BUYER_WALLET_ADDRESS || "",
    process.env.BUYER2_WALLET_ADDRESS || "",
    "YWNGQUX52GXKC4BHS6GA5VZ5JLKG6LB7PACLDXWYGLWPNZ234U5W5KVWP4",
    "CM25PV7Z4OTZOA4HSCERHS36666XPOIPJVODUN4SB4DWFPOKEO2ELT56UY",
  ].filter(Boolean),
);

const ROUNDS = Number(process.env.VOLUME_ROUNDS || "55");
const SLEEP_MS = Number(process.env.VOLUME_SLEEP_MS || "3500");

const QUERIES = [
  "organic volume yield",
  "algorand discovery router",
  "x402 alive peers",
  "risk data verification",
  "defi yield agents",
  "orchestrate peers",
  "cleaned bazaar catalog",
  "probe trust proof",
];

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

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function decodePaymentResponse(response: Response): string {
  const raw =
    response.headers.get("PAYMENT-RESPONSE") ||
    response.headers.get("payment-response") ||
    "";
  if (!raw) return "";
  try {
    return Buffer.from(raw, "base64").toString("utf8");
  } catch {
    return raw;
  }
}

function settledOk(response: Response, payRes: string): boolean {
  if (response.ok) return true;
  return /already in ledger/i.test(payRes);
}

async function makeScoutFetch() {
  const mnemonic = process.env.SCOUT_WALLET_MNEMONIC;
  if (!mnemonic) throw new Error("SCOUT_WALLET_MNEMONIC missing");
  const secretKey = await getSecretKeyFromMnemonic(mnemonic);
  const avmSigner = toClientAvmSigner(secretKey);
  if (SOAK.has(avmSigner.address)) {
    throw new Error(`Scout ${avmSigner.address} is soak — refuse`);
  }
  const client = new x402Client();
  client.register(ALGORAND_TESTNET_CAIP2, new ExactAvmScheme(avmSigner));
  return {
    address: avmSigner.address,
    fetchWithPayment: wrapFetchWithPayment(fetch, client),
  };
}

async function paid(fetchWithPayment: typeof fetch, url: string, label: string) {
  const response = await fetchWithPayment(url, { method: "GET" });
  const payRes = decodePaymentResponse(response);
  const ok = settledOk(response, payRes);
  if (!response.ok && !ok) {
    const body = await response.text().catch(() => "");
    console.log(`  FAIL ${label}`, response.status, (payRes || body).slice(0, 160));
  } else {
    console.log(`  ${ok ? "OK" : "?"} ${label}`, response.status, ok && !response.ok ? "(ledger)" : "");
  }
  // drain body so connection can close
  try {
    await response.text();
  } catch {
    /* ignore */
  }
  return ok;
}

async function checkVolume(): Promise<boolean> {
  const target = Number(process.env.GRAVITY_VOLUME_TARGET_USDC || "0.05");
  for (let i = 0; i < 6; i++) {
    await sleep(i === 0 ? 3000 : 4000);
    const res = await fetch(`${BASE}/gravity?limit=1000`, {
      headers: { Accept: "application/json" },
    });
    const j = (await res.json()) as {
      volume_proof?: boolean;
      organic_proof?: boolean;
      organic_usdc?: number;
      volume_target_usdc?: number;
      organic_txs?: number;
      organic?: Array<{ usdc: number }>;
      volume_note?: string;
    };
    // Pre-deploy APIs may lack volume_* — derive from organic[].usdc
    const organicUsdc =
      typeof j.organic_usdc === "number"
        ? j.organic_usdc
        : Number(((j.organic || []).reduce((s, r) => s + (r.usdc || 0), 0)).toFixed(6));
    const volTarget = j.volume_target_usdc ?? target;
    const volumeProof = j.volume_proof ?? organicUsdc >= volTarget;
    console.log(
      `gravity[${i}] organic=${j.organic_proof} volume=${volumeProof} ` +
        `usdc=${organicUsdc}/${volTarget} txs=${j.organic_txs ?? "?"}`,
    );
    if (volumeProof) {
      console.log("VOLUME CONQUERED —", j.volume_note || `${organicUsdc} USDC organic`);
      return true;
    }
  }
  return false;
}

async function main() {
  console.log("drive:volume base=", BASE, "rounds=", ROUNDS);
  const scout = await makeScoutFetch();
  console.log("scout", scout.address);

  // Warm free surfaces once
  await fetch(`${BASE}/health`).catch(() => null);

  let okN = 0;
  let failN = 0;
  for (let i = 0; i < ROUNDS; i++) {
    const q = QUERIES[i % QUERIES.length];
    const kind = i % 10;
    let url: string;
    let label: string;
    if (kind === 0) {
      url = `${BASE}/discover/batch?q=${encodeURIComponent("yield,risk,data")}`;
      label = "batch";
    } else if (kind === 1) {
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      url = `${BASE}/diff?since=${encodeURIComponent(since)}`;
      label = "diff";
    } else if (kind === 2) {
      url = `${BASE}/probe?url=${encodeURIComponent(`${BASE}/discover`)}`;
      label = "probe";
    } else {
      url = `${BASE}/discover?q=${encodeURIComponent(`${q} #${i}`)}`;
      label = "discover";
    }
    console.log(`[${i + 1}/${ROUNDS}] ${label}`);
    const ok = await paid(scout.fetchWithPayment, url, label);
    if (ok) okN += 1;
    else failN += 1;
    await sleep(SLEEP_MS);
  }

  console.log(`lattice done ok=${okN} fail=${failN}`);
  const conquered = await checkVolume();
  if (!conquered) {
    console.error(
      "volume_proof still false — fund more USDC to scout and re-run, or wait for API deploy with volume fields.",
    );
    process.exit(2);
  }
  console.log("DONE — volume_proof true");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

/**
 * Parallel soak — buyer + buyer2 (true concurrent settles).
 * Usage:
 *   npm run soak:parallel
 * Loads BUYER_WALLET_MNEMONIC + BUYER2_WALLET_MNEMONIC from repo .env
 */
import { spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });

const hours = process.env.SOAK_HOURS || "1";
const gap = process.env.SOAK_GAP_MS || "2200";

function run(label: string, mnemonic: string) {
  return new Promise<number>((resolvePromise) => {
    const child = spawn(
      "npx",
      ["tsx", "scripts/soak_leaderboard.ts"],
      {
        cwd: resolve(here, ".."),
        env: {
          ...process.env,
          BUYER_WALLET_MNEMONIC: mnemonic,
          SOAK_HOURS: hours,
          SOAK_GAP_MS: gap,
        },
        stdio: ["ignore", "pipe", "pipe"],
        shell: true,
      },
    );
    const tag = (buf: Buffer) => {
      for (const line of buf.toString().split(/\r?\n/)) {
        if (line.trim()) console.log(`[${label}] ${line}`);
      }
    };
    child.stdout.on("data", tag);
    child.stderr.on("data", tag);
    child.on("close", (code) => resolvePromise(code ?? 1));
  });
}

async function main() {
  const b1 = process.env.BUYER_WALLET_MNEMONIC;
  const b2 = process.env.BUYER2_WALLET_MNEMONIC;
  if (!b1) throw new Error("BUYER_WALLET_MNEMONIC required");
  if (!b2) {
    throw new Error(
      "BUYER2_WALLET_MNEMONIC required — python scripts/create_buyer2.py then fund+opt-in",
    );
  }

  console.log(JSON.stringify({ parallel: 2, hours, gap_ms: gap }, null, 2));
  const codes = await Promise.all([run("buyer1", b1), run("buyer2", b2)]);
  console.log("PARALLEL SOAK DONE", codes);
  if (codes.some((c) => c !== 0)) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

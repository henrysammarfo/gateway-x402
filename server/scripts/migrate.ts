import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import postgres from "postgres";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL missing");

const sql = postgres(url, { prepare: false, max: 1 });
const ddl = readFileSync(resolve(here, "../sql/001_init.sql"), "utf8");

await sql.unsafe(ddl);
console.log("Migration OK");
await sql.end();

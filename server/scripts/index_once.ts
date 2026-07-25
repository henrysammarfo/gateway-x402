import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });

// Import after dotenv
const { runIndexerOnce } = await import("../src/services/indexer.js");
const { sql } = await import("../src/db.js");

const result = await runIndexerOnce();
console.log("Indexer:", result);
await sql.end();

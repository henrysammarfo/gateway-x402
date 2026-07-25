import { serve } from "@hono/node-server";
import app from "./app.js";
import { env } from "./env.js";

serve({ fetch: app.fetch, port: env.port }, () => {
  console.log(`GATEWAY x402 listening on http://localhost:${env.port}`);
  console.log(`network=${env.network} payTo=${env.payTo}`);
});

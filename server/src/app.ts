import { Hono } from "hono";
import { createApp } from "./gateway.js";

/** Vercel requires the Hono entry file to import `hono` and default-export the app. */
const app: Hono = createApp();
export default app;

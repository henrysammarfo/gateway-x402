/**
 * Algorand network preference for GATEWAY UI.
 * Short names match https://github.com/algorandecosystem/caddy-x402avm
 * (algorand-testnet / algorand-mainnet).
 */

export type GatewayNetworkId = "algorand-testnet" | "algorand-mainnet";

export type GatewayNetworkOption = {
  id: GatewayNetworkId;
  short: "testnet" | "mainnet";
  label: string;
  caip2: string;
  usdc_asa: string;
  live: boolean;
  api_url: string;
};

const STORAGE_KEY = "gateway-network";
const EVENT = "gateway-network-change";
const FALLBACK_API = "https://gateway-x402.vercel.app";

/**
 * Guard against bad Vercel env values like:
 * `VITE_GATEWAY_API_URL=https://…` or `https:/host` (single slash).
 * Absolute https only — else relative fetches hit the UI host and 500.
 */
export function normalizeApiBase(raw: string | undefined | null, fallback = FALLBACK_API): string {
  let v = String(raw ?? "").trim().replace(/^["']|["']$/g, "");
  // Strip accidental KEY= value paste
  v = v.replace(/^(?:VITE_)?GATEWAY_[A-Z0-9_]*=/i, "");
  v = v.replace(/^https:\/(?!\/)/i, "https://").replace(/^http:\/(?!\/)/i, "http://");
  v = v.replace(/\/$/, "");
  if (!/^https:\/\/[a-z0-9.-]+/i.test(v)) return fallback;
  return v;
}

const DEFAULT_TESTNET_API = normalizeApiBase(
  typeof import.meta !== "undefined"
    ? (import.meta as { env?: Record<string, string> }).env?.VITE_GATEWAY_API_URL
    : undefined,
);

const DEFAULT_MAINNET_API = normalizeApiBase(
  typeof import.meta !== "undefined"
    ? (import.meta as { env?: Record<string, string> }).env?.VITE_GATEWAY_API_URL_MAINNET
    : undefined,
  "",
);

/** Static fallback until /health.networks loads. Dual-accept means same API can settle both. */
export const DEFAULT_NETWORKS: GatewayNetworkOption[] = [
  {
    id: "algorand-testnet",
    short: "testnet",
    label: "Algorand Testnet",
    caip2: "algorand:SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=",
    usdc_asa: "10458941",
    live: true,
    api_url: DEFAULT_TESTNET_API,
  },
  {
    id: "algorand-mainnet",
    short: "mainnet",
    label: "Algorand Mainnet",
    caip2: "algorand:wGHE2Pwdvd7S12BL5FaOP20EGYesN73ktiC1qzkkit8=",
    usdc_asa: "31566704",
    live: Boolean(DEFAULT_MAINNET_API),
    api_url: DEFAULT_MAINNET_API || DEFAULT_TESTNET_API,
  },
];

let catalogCache: GatewayNetworkOption[] = DEFAULT_NETWORKS;

export function getNetworkCatalog(): GatewayNetworkOption[] {
  return catalogCache;
}

export function setNetworkCatalog(networks: GatewayNetworkOption[]) {
  if (!networks?.length) return;
  catalogCache = networks.map((n) => ({
    ...n,
    api_url: normalizeApiBase(n.api_url, DEFAULT_TESTNET_API),
  }));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(EVENT));
  }
}

export function readNetworkId(): GatewayNetworkId {
  if (typeof window === "undefined") return "algorand-testnet";
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "algorand-mainnet" || v === "algorand-testnet") return v;
    if (v === "mainnet") return "algorand-mainnet";
    if (v === "testnet") return "algorand-testnet";
  } catch {
    /* ignore */
  }
  return "algorand-testnet";
}

export function getSelectedNetwork(): GatewayNetworkOption {
  const id = readNetworkId();
  const hit = catalogCache.find((n) => n.id === id);
  if (hit?.live && hit.api_url) return hit;
  return catalogCache.find((n) => n.live && n.api_url) || catalogCache[0];
}

export function getGatewayApiUrl(): string {
  const n = getSelectedNetwork();
  return normalizeApiBase(n.api_url, DEFAULT_TESTNET_API);
}

export function setNetworkId(id: GatewayNetworkId): boolean {
  const opt = catalogCache.find((n) => n.id === id);
  if (!opt?.live || !opt.api_url) return false;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(EVENT));
  }
  return true;
}

export function subscribeNetwork(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Pull live catalog from whatever API is currently selected (or testnet default). */
export async function refreshNetworkCatalog(baseUrl?: string): Promise<GatewayNetworkOption[]> {
  const base = normalizeApiBase(baseUrl || getGatewayApiUrl(), DEFAULT_TESTNET_API);
  try {
    const res = await fetch(`${base}/health`, { headers: { Accept: "application/json" } });
    if (!res.ok) return catalogCache;
    const data = (await res.json()) as {
      networks?: Array<{
        id: GatewayNetworkId;
        short: "testnet" | "mainnet";
        label: string;
        caip2: string;
        usdc_asa: string;
        live: boolean;
        api_url: string;
      }>;
    };
    if (data.networks?.length) {
      setNetworkCatalog(
        data.networks.map((n) => ({
          id: n.id,
          short: n.short,
          label: n.label,
          caip2: n.caip2,
          usdc_asa: String(n.usdc_asa),
          live: Boolean((n.live || (n as { accept?: boolean }).accept) && n.api_url),
          api_url: normalizeApiBase(n.api_url, DEFAULT_TESTNET_API),
        })),
      );
    }
  } catch {
    /* keep cache */
  }
  return catalogCache;
}

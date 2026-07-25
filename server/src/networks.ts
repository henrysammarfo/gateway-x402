/**
 * Algorand network catalog — short names aligned with
 * https://github.com/algorandecosystem/caddy-x402avm (`algorand-testnet` / `algorand-mainnet`).
 */
import {
  ALGORAND_MAINNET_CAIP2,
  ALGORAND_TESTNET_CAIP2,
  USDC_MAINNET_ASA_ID,
  USDC_TESTNET_ASA_ID,
} from "@x402/avm";
import { env } from "./env.js";

export type GatewayNetworkId = "algorand-testnet" | "algorand-mainnet";

export type GatewayNetworkInfo = {
  id: GatewayNetworkId;
  short: "testnet" | "mainnet";
  label: string;
  caip2: string;
  usdc_asa: string;
  /** This process's ALGORAND_NETWORK catalog phase */
  active: boolean;
  /** Reachable API for this network (sibling deploy or self) */
  live: boolean;
  /** Paid routes advertise Exact accept for this network (caddy dual-accept) */
  accept: boolean;
  api_url: string;
};

export function networkCatalog(): GatewayNetworkInfo[] {
  const self = env.publicUrl.replace(/\/$/, "");
  const testnetSibling = (process.env.GATEWAY_TESTNET_API_URL || "").replace(/\/$/, "");
  const mainnetSibling = (process.env.GATEWAY_MAINNET_API_URL || "").replace(/\/$/, "");
  const dual = !["0", "false", "no"].includes(
    (process.env.GATEWAY_DUAL_ACCEPT || "true").toLowerCase(),
  );

  const testnetLive = env.network === "testnet" || Boolean(testnetSibling);
  const mainnetLive = env.network === "mainnet" || Boolean(mainnetSibling) || dual;

  return [
    {
      id: "algorand-testnet",
      short: "testnet",
      label: "Algorand Testnet",
      caip2: ALGORAND_TESTNET_CAIP2,
      usdc_asa: String(USDC_TESTNET_ASA_ID),
      active: env.network === "testnet",
      live: testnetLive,
      accept: dual || env.network === "testnet",
      api_url: env.network === "testnet" ? self : testnetSibling || (dual ? self : ""),
    },
    {
      id: "algorand-mainnet",
      short: "mainnet",
      label: "Algorand Mainnet",
      caip2: ALGORAND_MAINNET_CAIP2,
      usdc_asa: String(USDC_MAINNET_ASA_ID),
      active: env.network === "mainnet",
      live: mainnetLive,
      accept: dual || env.network === "mainnet",
      // Same process can settle mainnet via dual-accept; sibling URL optional.
      api_url: env.network === "mainnet" ? self : mainnetSibling || (dual ? self : ""),
    },
  ];
}

export function activeNetwork(): GatewayNetworkInfo {
  return networkCatalog().find((n) => n.active) || networkCatalog()[0];
}

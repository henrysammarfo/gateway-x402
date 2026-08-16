/**
 * Pay-anyone hop: after Exact settle to GATEWAY payTo, optionally ASA-transfer
 * USDC from the merchant wallet to `to`. Hop fee is the x402 price (board volume).
 * Forward is a normal axfer — not extra challenge volume.
 */
import algosdk from "algosdk";
import { env } from "../env.js";

const USDC_TESTNET = 10458941;
const USDC_MAINNET = 31566704;

export function payHopPriceUsdc(): number {
  return Number(process.env.PAY_HOP_PRICE_USDC || "0.01");
}

export function payHopMaxUsdc(): number {
  return Number(process.env.PAY_HOP_MAX_USDC || "5");
}

function algodUrl(): string {
  return (
    process.env.ALGORAND_ALGOD_URL ||
    (env.isMainnet ? "https://mainnet-api.algonode.cloud" : "https://testnet-api.algonode.cloud")
  );
}

function usdcAsa(): number {
  return env.isMainnet ? USDC_MAINNET : USDC_TESTNET;
}

function merchantMnemonic(): string | null {
  return process.env.GATEWAY_WALLET_MNEMONIC?.trim() || null;
}

export function parsePayArgs(input: { to?: string; amount?: string | number }): {
  to: string | null;
  amountUsdc: number | null;
  error?: string;
} {
  const to = (input.to || "").trim();
  if (to && !algosdk.isValidAddress(to)) {
    return { to: null, amountUsdc: null, error: "invalid_algorand_address" };
  }
  if (!to) return { to: null, amountUsdc: null };

  const raw = input.amount;
  if (raw === undefined || raw === null || raw === "") {
    return { to, amountUsdc: null };
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    return { to, amountUsdc: null, error: "invalid_amount" };
  }
  const max = payHopMaxUsdc();
  if (n > max) {
    return { to, amountUsdc: null, error: `amount_exceeds_max_${max}` };
  }
  if (n < 0.001) {
    return { to, amountUsdc: null, error: "amount_min_0.001" };
  }
  return { to, amountUsdc: Math.round(n * 1e6) / 1e6 };
}

export async function forwardUsdc(to: string, amountUsdc: number): Promise<{
  ok: boolean;
  txid?: string;
  error?: string;
}> {
  const mn = merchantMnemonic();
  if (!mn) return { ok: false, error: "GATEWAY_WALLET_MNEMONIC missing — hop fee settled, forward skipped" };
  const asa = usdcAsa();
  const micro = Math.round(amountUsdc * 1e6);
  if (micro < 1) return { ok: false, error: "amount_too_small" };

  try {
    const acct = algosdk.mnemonicToSecretKey(mn);
    const addr = acct.addr.toString();
    if (addr !== env.payTo) {
      return { ok: false, error: "mnemonic_payTo_mismatch" };
    }
    const client = new algosdk.Algodv2("", algodUrl(), "");
    const info = await client.accountInformation(addr).do();
    const holdings = (info.assets || []) as Array<{ assetId?: bigint | number; amount?: bigint | number }>;
    const holding = holdings.find((a) => Number(a.assetId) === asa);
    const have = Number(holding?.amount || 0);
    if (have < micro) {
      return { ok: false, error: `insufficient_treasury need=${micro} have=${have}` };
    }
    const sp = await client.getTransactionParams().do();
    const txn = algosdk.makeAssetTransferTxnWithSuggestedParamsFromObject({
      sender: addr,
      receiver: to,
      amount: micro,
      assetIndex: asa,
      suggestedParams: sp,
    });
    const signed = txn.signTxn(acct.sk);
    const sent = await client.sendRawTransaction(signed).do();
    const txid = String((sent as { txid?: string; txId?: string }).txid || (sent as { txId?: string }).txId || "");
    if (txid) await algosdk.waitForConfirmation(client, txid, 8);
    return { ok: true, txid: txid || "submitted" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 240) : "forward_failed" };
  }
}

export function invoicePayload(to: string, amountUsdc: number | null) {
  const hop = payHopPriceUsdc();
  const api = env.publicUrl.replace(/\/$/, "");
  const ui = "https://gateway-sand-two.vercel.app";
  const q = new URLSearchParams();
  q.set("to", to);
  if (amountUsdc != null) q.set("amount", String(amountUsdc));
  return {
    hop_fee_usdc: hop,
    forward_usdc: amountUsdc,
    to,
    network: env.network,
    usdc_asa: usdcAsa(),
    payTo: env.payTo,
    pay_url: `${api}/pay?${q.toString()}`,
    share_url: `${ui}/pay?${q.toString()}`,
    note:
      "Unpaid GET pay_url → HTTP 402 (hop fee to GATEWAY). After settle, GATEWAY forwards forward_usdc to `to` if treasury is funded. Challenge volume = hop fee only.",
  };
}

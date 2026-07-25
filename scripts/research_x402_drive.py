#!/usr/bin/env python3
"""Research where x402 volume lives + Algorand gap. Uses Tavily + TinyFish. No secrets printed."""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_env() -> None:
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip(), v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def http_json(url: str, method: str = "GET", body: dict | None = None, headers: dict | None = None, timeout: int = 45):
    data = None
    hdrs = {"Accept": "application/json", "User-Agent": "GATEWAY-research/1.0"}
    if headers:
        hdrs.update(headers)
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8", errors="replace"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")[:800]
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"error": raw}
    except Exception as e:
        return 0, {"error": str(e)}


def tavily_search(query: str, max_results: int = 8) -> dict:
    key = os.environ.get("TAVILY_API_KEY", "").strip()
    if not key:
        return {"error": "missing TAVILY_API_KEY"}
    return http_json(
        "https://api.tavily.com/search",
        method="POST",
        body={
            "api_key": key,
            "query": query,
            "search_depth": "advanced",
            "include_answer": True,
            "max_results": max_results,
        },
    )[1]


def tinyfish_search(query: str) -> dict:
    """TinyFish Search API: GET https://api.search.tinyfish.ai"""
    key = os.environ.get("TINYFISH_API_KEY", "").strip()
    if not key:
        return {"error": "missing TINYFISH_API_KEY"}
    q = urllib.parse.urlencode({"query": query, "location": "US", "language": "en"})
    url = f"https://api.search.tinyfish.ai?{q}"
    code, data = http_json(url, method="GET", headers={"X-API-Key": key}, timeout=45)
    return {"ok": bool(code and code < 400), "via": url, "status": code, "data": data}


def summarize_tavily(label: str, data: dict) -> dict:
    if not isinstance(data, dict):
        return {"label": label, "error": "bad"}
    if data.get("error"):
        return {"label": label, "error": data["error"]}
    results = []
    for r in data.get("results") or []:
        results.append(
            {
                "title": (r.get("title") or "")[:120],
                "url": r.get("url"),
                "score": r.get("score"),
                "snippet": ((r.get("content") or "")[:220]).replace("\n", " "),
            }
        )
    return {"label": label, "answer": (data.get("answer") or "")[:500], "results": results}


def main() -> int:
    load_env()
    print("keys", {"tavily": bool(os.environ.get("TAVILY_API_KEY")), "tinyfish": bool(os.environ.get("TINYFISH_API_KEY"))})

    queries = [
        "x402 OpenClaw Moltbook agent micropayments Base where agents discover APIs",
        "x402 CDP Bazaar discovery agents bots high volume endpoints 2026",
        "Algorand x402 GoPlausible low activity how to onboard agents",
        "x402 clawbot skill MCP agent marketplace Agent.market Autonolas",
    ]

    report: dict = {"tavily": [], "tinyfish": None, "live": {}}

    for q in queries:
        print("TAVILY:", q[:70], flush=True)
        report["tavily"].append(summarize_tavily(q, tavily_search(q)))

    print("TINYFISH:", flush=True)
    report["tinyfish"] = tinyfish_search(
        "Where do AI agents and bots use x402 payments 24/7? List ecosystems: OpenClaw, Moltbook, CDP Bazaar, Agent.market, MCP directories, Solana x402. Focus on discovery URLs and how to get listed."
    )

    # Live verification — Algorand vs CDP
    live = {}
    code, gp = http_json("https://facilitator.goplausible.xyz/discovery/resources?limit=5")
    live["goplausible_resources"] = {"status": code, "sample_keys": list(gp.keys()) if isinstance(gp, dict) else None}
    if isinstance(gp, dict):
        items = gp.get("resources") or gp.get("items") or gp.get("data") or []
        live["goplausible_resources"]["count_hint"] = len(items) if isinstance(items, list) else None

    for url, name in [
        ("https://facilitator.goplausible.xyz/discovery/all", "gp_all"),
        ("https://api.cdp.coinbase.com/platform/v2/x402/discovery/resources?limit=5", "cdp_resources"),
        ("https://gateway-x402.vercel.app/stats", "gateway_stats"),
        ("https://gateway-x402.vercel.app/gravity", "gateway_gravity"),
        ("https://gateway-x402.vercel.app/supreme", "gateway_supreme"),
    ]:
        c, d = http_json(url, timeout=30)
        live[name] = {"status": c}
        if isinstance(d, dict):
            # keep small non-secret fields
            keep = {}
            for k in (
                "total",
                "count",
                "resources",
                "items",
                "network",
                "organic_proof",
                "organic_payers",
                "organic_txs",
                "god_mode",
                "fees_usdc",
                "queries",
                "volume_routed_usdc",
                "settle_count",
                "verify_count",
            ):
                if k in d:
                    v = d[k]
                    if isinstance(v, list):
                        keep[k] = len(v)
                    else:
                        keep[k] = v
            # nested stats common shapes
            for nest in ("stats", "summary", "metrics"):
                if isinstance(d.get(nest), dict):
                    keep[nest] = {kk: d[nest][kk] for kk in list(d[nest])[:12]}
            live[name]["fields"] = keep
            live[name]["top_keys"] = list(d.keys())[:20]

    report["live"] = live
    out_path = ROOT / "docs" / "memory" / "_scratch_x402_drive_research.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2)[:200000], encoding="utf-8")
    print("WROTE", out_path)
    # stdout short
    print(json.dumps({"tavily_n": len(report["tavily"]), "tinyfish_ok": (report["tinyfish"] or {}).get("ok"), "live_status": {k: v.get("status") for k, v in live.items()}}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

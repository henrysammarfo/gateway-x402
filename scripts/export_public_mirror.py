#!/usr/bin/env python3
"""Build a history-free sanitized tree for henrysammarfo/gateway-x402.

Excludes war-room memory, secrets, scratch, local env, and private tooling.
Does not print secrets. Run from repo root:

  python scripts/export_public_mirror.py [out_dir]

Default out_dir: ../gateway-x402-public
"""
from __future__ import annotations

import fnmatch
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

EXCLUDE_DIR_NAMES = {
    ".git",
    "node_modules",
    "dist",
    ".output",
    ".vinxi",
    ".tanstack",
    ".nitro",
    ".vercel",
    ".wrangler",
    "__pycache__",
    "secrets",
    ".cursor",
    "agent-transcripts",
}

EXCLUDE_PATH_PREFIXES = (
    "docs/memory/",
    "docs\\memory\\",
)

EXCLUDE_GLOBS = [
    ".env",
    ".env.*",
    "*.local",
    "*.mnemonic",
    "*.pem",
    "docs/memory/_scratch*",
    "_scratch*",
    "_lb*",
    "_res*",
    "_all.json",
    "_merch.json",
    ".tmp_reindex_secret",
    ".env.vercel*",
    "*.log",
]

# Keep .env.example
ALLOW = {".env.example"}


def excluded(rel: Path) -> bool:
    parts = rel.parts
    if any(p in EXCLUDE_DIR_NAMES for p in parts):
        return True
    s = rel.as_posix()
    if s.startswith("docs/memory/") or s == "docs/memory":
        return True
    name = rel.name
    if name in ALLOW:
        return False
    for g in EXCLUDE_GLOBS:
        if fnmatch.fnmatch(name, g) or fnmatch.fnmatch(s, g):
            return True
    return False


def main() -> int:
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / "gateway-x402-public").resolve()
    # Prefer staging dir so we never delete an existing .git checkout mid-sync
    staging = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT.parent / "gateway-x402-public-staging").resolve()
    if staging.exists():
        shutil.rmtree(staging, ignore_errors=True)
    staging.mkdir(parents=True)

    copied = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        rel_dir = Path(dirpath).relative_to(ROOT)
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIR_NAMES and not excluded(rel_dir / d)]
        for name in filenames:
            rel = rel_dir / name if str(rel_dir) != "." else Path(name)
            if excluded(rel):
                continue
            src = ROOT / rel
            dst = staging / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            copied += 1

    mem = staging / "docs" / "PUBLIC.md"
    mem.parent.mkdir(parents=True, exist_ok=True)
    mem.write_text(
        "# Public docs note\n\n"
        "Internal war-room memory (`docs/memory/`) is omitted from this mirror.\n"
        "Live truth: https://gateway-x402.vercel.app/gravity and `/rail`.\n"
        "License: LICENSE + NOTICE.md (source-available).\n",
        encoding="utf-8",
    )

    agents = staging / "AGENTS.md"
    agents.write_text(
        "# GATEWAY agent notes (public mirror)\n\n"
        "- Stack: TanStack Start UI (Vercel) + Hono x402 API in `server/` (Vercel) + Google Cloud.\n"
        "- This repo is the **source-available public mirror**. Private war-room memory is omitted.\n"
        "- Live API: https://gateway-x402.vercel.app — start with `GET /rail`.\n"
        "- Commits/pushes: **henrysammarfo** only. Do not force-push `main`.\n"
        "- License: LICENSE + NOTICE.md (not OSI MIT).\n",
        encoding="utf-8",
    )

    scrub_hits = 0
    for p in staging.rglob("*"):
        if not p.is_file():
            continue
        if p.suffix.lower() not in {".ts", ".tsx", ".md", ".json", ".txt", ".py", ".example"}:
            continue
        try:
            text = p.read_text(encoding="utf-8")
        except Exception:
            continue
        nt = text.replace("jasonneil4040@" + "gmail.com", "[redacted]")
        if nt != text:
            p.write_text(nt, encoding="utf-8")
            scrub_hits += 1

    # Sync into out while preserving .git
    out.mkdir(parents=True, exist_ok=True)
    for child in list(out.iterdir()):
        if child.name == ".git":
            continue
        if child.is_dir():
            shutil.rmtree(child, ignore_errors=True)
        else:
            try:
                child.unlink()
            except OSError:
                pass
    for item in staging.iterdir():
        dest = out / item.name
        if item.is_dir():
            shutil.copytree(item, dest)
        else:
            shutil.copy2(item, dest)
    shutil.rmtree(staging, ignore_errors=True)

    print(f"exported {copied} files -> {out}")
    print(f"pii_scrub_files={scrub_hits}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Smoke-test Venice /chat/completions. Run: python scripts/smoke_venice.py"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from venice_client import VENICE_BASE_URL, VENICE_MODEL, chat_completion


def main() -> int:
    print(f"Venice base: {VENICE_BASE_URL}")
    print(f"Venice model: {VENICE_MODEL}")
    text = chat_completion(
        "Reply with exactly one short sentence: confirm Venice API works for GATEWAY."
    )
    print("OK response:", text)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as e:
        print("FAIL:", e, file=sys.stderr)
        raise SystemExit(1)

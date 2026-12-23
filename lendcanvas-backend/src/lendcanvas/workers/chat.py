"""Separate chat-process entry point. Currently runs a single synthetic graph turn."""

import argparse
import json

from lendcanvas.chat.graph import build_graph


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--intent", default="help")
    args = parser.parse_args()
    result = build_graph().invoke({"intent": args.intent}, {"recursion_limit": 8})
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()

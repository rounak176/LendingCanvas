"""Reserved delivery-process boundary; queue and n8n adapters are not connected."""

import json


def main() -> None:
    print(json.dumps({"service": "lendcanvas-delivery", "status": "not_configured"}))
    raise SystemExit(2)


if __name__ == "__main__":
    main()

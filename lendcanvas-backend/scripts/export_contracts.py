"""Export immutable contract artifacts; never write outside an explicit target."""

import argparse
import hashlib
import json
import shutil
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / "src/lendcanvas/resources"
ARTIFACTS = {
    "dashboard.example.json": "examples/dashboard.example.json",
    "lender-config.schema.json": "contracts/lender-config.schema.json",
    "lender.example.json": "examples/lender.example.json",
    "platform.en-IN.json": "examples/content/platform.en-IN.json",
    "lender-demo.en-IN.json": "examples/content/lender-demo.en-IN.json",
}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", type=Path, default=Path("artifacts/v1"))
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    manifest = {"schemaVersion": "1.0.0", "sha256": {}}
    for name, source in ARTIFACTS.items():
        path = SOURCE / source
        manifest["sha256"][name] = hashlib.sha256(path.read_bytes()).hexdigest()
        target = args.target / name
        if args.check:
            if not target.exists() or target.read_bytes() != path.read_bytes():
                raise SystemExit(f"Contract artifact differs: {target}")
        else:
            args.target.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, target)
    serialized = json.dumps(manifest, indent=2) + "\n"
    manifest_path = args.target / "manifest.json"
    if args.check:
        if not manifest_path.exists() or manifest_path.read_text() != serialized:
            raise SystemExit("Contract manifest differs")
        print("Contract artifacts and hashes match")
    else:
        manifest_path.write_text(serialized)
        print(f"Exported contract v1 to {args.target.resolve()}")


if __name__ == "__main__":
    main()

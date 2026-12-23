"""Read-only synthetic fixtures. No tenant or publication repository exists yet."""

import json
from importlib.resources import files

from jsonschema import Draft202012Validator, FormatChecker

from lendcanvas.domains.configurations.validation import validate


def load_resource(relative_path: str) -> dict:
    resource = files("lendcanvas.resources").joinpath(relative_path)
    return json.loads(resource.read_text(encoding="utf-8"))


def load_schema() -> dict:
    return load_resource("contracts/lender-config.schema.json")


def load_demo_bundle() -> dict:
    config = load_resource("examples/lender.example.json")
    catalogs = {
        "platform": load_resource("examples/content/platform.en-IN.json"),
        "lender": load_resource("examples/content/lender-demo.en-IN.json"),
    }
    errors = validate(
        config, catalogs, Draft202012Validator(load_schema(), format_checker=FormatChecker())
    )
    if errors:
        raise ValueError("Invalid bundled fixture: " + "; ".join(errors))
    return {"mode": "fixture", "configuration": config, "catalogs": catalogs}

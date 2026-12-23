"""Pure candidate transformations. These never publish or persist anything."""

import hashlib
import json
from copy import deepcopy

from jsonschema import Draft202012Validator, FormatChecker

from lendcanvas.chat.demo.models import (
    AppointmentsChange,
    MaximumChange,
    Operation,
    PaletteChange,
    SiteNameChange,
)
from lendcanvas.domains.configurations.service import load_demo_bundle, load_schema
from lendcanvas.domains.configurations.validation import validate
from lendcanvas.domains.site_names.service import normalize_name


def configuration_hash(configuration: dict) -> str:
    serialized = json.dumps(configuration, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(serialized.encode()).hexdigest()


def validate_demo_configuration(configuration: dict) -> None:
    catalogs = load_demo_bundle()["catalogs"]
    validator = Draft202012Validator(load_schema(), format_checker=FormatChecker())
    if validate(configuration, catalogs, validator):
        raise ValueError("platform.errors.invalidConfiguration")
    if not configuration["site"]["demoOnly"]:
        raise ValueError("platform.chat.demo.syntheticOnly")


def apply_operation(configuration: dict, operation: Operation) -> dict:
    candidate = deepcopy(configuration)
    if isinstance(operation, PaletteChange):
        candidate["branding"]["theme"]["palette"] = operation.palette
    elif isinstance(operation, SiteNameChange):
        name = normalize_name(operation.name)
        candidate["branding"]["displayName"] = name.display_name
        candidate["site"]["slug"] = name.slug
    elif isinstance(operation, MaximumChange):
        candidate["products"][0]["amount"]["maximum"] = operation.amount
        for section in candidate["application"]["sections"]:
            for field in section["fields"]:
                if field["id"] == "requestedAmount":
                    field["maximum"] = operation.amount
    elif isinstance(operation, AppointmentsChange):
        candidate["appointments"]["enabled"] = operation.enabled
        for group, capability in (
            ("actions", "schedule_meeting"),
            ("detailSections", "appointments"),
        ):
            values = candidate["dashboard"][group]
            if operation.enabled and capability not in values:
                values.append(capability)
            elif not operation.enabled:
                candidate["dashboard"][group] = [value for value in values if value != capability]
        for subscription in candidate["notifications"]["subscriptions"]:
            if subscription["event"].startswith("appointment."):
                subscription["enabled"] = operation.enabled
    validate_demo_configuration(candidate)
    return candidate

"""Validate the planning contract and its cross-file references.

No network, database, LLM, or publication side effects. This is not the future
production authorization layer, answer validator, or screening implementation.
"""

from __future__ import annotations

import argparse
import json
import re
from copy import deepcopy
from pathlib import Path
from string import Formatter
from typing import Any

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2] / "resources"
SCHEMA_PATH = ROOT / "contracts/lender-config.schema.json"
SYSTEM_FIELDS = {
    "fullName": ("text", "applicant"),
    "email": ("email", "applicant"),
    "mobile": ("phone", "applicant"),
    "city": ("text", "applicant"),
    "businessType": ("select", "business"),
    "yearsOperating": ("number", "business"),
    "annualRevenue": ("currency", "business"),
    "requestedAmount": ("currency", "loan"),
    "purpose": ("select", "loan"),
    "processingConsent": ("consent", "consent"),
}
PLACEHOLDERS = {
    "platform.chat.palette.choose": {"palette"},
    "platform.form.stepCount": {"current", "total"},
    "lender.application.confirmation": {"reference"},
    "platform.application.reference": {"reference"},
    "platform.application.requestedRange": {"minimum", "maximum"},
    "platform.validation.numericRange": {"minimum", "maximum"},
    "platform.validation.maxLength": {"maxLength"},
}
for _template in (
    "application_submitted_v1",
    "application_information_requested_v1",
    "application_status_changed_v1",
    "appointment_requested_v1",
    "appointment_confirmed_v1",
    "appointment_reminder_v1",
):
    PLACEHOLDERS[f"platform.notifications.{_template}.body"] = {"reference"}
    if _template in {"appointment_confirmed_v1", "appointment_reminder_v1"}:
        PLACEHOLDERS[f"platform.notifications.{_template}.body"].add("dateTime")

# Baseline UI vocabulary that is needed even if no config property refers to it.
CORE_KEYS = {
    "platform.common.next",
    "platform.common.back",
    "platform.common.saveDraft",
    "platform.common.loading",
    "platform.common.retry",
    "platform.common.cancel",
    "platform.auth.signIn",
    "platform.auth.email",
    "platform.auth.sendLink",
    "platform.auth.checkEmail",
    "platform.application.saved",
    "platform.application.noApproval",
    "platform.application.requestedRange",
    "platform.application.reference",
    "platform.builder.preview",
    "platform.builder.publish",
    "platform.builder.accept",
    "platform.builder.reject",
    "platform.builder.unsaved",
    "platform.chat.clarify",
    "platform.chat.saved",
    "platform.chat.proposal",
    "platform.chat.publishChecklist",
    "platform.dashboard.title",
    "platform.dashboard.empty",
    "platform.dashboard.search",
    "platform.dashboard.amountUnit",
    "platform.accessibility.navigation",
    "platform.accessibility.close",
    "platform.accessibility.chatInput",
    "platform.accessibility.applicationProgress",
    "platform.verification.upload",
    "platform.verification.submit",
    "platform.validation.numericRange",
    "platform.validation.maxLength",
    "platform.screening.threshold",
}
CORE_KEYS.update(
    f"platform.errors.{code}"
    for code in (
        "invalidConfiguration",
        "missingContent",
        "conflict",
        "unauthorized",
        "unavailable",
        "invalidApplication",
        "chatUnavailable",
        "unsupportedCapability",
    )
)
CORE_KEYS.update(
    f"platform.status.{status}"
    for status in (
        "draft",
        "submitted",
        "under_review",
        "needs_information",
        "closed",
    )
)
CORE_KEYS.update(
    f"platform.screening.{status}"
    for status in (
        "meets_initial_criteria",
        "manual_review",
    )
)
CORE_KEYS.update(
    f"platform.verification.{status}"
    for status in (
        "notSubmitted",
        "inReview",
        "changesRequested",
        "approved",
        "suspended",
    )
)
CORE_KEYS.update(
    f"platform.appointment.{status}"
    for status in (
        "requested",
        "confirmed",
        "cancelled",
        "completed",
    )
)


def reject_duplicate_properties(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON property: {key}")
        result[key] = value
    return result


def load_json(path: Path) -> Any:
    if path.stat().st_size > 1_048_576:
        raise ValueError(f"file exceeds 1 MiB: {path}")
    return json.loads(
        path.read_text(),
        object_pairs_hook=reject_duplicate_properties,
        parse_constant=reject_nonfinite,
    )


def reject_nonfinite(value: str) -> None:
    raise ValueError(f"non-finite JSON value: {value}")


def content_references(value: Any):
    if isinstance(value, dict):
        for key, child in value.items():
            if key.endswith("Key"):
                yield child
            else:
                yield from content_references(child)
    elif isinstance(value, list):
        for child in value:
            yield from content_references(child)


def unique_by(items: list[dict], key: str, label: str, errors: list[str]) -> None:
    values = [item[key] for item in items]
    if len(values) != len(set(values)):
        errors.append(f"duplicate {label}")


def validate_catalogs(config: dict, catalogs: dict[str, dict]) -> tuple[dict, list[str]]:
    errors: list[str] = []
    messages: dict[str, str] = {}
    catalog_schema = {
        "type": "object",
        "additionalProperties": False,
        "required": ["locale", "bundleVersion", "messages"],
        "properties": {
            "locale": {"const": config["content"]["defaultLocale"]},
            "bundleVersion": {"const": config["content"]["bundleVersion"]},
            "messages": {
                "type": "object",
                "minProperties": 1,
                "additionalProperties": {"type": "string", "minLength": 1, "maxLength": 4000},
                "propertyNames": {"pattern": r"^(platform|lender)\.[A-Za-z][A-Za-z0-9_.]*$"},
            },
        },
    }
    for scope in ("platform", "lender"):
        catalog = catalogs.get(scope)
        schema_errors = list(Draft202012Validator(catalog_schema).iter_errors(catalog))
        if schema_errors:
            errors.extend(f"{scope} catalog: {error.message}" for error in schema_errors)
            continue
        for key, text in catalog["messages"].items():
            if not key.startswith(f"{scope}."):
                errors.append(f"catalog ownership violation: {scope} cannot write {key}")
                continue
            if re.search(r"<[^>]*>|https?://", text):
                errors.append(f"content must be plain text without embedded links: {key}")
            try:
                parsed = list(Formatter().parse(text))
                params = {param for _, param, _, _ in parsed if param is not None}
                if params != PLACEHOLDERS.get(key, set()):
                    errors.append(f"unexpected or missing placeholders: {key}")
                if any(spec or conversion for _, _, spec, conversion in parsed):
                    errors.append(f"format specifications/conversions are unsupported: {key}")
            except ValueError:
                errors.append(f"invalid interpolation syntax: {key}")
            messages[key] = text
    return messages, errors


def validate_semantics(config: dict) -> list[str]:
    errors: list[str] = []
    sections = config["website"]["sections"]
    unique_by(sections, "id", "website section ID", errors)
    if {section["type"] for section in sections} != {
        "hero",
        "product_grid",
        "process",
        "faq",
        "contact",
        "disclosures",
    }:
        errors.append("website requires each registered section type exactly once")
    if sections[-1]["type"] != "disclosures":
        errors.append("disclosures must remain last")
    section_ids = {section["id"] for section in sections}
    navigation = config["website"]["navigation"]
    unique_by(navigation, "sectionId", "navigation anchor", errors)
    if any(item["sectionId"] not in section_ids for item in navigation):
        errors.append("navigation references a missing section")
    product = config["products"][0]
    if product["amount"]["minimum"] > product["amount"]["maximum"]:
        errors.append("product amount range is inverted")
    for section in sections:
        if section["type"] == "product_grid" and section["productIds"] != [product["id"]]:
            errors.append("product grid references an unknown product")

    form_sections = config["application"]["sections"]
    if [section["id"] for section in form_sections] != ["applicant", "business", "loan", "consent"]:
        errors.append("application steps must be applicant/business/loan/consent")
    fields = [field for section in form_sections for field in section["fields"]]
    unique_by(fields, "id", "form field ID", errors)
    by_id = {field["id"]: field for field in fields}
    owners = {
        field["id"]: section["id"] for section in form_sections for field in section["fields"]
    }
    positions = {field["id"]: index for index, field in enumerate(fields)}
    for field_id, (kind, step) in SYSTEM_FIELDS.items():
        field = by_id.get(field_id)
        if not field or field["type"] != kind or owners.get(field_id) != step:
            errors.append(f"missing or invalid system field: {field_id}")
        elif not field["required"] or "visibleWhen" in field:
            errors.append(f"system field must be required and unconditional: {field_id}")
    if sum(field["type"] == "consent" for field in fields) != 1:
        errors.append("exactly one processing consent field is supported")
    for field in fields:
        if field["type"] in {"number", "currency"} and field["minimum"] > field["maximum"]:
            errors.append(f"field range is inverted: {field['id']}")
        if field["type"] == "select":
            unique_by(field["options"], "value", f"option value in {field['id']}", errors)
        if "visibleWhen" in field:
            condition = field["visibleWhen"]
            dependency = by_id.get(condition["fieldId"])
            if (
                not dependency
                or dependency["type"] != "select"
                or "visibleWhen" in dependency
                or positions[condition["fieldId"]] >= positions[field["id"]]
            ):
                errors.append(f"condition needs an earlier unconditional select: {field['id']}")
            elif condition["value"] not in {option["value"] for option in dependency["options"]}:
                errors.append(f"condition references an unknown select value: {field['id']}")
    amount = by_id.get("requestedAmount")
    if (
        amount
        and amount["type"] == "currency"
        and (amount["minimum"], amount["maximum"])
        != (product["amount"]["minimum"], product["amount"]["maximum"])
    ):
        errors.append("requestedAmount bounds must equal product bounds")
    operating_years = by_id.get("yearsOperating")
    if operating_years and operating_years.get("unit") != "years":
        errors.append("yearsOperating must use completed years")

    rules = config["eligibility"]["rules"]
    unique_by(rules, "id", "eligibility rule ID", errors)
    for rule in rules:
        field = by_id.get(rule["fieldId"])
        if not field or field["type"] not in {"number", "currency"} or "visibleWhen" in field:
            errors.append(f"eligibility requires an unconditional numeric field: {rule['id']}")
        elif not field["minimum"] <= rule["value"] <= field["maximum"]:
            errors.append(f"rule threshold is outside the field range: {rule['id']}")

    appointments = config["appointments"]
    if appointments["officeHours"]["start"] >= appointments["officeHours"]["end"]:
        errors.append("office hours must start before they end on the same day")
    if appointments["enabled"]:
        start = appointments["officeHours"]["start"]
        end = appointments["officeHours"]["end"]

        def minutes(time: str) -> int:
            return int(time[:2]) * 60 + int(time[3:])

        if minutes(end) - minutes(start) < appointments["durationMinutes"]:
            errors.append("office window is shorter than meeting duration")
    subscriptions = config["notifications"]["subscriptions"]
    unique_by(subscriptions, "event", "notification event", errors)
    if not appointments["enabled"]:
        if (
            "schedule_meeting" in config["dashboard"]["actions"]
            or "appointments" in config["dashboard"]["detailSections"]
        ):
            errors.append("disabled appointments conflict with dashboard appointment capabilities")
        if any(
            item["enabled"] and item["event"].startswith("appointment.") for item in subscriptions
        ):
            errors.append("disabled appointments conflict with enabled appointment subscriptions")
    return errors


def validate(config: dict, catalogs: dict[str, dict], validator: Draft202012Validator) -> list[str]:
    schema_errors = sorted(validator.iter_errors(config), key=lambda error: str(list(error.path)))
    if schema_errors:
        return [f"config {list(error.path)}: {error.message}" for error in schema_errors]
    messages, errors = validate_catalogs(config, catalogs)
    required = set(content_references(config)) | CORE_KEYS
    for group in ("columns", "filters", "metrics", "actions"):
        required.update(f"platform.dashboard.{group}.{item}" for item in config["dashboard"][group])
    required.update(
        f"platform.dashboard.details.{item}" for item in config["dashboard"]["detailSections"]
    )
    for item in config["notifications"]["subscriptions"]:
        if item["enabled"]:
            required.update(
                f"platform.notifications.{item['templateId']}.{part}"
                for part in ("subject", "body")
            )
    errors.extend(f"missing content key: {key}" for key in sorted(required - messages.keys()))
    errors.extend(validate_semantics(config))
    return errors


def run_self_tests(config: dict, catalogs: dict[str, dict], validator: Draft202012Validator) -> int:
    """Exercise contract risks, not a duplicate implementation of the schema."""
    cases = [
        ("privileged verification flag", lambda c, _: c.update(verificationStatus="approved")),
        ("unknown schema", lambda c, _: c.update(schemaVersion="9.0.0")),
        (
            "unknown UI component",
            lambda c, _: c["website"]["sections"][0].update(type="run_python"),
        ),
        ("missing content", lambda _, b: b["lender"]["messages"].pop("lender.hero.heading")),
        (
            "missing rule field",
            lambda c, _: c["eligibility"]["rules"][0].update(fieldId="doesNotExist"),
        ),
        (
            "duplicate field IDs",
            lambda c, _: c["application"]["sections"][0]["fields"].append(
                deepcopy(c["application"]["sections"][0]["fields"][0])
            ),
        ),
        (
            "product/form range drift",
            lambda c, _: c["products"][0]["amount"].update(maximum=600000),
        ),
        (
            "bad condition dependency",
            lambda c, _: c["application"]["sections"][1]["fields"][1]["visibleWhen"].update(
                fieldId="annualRevenue"
            ),
        ),
        (
            "weakened consent",
            lambda c, _: c["application"]["sections"][3]["fields"][0].update(required=False),
        ),
        ("empty eligibility", lambda c, _: c["eligibility"].update(rules=[])),
        ("module mismatch", lambda c, _: c["appointments"].update(enabled=False)),
        ("catalog version drift", lambda _, b: b["lender"].update(bundleVersion="unpublished-2")),
        (
            "tenant overwrites platform copy",
            lambda _, b: b["lender"]["messages"].update(
                {"platform.builder.publish": "Bypass review"}
            ),
        ),
        (
            "missing interpolation parameter",
            lambda _, b: b["lender"]["messages"].update(
                {"lender.application.confirmation": "Received."}
            ),
        ),
        (
            "unsafe notice URL",
            lambda c, _: c["application"]["sections"][3]["fields"][0].update(
                noticeUrl="javascript:alert(1)"
            ),
        ),
    ]
    for name, mutate in cases:
        changed_config, changed_catalogs = deepcopy(config), deepcopy(catalogs)
        mutate(changed_config, changed_catalogs)
        if not validate(changed_config, changed_catalogs, validator):
            raise AssertionError(f"invalid fixture accepted: {name}")

    changed_config, changed_catalogs = deepcopy(config), deepcopy(catalogs)
    changed_config["application"]["sections"][1]["fields"].append(
        {
            "id": "employeeCount",
            "type": "number",
            "required": False,
            "labelKey": "lender.form.employeeCount.label",
            "errorKey": "lender.form.employeeCount.error",
            "minimum": 0,
            "maximum": 10000,
            "unit": "count",
        }
    )
    changed_catalogs["lender"]["messages"].update(
        {
            "lender.form.employeeCount.label": "Number of employees",
            "lender.form.employeeCount.error": "Enter a whole number within the allowed range.",
        }
    )
    errors = validate(changed_config, changed_catalogs, validator)
    if errors:
        raise AssertionError(f"valid config-only custom question rejected: {errors}")
    reordered = deepcopy(config)
    hours = reordered["appointments"]["officeHours"]
    reordered["appointments"]["officeHours"] = {"end": hours["end"], "start": hours["start"]}
    errors = validate(reordered, catalogs, validator)
    if errors:
        raise AssertionError(f"JSON property order changed meaning: {errors}")
    return len(cases) + 2


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=ROOT / "examples/lender.example.json")
    parser.add_argument(
        "--platform-content", type=Path, default=ROOT / "examples/content/platform.en-IN.json"
    )
    parser.add_argument(
        "--lender-content", type=Path, default=ROOT / "examples/content/lender-demo.en-IN.json"
    )
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    try:
        schema = load_json(SCHEMA_PATH)
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema, format_checker=FormatChecker())
        config = load_json(args.config)
        catalogs = {
            "platform": load_json(args.platform_content),
            "lender": load_json(args.lender_content),
        }
        errors = validate(config, catalogs, validator)
        if errors:
            print("INVALID\n" + "\n".join(f"- {error}" for error in errors))
            return 1
        print("VALID: lender configuration, catalogs, references, and semantic checks")
        if args.self_test:
            count = run_self_tests(config, catalogs, validator)
            print(f"PASS: {count} contract scenarios (15 invalid, 2 valid variations)")
        return 0
    except (OSError, ValueError) as error:
        print(f"INVALID: {error}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

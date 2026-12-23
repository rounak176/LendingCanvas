# Configuration v1

## Files and ownership

| File | Purpose |
| --- | --- |
| `contracts/lender-config.schema.json` | Canonical JSON Schema 2020-12; closed properties and allowlisted capabilities. |
| `examples/lender.example.json` | Complete editable payload for a fictional business-loan lender. |
| `examples/content/platform.en-IN.json` | Shared UI, errors, status labels, chat responses, notifications, accessibility text. |
| `examples/content/lender-demo.en-IN.json` | Lender-specific website, form questions, eligibility messages, policy copy. |
| `examples/content-source.example.json` | Trusted app setting for bundled catalogs; future HTTP provider example. Not tenant configuration. |
| `scripts/validate_contract.py` | Schema and semantic checks for this planning contract. |

Server envelope (outside editable payload): `organization_id`, `config_id`, `revision`, `schema_version`, `content_revision`, `created_by`, timestamps, publication ID, verification state, review records, policy decisions. The tenant config cannot choose these values, roles, webhook destinations, or model tools.

## Configurable surfaces

| Path | Supported v1 configuration |
| --- | --- |
| `site` | Slug and demo marker; server reserves the slug and controls public routing. Demo payloads cannot publish. |
| `branding` | Legal/display name as data, asset identifier, allowlisted theme tokens, business email. |
| `content` | Locale and exact bundle version. Server resolves actual catalog revisions/ownership. |
| `products` | Exactly one business-loan intake product; whole-INR bounds and keyed descriptions. |
| `website.navigation` | Registered section anchors and keyed link labels. |
| `website.sections` | Ordered hero, product grid, process, FAQ, contact, disclosures. |
| `application` | Fixed four-step flow; registered fields and validation; keyed labels/help/errors. |
| `eligibility` | Conjunction of numeric `gte`/`lte` rules over unconditional numeric fields. Fixed preliminary outcomes. |
| `dashboard` | Registered queue columns, filters, metrics, detail sections, actions; never permissions. |
| `appointments` | Enable/disable preferred-time requests; office days/hours, lead time, duration, timezone. |
| `notifications` | Enable/disable allowlisted event subscriptions with fixed template IDs. Recipients and destinations are server-derived. |

Section registry: `hero`, `product_grid`, `process`, `faq`, `contact`, `disclosures`. Each appears exactly once in v1; reorderable except disclosures must remain last. Hero supports one CTA to the application. A key lookup never chooses code to execute.

Field registry: `text`, `email`, `phone`, `number`, `currency`, `select`, `textarea`, `consent`. These are composed from small React field components; Python mirrors validation semantics, not frontend implementation. Additional questions with unique stable field IDs can be added through configuration using these existing input types. Changing copy, option labels, order within a step, bounded numeric thresholds, visibility, and required flags is config-driven within platform invariants. System fields/consent cannot be removed or weakened. A new input capability, such as a credit-report lookup or document uploader, requires code and a contract extension.

Dashboard registry:

- Columns: `reference`, `applicant_name`, `requested_amount`, `status`, `screening_result`, `created_at`.
- Filters: `status`, `screening_result`, `created_at`.
- Metrics: `total_applications`, `pending_review`, `requested_amount_total`.
- Detail sections: `answers`, `screening`, `notes`, `history`, `appointments`.
- Actions: `request_information`, `add_note`, `change_status`, `schedule_meeting`.

Each registry ID maps to a built-in platform content key. New metric queries, status transitions, integrations, or components require code and a compatible contract release. Hiding a field/action never changes API authorization or data retention.

## Content rules

Each catalog has `locale`, `bundleVersion`, and flat `messages`. Every authored UI string has a stable namespaced key. Examples use `*Key` properties so references are explicit. Preserve placeholders and their types when editing text; use named placeholders such as `{reference}`. Do not concatenate fragments to construct sentences. Future pluralization can use a declared message-format contract; v1 uses simple named interpolation only. Render numeric ranges/length constraints from the field/product values through shared keyed templates; render screening thresholds from rule values. Do not duplicate changeable thresholds inside prose, where a configuration update would leave stale text.

Combine platform and tenant catalogs only when locale/version match. Tenant editing and chat can write only `lender.*`. Platform copy contains statuses and actions but does not establish permissions. The validator checks config references and registry-implied platform keys; the eventual frontend also needs a CI check for catalog references used in code.

The example bundle is `demo-1`. Catalog version and configuration schema version are separate. Publication pins exact content hashes so a remote mutable URL cannot change live disclosure text. Required legal text must be reviewed for the actual lender; placeholder `.example` links and `demoOnly: true` prohibit public publication.

## Form semantics

- Required fields must be present and valid on submission. Drafts may be incomplete. Server checks every field; browser validation is only feedback.
- Numeric inputs are integers: years are whole completed years; revenue/amount are whole INR. Future currency precision changes require explicit units/versioning.
- `requestedAmount` bounds equal product bounds. Exactly one consent checkbox has `mustBeTrue: true`, no preset answer, and no visibility condition.
- In the example, `registrationNumber` is visible for `businessType == private_limited`; it is required only when visible. Hidden values are removed from the submission and never evaluated or retained as current answers.
- Conditions may reference only earlier unconditional select fields and registered option values. No nested conditions or cycles in v1.
- System fields (`fullName`, `email`, `mobile`, `city`, `businessType`, `yearsOperating`, `annualRevenue`, `requestedAmount`, `purpose`, `processingConsent`) retain their type/step/required invariants. Added custom fields may be conditional under the same earlier-select rule. The applicant email must match the verified borrower identity at submission.
- Options store machine values and display keyed labels. Unknown option values fail validation.
- Do not evaluate arbitrary regex, code, SQL, templates, or expression strings from configuration. Email/phone validation uses registered server/browser validators, including an agreed India phone normalization policy.
- Save submitted answers and consent with schema/config/content revision, notice key/version/hash, timestamp, and authenticated borrower ID. New published schemas apply to new applications. Existing drafts stay pinned; if their publication is retired, require an explicit restart/migration with reconsent before submission.

## Screening semantics

Evaluate against normalized validated answers with decimal/integer semantics; do not use LLM judgment. All rules must pass for `meets_initial_criteria`. Any failure or missing input results in `manual_review`, with staff-only reason keys. Zero rules is invalid. Rule input must be an unconditional number/currency field; duplicate IDs and unsupported operators fail. Changing rules does not rescreen old applications silently. A deliberate rescreen records a new result/version and preserves the old one.

## Validation and publication

1. Parse bounded JSON and validate the exact supported schema version, with unknown properties rejected.
2. Validate semantic references, unique IDs, field types/visibility, product bounds, dashboard/module consistency, content keys, and locale/version compatibility.
3. Apply platform policy: actor membership, tenant ownership, approved verification, reviewed disclosures, real contacts, trusted asset references, and evidence requirements.
4. Use optimistic concurrency (`If-Match` / expected revision). Create a new immutable draft revision; never overwrite silently.
5. Publication rechecks current policy in one transaction, pins the config/content manifest, activates the slug, and writes audit/outbox events. Return a conflict if config or review changed while publishing.

The provided validator implements steps 1–2 for the example and a small invalid-fixture suite. It does not implement identity, transactions, submission validation, actual screening, link/asset verification, publication policy, or remote fetching. These are explicit implementation tasks.

Use a public projection of a publication for borrower pages: website/branding/product/form/public content and appointment availability policy. Exclude internal rules, dashboard preferences, private review state, and internal content. Unknown schema versions must fail closed; do not render a partial site with ignored capabilities.

Schema compatibility: v1 payloads declare `1.0.0`. Additive future capabilities require capability negotiation and a new schema release; incompatible meaning/field changes require a new major version and explicit migration. Do not rewrite historical snapshots.

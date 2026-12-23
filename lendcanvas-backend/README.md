# LendCanvas backend

Independent Python repository: FastAPI API, Gemini-powered LangGraph configuration chat, and separate worker entry points. Python 3.13 is selected in `.python-version`; `uv.lock` pins dependencies.

## Setup and API

The local `.venv` is prepared. For a fresh checkout, install uv and run `uv sync --frozen`. Optional `.env` can use the non-secret defaults in `.env.example`.

```sh
.venv/bin/lendcanvas-api
```

API binds to 127.0.0.1:8000. CORS allows the configured web origin (default http://localhost:5173).

- `GET /healthz`: process liveness; explicitly reports storage is not connected.
- `GET /v1/contracts/lender-config`: canonical JSON Schema.
- `GET /v1/demo/configuration`: validated synthetic config/catalogs, not real tenant data.
- `/docs`: generated API documentation.

Set `LENDCANVAS_ENABLE_DEMO=false` to remove demo routes. Selecting production with demo enabled fails startup. There are no write or authenticated production endpoints.

The chat panel additionally calls two **synthetic-only** endpoints:

- `POST /v1/demo/chat/messages`: Gemini structured intent extraction through LangGraph; accepts bounded recent conversation and returns a validated proposal or conversational clarification.
- `POST /v1/demo/chat/apply`: accepts a closed typed operation, checks the original configuration hash, revalidates, and returns a candidate configuration. Name commands atomically persist a local name reservation; other configuration changes remain stateless. Nothing is published.

Both routes require `demoOnly: true`, are absent when demo mode is disabled, and cannot alter verification, membership, publication state, or arbitrary config paths. Appointment toggles update dependent dashboard capabilities/subscriptions; amount changes update the product and form together. The web app must explicitly confirm the proposal before using the returned candidate in its session. These endpoints have no authentication and must never be adapted into production tenant endpoints without the planned identity, authorization, and persistence layer.

## Google AI Studio / Gemini

Set `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) in ignored backend `.env`/`.env.local` and restart the API. Settings keep the key as a masked `SecretStr`; the adapter only passes its value to the official `google-genai` client. No key is returned in API status, prompts, logs, or the browser bundle. No OpenAI integration is used.

The current default is `gemini-3.1-flash-lite`, configurable with `LENDCANVAS_GEMINI_MODEL`. Provider calls have a configurable bounded timeout, one attempt, a constrained output budget, and a closed JSON schema. Unknown or malformed output fails closed. Missing credentials, authentication/model errors, rate limits, and provider outages return stable content keys; no provider error bodies are exposed and no regex fallback occurs.

`chat/graph.py` wires an intent node to fixed proposal nodes. `chat/intent/models.py` defines the only allowed extractions. `resources/prompts/configuration-intent.v1.txt` is a versioned machine prompt. `infrastructure/gemini_intent.py` sends only a setup summary plus up to eight bounded recent turns. The model cannot select credentials, roles, arbitrary tools/config paths, or publication state. Candidate transformations, schema checks, name availability, and explicit confirmation remain deterministic. Model prose is returned only for help/clarification/unsupported requests; successful proposals and authoritative outcomes use catalog keys.

Natural-language interpretation currently covers site names, the two registered palettes, maximum request amounts, and appointment toggles. Missing details or compound requests clarify before any operation. Other feature requests are recognized as unsupported until their domain handlers exist. Recent chat is request-scoped, not durable memory.

References: [Google Gen AI Python SDK](https://googleapis.github.io/python-genai/), [structured outputs](https://ai.google.dev/gemini-api/docs/structured-output), [AI Studio API keys](https://ai.google.dev/gemini-api/docs/api-key).

## Name collision prevention

`Name my website Acme Credit` proposes a display name plus canonical `acme-credit` slug. Existing/reserved names return `platform.siteName.taken`. Confirmation checks again using a unique database key; simultaneous confirmations produce one winner and HTTP 409 for the other. A failed rename rolls back without releasing the prior name. Legal names are unchanged.

- `POST /v1/demo/site-names/session`: mint/resume an opaque local-demo capability. Store only its hash in the registry; no client-provided customer ID controls ownership.
- `GET /v1/demo/site-names/availability?name=...`: normalized availability; never returns another session's identity.
- `X-LendCanvas-Demo-Session`: identifies the name's owner for demo requests. The configuration endpoint restores only that owner's reserved display name/slug.

The SQLite adapter lives behind `NameRepository` and persists in ignored `.local/site-names.sqlite3`; set `LENDCANVAS_DEMO_NAME_DB` to change the local file. Operator-reserved slugs live in `resources/reserved-site-names.json`. These routes exist only in demo mode. The capability is not production authentication. The production implementation must use verified tenant identity and a unique canonical slug constraint in the single shared Supabase/Postgres database, rather than separate local files.

## Workers

```sh
.venv/bin/lendcanvas-chat --intent help
.venv/bin/lendcanvas-chat --intent questions
```

These legacy CLI commands run the explicit-intent development harness; they are separate from the Gemini-powered HTTP chat. They do not perform live interpretation or modify data. Durable jobs/checkpoints for a production worker are still unconnected.

`lendcanvas-delivery` reserves a separate delivery-process boundary and intentionally exits with code 2 and `not_configured`. It is not a working n8n consumer. Neither worker is ready for durable deployment.

## Code ownership

- `api/`: thin HTTP routers and settings.
- `domains/configurations/`: contract validation and synthetic resource service.
- `domains/site_names/`: canonical name normalization, uniqueness rules, repository protocol.
- `chat/`: typed state, intent registry, graph wiring, focused nodes.
- `chat/intent/`: provider protocol and schema-constrained natural-language decisions.
- `chat/demo/`: closed preview proposal models, deterministic transforms/nodes, and the legacy rule-based regression harness (not used for HTTP interpretation).
- `workers/`: independent process entry points.
- `infrastructure/`: Google Gemini adapter, local demo name registry, and future adapter boundary notes.
- `resources/contracts/`: canonical JSON Schema.
- `resources/examples/`: fictional lender config and keyed content catalogs.

Add tenancy, applications, verification, and appointments as implemented modules rather than empty placeholder files. Resolve trusted actor/tenant scope before production reads/writes. Model-generated config cannot control roles, verification, publishing authority, or webhook destinations.

## Contracts

```sh
.venv/bin/lendcanvas-validate --self-test
.venv/bin/python scripts/export_contracts.py
```

Export produces artifacts and a SHA-256 manifest in `artifacts/v1`. For a local sibling web checkout explicitly pass `--target ../lendcanvas-web/src/generated/contracts`; add `--check` to detect drift without modifying files. Independent deployments should use immutable artifact releases.

The validator covers schema, catalogs, references, invariants, and 17 scenarios. It is not application-answer validation, a screening engine, or production policy enforcement.

## Checks

```sh
.venv/bin/ruff check src tests scripts
.venv/bin/ruff format --check src tests scripts
.venv/bin/pytest -q
.venv/bin/lendcanvas-validate --self-test
```

Automated tests inject offline interpreters or mock Google's SDK; they never consume live quota. Gemini credentials are required for actual natural-language requests. Supabase is still unconnected. Keep secrets out of Git, catalogs, prompts, output, and browser bundles.

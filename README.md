# LendCanvas

App builder for lenders. LendCanvas provides configuration-driven lending intake with a React/TypeScript frontend and a Python backend. Each application has independent dependencies, entry points, and build commands; this GitHub repository packages them in separate folders.

| Folder | Responsibility |
| --- | --- |
| [lendcanvas-web](lendcanvas-web/README.md) | React, TypeScript, Vite; website/form/dashboard previews and keyed content loading. |
| [lendcanvas-backend](lendcanvas-backend/README.md) | Python, FastAPI, LangGraph; canonical contracts, synthetic fixture API, separate worker entry points. |
| [docs](docs/01-mvp-specification.md) | Planning baseline; current implementation paths are in each repository's README. |

## Run now

For a fresh checkout, install Node.js 22.12+ and Python 3.13 with uv, then install each application's dependencies:

```sh
cd lendcanvas-backend
uv sync --frozen
cp .env.example .env
cd ../lendcanvas-web
npm ci
cd ..
```

Add your Google AI Studio key to `lendcanvas-backend/.env` to enable chat. Use two terminals from the repository root:

```sh
cd lendcanvas-backend
.venv/bin/lendcanvas-api
```

```sh
cd lendcanvas-web
npm run dev -- --host localhost --strictPort
```

Open [the local workspace](http://localhost:5173/) and [API documentation](http://127.0.0.1:8000/docs). API binds to loopback. The web app requests and validates a synthetic configuration bundle from the API. With the API offline, it uses the bundled fixture and labels that mode. Malformed API data fails visibly.

Open `LendCanvas.code-workspace` in your editor to work with both applications.

## Current scope

- Chat is the default entry point, with Google AI Studio/Gemini natural-language interpretation and a live website/application/dashboard preview. Website naming, palettes, maximum loan amounts, and appointments are connected; changes require confirmation.
- Registered website sections, configuration-derived theme tokens, and keyed copy.
- A guided application with configured fields, conditional questions, a funding slider, amount presets, and required-answer progress; answers stay in component memory.
- Configured dashboard columns/metrics/tools, synthetic sample records, interactive pipeline/search/filter/sort controls, application snapshots, and disabled operational actions.
- FastAPI liveness, schema, and synthetic configuration endpoints.
- Python/LangGraph orchestration with fixed intent routes, bounded model extraction, and deterministic change validation.
- The Python/LangGraph graph asks Gemini for a structured intent, then routes to fixed Python handlers and validates the candidate configuration. Clarifying replies and contextual suggestion buttons use recent conversation context. Default starter options appear only before the first message. Name reservations persist locally; other changes reset on reload. Source fixtures never change.
- JSON Schema/semantic validation, generated TypeScript types, and contract-artifact hashes.

Authentication, real lender verification, publishing, application persistence, Supabase, durable chat jobs, and n8n delivery are not implemented. Use synthetic setup details only. The delivery command intentionally exits as `not_configured`; the example lender is `demoOnly: true`.

Try **Could we call this Banyan Finance?**, **Make the website feel more purple**, **Can we cap loans at seven and a half lakhs?**, or **I don’t want borrowers booking meetings**. Exact wording is not required. Missing details produce a clarifying question; a follow-up answer is interpreted using recent context. Unsupported features are explained, not fabricated.

The top bar includes **Reset preview**, which clears the current chat and preview state and, when connected, releases this browser's demo name reservation. Raw configuration JSON stays out of the user interface. Palette choices appear as color swatches on first load and when relevant to the chat. Application **Continue** buttons validate and advance through the steps; **Submit application** appears only on the final step and shows preview-only confirmation.

The **Product tour** demonstrates the creation flow with scroll-linked scenes, screenshots, and locally recorded GIFs. Pause controls and reduced-motion support are included.

## Google AI Studio connection

The backend uses the official `google-genai` SDK with structured JSON extraction. Set `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) in the backend's ignored `.env`/`.env.local`, then restart the API. `LENDCANVAS_GEMINI_MODEL` selects the model (default `gemini-3.1-flash-lite`); `LENDCANVAS_GEMINI_TIMEOUT_SECONDS` caps each provider request. The active key is server-only and never sent to the web app.

Each message sends the latest request, up to eight recent chat turns, and a minimal setup summary to Gemini. Proofs, borrower answers, private notes, tokens, and full configurations are not included. Generated conversational prose is ephemeral; authored UI/site copy remains keyed JSON. Provider errors are sanitized and shown explicitly. There is no automatic fallback to the old exact-command parser.

## Public site names

Website names map to unique public URL slugs. Case, spacing, and punctuation variants such as `Acme Credit`, `ACME-CREDIT`, and `Acme.Credit` share `acme-credit`. Availability is checked before a proposal; confirmation atomically claims the name. A competing customer sees **This name is already taken. Please choose another name.** Legal entity names are not changed or used as unique identifiers.

The current demo uses `.local/site-names.sqlite3` in the backend with a database unique constraint, so competing requests and API restarts cannot bypass a claim. The browser retains a server-issued demo capability, and its reserved name is restored after reload. Other configuration changes still reset. A successful rename releases the previous name; a failed rename preserves it. Demo tokens own only this local reservation, not a real customer account.

For production, implement the `NameRepository` boundary using the shared Supabase/Postgres database and verified tenant identity. SQLite is only the local demo adapter; it does not provide uniqueness across separate deployments with different database files. Required platform names and the example lender's names are reserved in backend operator configuration.

## Edit configuration/content

Canonical files live in `lendcanvas-backend/src/lendcanvas/resources/`. All authored UI copy is keyed in the JSON catalogs. After changes:

```sh
cd lendcanvas-backend
.venv/bin/lendcanvas-validate --self-test
.venv/bin/python scripts/export_contracts.py --target ../lendcanvas-web/src/generated/contracts
cd ../lendcanvas-web
npm run contracts:types
npm run build
```

The explicit export is a local development handoff. Independent releases should distribute immutable versioned artifacts, not import sibling source. Do not edit web `src/generated/` by hand. Future content hosting implements `ContentProvider`; UI components continue using `t(key, params)`.

## Checks and next work

`make check` runs backend lint/tests, contract validation/drift checks, and web progress tests/typecheck/lint/format/build. Each application also documents independent checks. Lockfiles are included for reproducible installs.

Next: tenant identity, authorization, Python persistence, and authenticated draft editing. Verification and public publishing remain server-owned. Extend the registered intents/operations as additional features are implemented.

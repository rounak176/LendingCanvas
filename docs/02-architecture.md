# Architecture and repository boundaries

## Two independent repositories

| Repository | Owns | Must not own |
| --- | --- | --- |
| `lendcanvas-web` | React/TypeScript screens, registered UI components, form renderer, content provider, generated API types, frontend contract validation. | LLM credentials, eligibility authority, verification approval, publishing authorization, database migrations. |
| `lendcanvas-backend` | Python API, Python LangGraph worker, domain services, persistence adapters, schema releases, migrations, outbox delivery, authorization. | TSX, browser layouts, duplicate manually maintained TypeScript business rules. |

Each repository has its own dependency lock, CI, tests, environment, and deployment. No web/backend source imports across repositories. Use versioned HTTPS APIs and released JSON Schema/OpenAPI artifacts. Contract v1 starts in this workspace; move ownership to backend `contracts/` when creating the implementation repositories. Web pins an exact contract release and generates TypeScript types; backend uses strict Pydantic boundary models and validates against the same released JSON Schema. CI detects drift between those representations. API compatibility and configuration compatibility are versioned separately.

## Backend workloads and boundaries

1. **API process — FastAPI:** verified identity, tenant scope, rate limits, input validation, domain commands, borrower/lender/reviewer endpoints, authenticated chat-job submission and SSE event delivery.
2. **Chat worker process — LangGraph:** bounded intent routing, structured proposals, clarification, persistent graph checkpoints. Receives trusted actor/tenant scope; calls authorized domain services. Runs independently from HTTP workers.
3. **Delivery worker process:** claims durable chat jobs and/or outbox events with separate queues/handlers; delivers signed n8n webhooks, retries with backoff, records failures. It can initially share a worker image with the chat process but has its own entry point and workload limits.

The backend repository is a code distribution boundary, not a single giant process. API and workers are independently deployable. Domain modules have explicit service interfaces; only owning modules write their tables. Avoid service-per-table deployments before a need exists. If teams later split a domain into another service, its API and event boundary already exist.

## Proposed source layout

```text
lendcanvas-web/
  src/
    app/                         # routing/composition only
    features/
      builder/                   # chat, settings, preview
      public-site/sections/      # one component per registered section
      applications/fields/       # one component per supported input
      dashboard/                 # queue, filters, metrics, details
      verification/              # uploads and review views
    shared/
      ui/                        # accessible primitives, no domain decisions
      config/                    # schema loader, registries, capability checks
      content/                   # t(), provider interface, bundled/http adapters
      api/                       # generated types + transport
    content/en-IN.json           # shared product copy
  fixtures/                      # synthetic lender config and content
  contracts/                     # pinned release artifacts, not independently edited

lendcanvas-backend/
  src/lendcanvas/
    api/routers/                 # small HTTP adapters per domain
    domains/
      tenancy/                   # membership and scope
      verification/              # lender proof review and suspension
      configurations/            # validation, revisions, content, publication
      applications/              # submission, screening, statuses, notes
      appointments/              # requests and confirmations
      notifications/             # subscriptions, outbox, template resolution
    chat/
      graph.py                   # wiring only
      state.py                   # typed state
      nodes/                     # one focused node per operation
      intents/                   # handler registry
      prompts/                   # versioned machine instructions
    workers/                     # chat and delivery entry points
    infrastructure/              # DB, storage, LLM, n8n adapters
    content/en-IN.json           # API error and deterministic chat copy
  contracts/                     # canonical schema and released API artifacts
  migrations/                    # backend owns all database changes
  tests/                         # domain, auth, contract, graph, integration
```

Do not create a generic `utils.py` or a single giant renderer/service. HTTP handlers validate transport and call services; services enforce domain behavior; repositories handle queries. Separate components when they have a coherent responsibility, not merely to increase file count.

## Data ownership

| Domain | Proposed records |
| --- | --- |
| Tenancy | organizations, memberships, verified auth identities |
| Verification | verification_cases, verification_documents, review_events |
| Configuration | draft_revisions, content_revisions, publications, slug_reservations |
| Applications | applications, answer_revisions, screening_results, internal_notes, information_requests, consent_records |
| Appointments | appointment_requests, confirmations |
| Chat | chat_threads, chat_jobs, proposals, LangGraph checkpoints |
| Delivery/audit | outbox_events, delivery_attempts, audit_events |

Every business record has server-resolved organization scope; borrower records also identify the authenticated owner. Applications reference immutable publication/config/content revisions. Keep structured answers as typed JSONB with stable field IDs; index queue fields (organization, status, amount, creation time). Do not treat labels or translated strings as data identifiers.

Postgres is the system of record. LangGraph checkpoints are resumable working state, not authoritative tenant configuration or verification. Keep graph state/checkpoint tables in a private schema and scope access through the backend. Do not send borrower answers or lender proofs into configuration chat.

Enable Supabase RLS for exposed tables and private Storage policies for verification documents. A backend privileged connection can bypass RLS, so each repository operation must still receive and enforce trusted organization/actor scope. Keep privileged credentials out of the web app. Restrict platform reviewers to verification records unless audited support access is explicitly granted.

References: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage access](https://supabase.com/docs/guides/storage/security/access-control), [FastAPI modular routers](https://fastapi.tiangolo.com/tutorial/bigger-applications/).

## HTTP boundary to implement

| Command/read | Responsibility |
| --- | --- |
| `GET /v1/public/sites/{slug}` | Return an allowlisted public publication projection and its pinned content; never dashboard config, rules, private preview data, or internal notes. |
| `GET /v1/organizations/{id}/configuration` | Authorized draft envelope with revision and ETag. |
| `PATCH /v1/organizations/{id}/configuration` | Typed edits plus `If-Match`; validate and create a revision. |
| `POST /v1/organizations/{id}/chat/messages` | Enqueue a scoped chat job; return job/thread IDs; stream only allowlisted events through an authenticated route. |
| `POST /v1/chat/proposals/{id}/confirm` | Confirm a server-stored proposal bound to actor, tenant, and base revision. |
| `POST /v1/organizations/{id}/publications` | Separate authorized publication command; idempotency key, expected revision, fresh verification checks. |
| `POST /v1/sites/{slug}/applications` | Owning authenticated borrower; server resolves tenant/publication; validates answers, records consent, screens, commits application + outbox. |
| `GET /v1/me/applications/{id}` | Borrower-safe projection after ownership check. |
| `GET /v1/organizations/{id}/applications` | Authorized staff queue, filters, pagination. |
| `POST /v1/applications/{id}/transitions` | Authorize staff/borrower, check allowed current-state transition and expected revision, commit audit + event. |

Endpoint list is a boundary proposal, not a finished OpenAPI implementation. Similar narrow commands handle verification, notes, information requests, and appointments. CORS uses explicit web origins. Preview tokens, if introduced later, must be short-lived and bound to a tenant/revision; v1 previews require login.

## Content ownership and future hosting

The logical catalog combines `platform.*` keys (product-owned) and `lender.*` keys (tenant-owned). They may ship from separate repositories/artifacts; never allow lender overrides of `platform.*`. Backend error envelopes contain `messageKey` and typed interpolation parameters. Frontend displays them through its content provider. Scheduled notifications resolve pinned templates in the worker. Machine prompts are separately versioned instructions, not end-user copy.

Initially, JSON files live in their owning repository. The sample catalogs in this workspace demonstrate the combined vocabulary. Tenant edits create versioned content revisions, just like configuration revisions. At publication, an immutable manifest binds configuration revision, tenant-content revision, platform-catalog release, locale, and hashes. A shared platform text update does not silently rewrite published consent.

`ContentProvider.load(scope, locale, version)` has bundled and HTTP implementations. Frontend renderers only use `t(key, params)`, never fetch URLs directly. Future hosting is selected by trusted environment configuration; tenant JSON never supplies an arbitrary fetch URL. Use explicit origin allowlists, content hashes, immutable versioned paths, ETags, schema validation, size/time limits, and a pinned validated fallback. A fallback may use the exact same version from cache/bundle, never silently newer policy text. Missing consent/privacy content blocks submission/publication; missing ordinary draft copy shows a keyed preview error.

Use plain text and typed interpolation; escape values. No raw HTML, executable expressions, external scripts, or URLs inside translated sentences. Links and components are composed from typed configuration plus separately keyed labels. Legal names, email addresses, IDs, and submitted answers are data values, not translated prose. LLM clarification may be generated live, but deterministic messages and authored copy come from catalogs; generated lender text must become a reviewed `lender.*` content entry before publication.

## n8n boundary

Application/appointment transaction writes an outbox event with unique event ID. Worker delivers a signed webhook using server-held integration settings; n8n must deduplicate by event ID and validate the signature. Include references/minimal necessary data, not full proofs or application payloads. Delivery failure never rolls back an already accepted application. Retries are bounded, failed deliveries are visible, and replay is audited. n8n callbacks use authenticated APIs and cannot directly mutate status or verification tables.

Reference: [n8n error workflows](https://docs.n8n.io/flow-logic/error-handling/).

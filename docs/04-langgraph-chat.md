# Python and LangGraph chat design

## Purpose

Turn lender requests into validated draft configuration/content changes. Chat does not read borrower data, approve lenders, generate arbitrary application code, change permissions, or autonomously publish.

The LLM chooses a constrained intent and extracts structured values. Python conditional edges select only registered routes. Classification itself is probabilistic; deterministic routing means a validated intent maps to a fixed node and fixed permitted operations. Low confidence, unsupported requests, and ambiguous multi-intent requests go to clarification.

## Fixed graph

| Node | Responsibility | Next step |
| --- | --- | --- |
| `load_context` | Load authorized tenant draft, content, capabilities, revision, actor and scoped thread. | `classify_intent` |
| `classify_intent` | Structured output from the fixed intent enum; no dynamic tool/node names. | Registered handler or `clarify` |
| `business` | Extract display/contact edits; flag identity changes for review. | `validate_proposal` |
| `branding` | Select permitted tokens and asset IDs. | `validate_proposal` |
| `products` | Edit the single supported product and range. | `validate_proposal` |
| `questions` | Edit permitted fields/options/visibility within v1 invariants. | `validate_proposal` |
| `eligibility` | Extract numeric screening rules and reason content. | `validate_proposal` |
| `content` | Propose new/updated `lender.*` catalog entries. | `validate_proposal` |
| `dashboard` | Select registered presentation options. | `validate_proposal` |
| `appointments` | Edit preferred-time request policy. | `validate_proposal` |
| `notifications` | Toggle supported subscriptions. | `validate_proposal` |
| `preview_publish` | Return a preview route or structured publication checklist/action. | `respond` |
| `help` | Explain supported capabilities through keyed content. | `respond` |
| `clarify` | Ask one bounded question; wait for a follow-up. | End turn; re-enter with authorized context |
| `validate_proposal` | Allowlisted typed edits, merged-schema validation, semantic checks, content validation. | `present_proposal` or bounded repair/clarification |
| `present_proposal` | Store proposal, show exact diff/content changes; interrupt for accept/reject. | `commit_draft` on valid confirmation |
| `commit_draft` | Reauthorize actor; compare base revision; atomically commit configuration and content; audit. | `respond` |
| `respond` | Keyed deterministic confirmation and typed preview/action events. | End |

Handlers are small Python functions. `graph.py` only wires them with `StateGraph` and conditional edges. A registry defines intent → handler → allowed editable paths. This registry is reviewed backend code/config shipped by operators; a tenant cannot upload a new graph or change the route map.

## Typed state

State includes conversation/thread ID, trusted organization/actor scope, message references, contract version, loaded draft revision, content revision, intent/confidence, proposed typed edits, validation error codes, proposal ID, and confirmation status. Trusted scope comes from authenticated request context and database ownership, never message text or model output. Do not serialize credentials/proofs/borrower records into graph state.

Use Pydantic for request/proposal/LLM-output validation and a typed LangGraph state. Domain configuration/content revisions remain authoritative in application tables. Use persistent Postgres checkpoints for resumability and separate durable jobs for execution. Keep checkpoint schema private; choose retention/redaction intentionally. Only allowlisted public events reach SSE clients; do not stream internal graph state or reasoning.

## Proposal and resume protocol

1. The client posts a message to its authenticated thread. API verifies thread ownership/tenant membership, creates a job, and queues work.
2. A handler produces typed commands such as `set_product_amount_range` or `set_lender_content`. It cannot emit arbitrary JSON Patch paths or server envelope fields.
3. Materialize a candidate config/content pair, validate it, and store the complete proposal with actor, tenant, base revisions, diff hash, expiry, and idempotency key.
4. `interrupt()` surfaces the proposal ID and structured diff. The UI uses keyed controls; confirmation is a separate authenticated API command.
5. Resume reloads that proposal, verifies owner/membership/expiry/base revisions, and accepts only a confirmation decision. A client cannot substitute the proposed config or `organization_id` in the resume payload.
6. Commit creates one revision and one audit entry transactionally. Replayed job/confirmation IDs return the existing result; retries do not duplicate revisions.
7. A stale revision returns a conflict and regenerates a proposal after rereading current state. Rejection discards the proposal without modifying the draft.

LangGraph resumes may re-execute code before an interrupt. Place mutation after confirmation in its own node and make effects idempotent. Never rely on graph checkpoint replay as a database transaction. Serialize commits per draft using revision checks; concurrent chat turns cannot silently overwrite each other.

Draft confirmation is separate from lender verification and public publication. A publish intent returns the checklist and a UI action; the publication endpoint independently performs all authorization/policy checks. Prompting “publish anyway” cannot change this behavior.

## Limits and errors

- Fixed intent enum; bounded input/output lengths, token budgets, graph steps, per-tenant concurrency, and timeout.
- At most one structured-output repair; remaining ambiguity becomes clarification.
- Process one domain intent at a time in v1. Explain when a compound request needs separate changes.
- Unsupported capabilities return a keyed message; no generated executable fallback.
- LLM/provider errors leave the draft unchanged and return a stable error code/key. Ordinary settings editing stays available.
- Deterministic authored responses, errors, CTA labels, and notifications use catalog keys. LLM-authored clarifications are ephemeral generated messages. Proposed persistent website text becomes keyed `lender.*` content and is reviewed with the diff.
- Version prompt files, route registry, schema, and model configuration. Pin implementation dependencies when scaffolding; this planning workspace does not select an LLM provider or need API credentials.

## Implementation checks

Verify intent-to-node routing and unknown-intent fallback; malformed proposals; missing content references; attempted privileged-field writes; unauthorized thread resumes; duplicate confirmations; stale drafts; worker restart during interruption; and publication without verified approval. Use synthetic messages/configs. No real borrower data is needed to test configuration chat.

## Official references

- [LangGraph Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api): shared state, nodes, conditional edges.
- [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence): checkpointers and durable graph state.
- [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts): pause/resume and re-execution/idempotency constraints.

This document specifies the intended graph; it does not claim a running LangGraph implementation.

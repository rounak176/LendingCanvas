# MVP specification

Status: proposed v1, 5 December 2026. Assumptions are explicit defaults for the first pilot, not facts about a participating lender.

## Product and first customer

A verified lender describes its business, configures a branded application website, previews it, and publishes a shareable URL. Borrowers submit applications; lender staff review requests and arrange follow-up.

Initial segment: a small Indian NBFC offering one unsecured business-loan intake product. One template, INR, English (`en-IN`), India timezone. Support for state-licensed moneylenders, multiple products, other jurisdictions, and languages follows a separate requirements review.

Pilot workflow: manual application review and appointment requests. The platform does not approve credit, disburse money, collect repayments, calculate binding offers, pull credit reports, or perform borrower KYC in v1. Preliminary screening uses self-declared information and is not approval.

The example lender is fictional and has no verified lending authorization. Example thresholds, content, and policies are demonstration material. Do not publish it as a real lender.

## Roles and access

| Role | Allowed access |
| --- | --- |
| Platform reviewer | Review lender evidence, request corrections, approve/suspend a lender, access verification audit records. No default borrower-record access; exceptional support access is explicit and audited. |
| Lender owner | Manage its draft/content, invite reviewers, upload verification evidence, publish when eligible, manage its own applications. |
| Lender reviewer | Review its organization's applications, add internal notes, request information, arrange appointments, change allowed statuses. Cannot publish or manage membership. |
| Borrower | Authenticate and manage only their own applications and appointment requests for a lender. Cannot view internal notes or other applicants. |
| Public visitor | Read a published website and product information. No application or document access. |

Membership and roles are trusted server records. Hiding a button or a configurable dashboard action is not authorization.

## Screens and exact v1 support

| Surface | Supported behavior |
| --- | --- |
| Lender onboarding | Account creation, organization details, evidence upload, review status, correction requests. |
| Configuration workspace | Fixed-intent chat; ordinary settings forms; content editor; change summary; draft version; private authenticated preview. |
| Public website | Navigation, hero, one product card, process steps, FAQs, contact information, mandatory disclosures. One responsive template. |
| Borrower authentication | Email verification/login through Supabase Auth. Contact mobile is an application field, not proof of phone ownership. |
| Application form | Applicant, business, requested loan, and consent steps; required/type/range validation; select options; one-level conditional fields; save draft; submit once with idempotency. |
| Borrower status | Application reference, requested amount, public status, information requests, appointment request/confirmation. Internal notes and screening reasons stay private. |
| Lender dashboard | Tenant-scoped queue, search by reference/name, fixed filters, configurable registered columns and metrics, application detail, notes, follow-up, status changes. |
| Appointments | Preferred date/time request in `Asia/Kolkata`; lender confirms or proposes a new time. No live calendar integration or guaranteed slot reservation. |
| Platform review | Evidence list, manual review checklist, review history, approval/correction/suspension actions, publication history. |

The schema/example define selectable website sections, form fields, preliminary rules, dashboard preferences, appointment policy, and notification subscriptions. Onboarding/review UI and authorization follow fixed platform policy, not lender-generated layout.

## Example form

| Step | Fields |
| --- | --- |
| Applicant | Full name, email, mobile, city. |
| Business | Business type, registration number for a private limited company, years operating, annual revenue in whole INR. |
| Loan | Requested amount in whole INR, purpose. |
| Consent | A required, initially unchecked processing-consent checkbox; link to the versioned privacy notice; explicit statement that submission is not approval. |

Example product: business-loan requests from INR 50,000 to INR 500,000. No pricing, APR, interest, repayment quote, or promised offer is generated. Example screening: at least one operating year and INR 600,000 annual revenue. Both rules passing produces `meets_initial_criteria`; a failed rule produces `manual_review`. Missing/invalid required input prevents submission. Legacy records with missing screening inputs go to `manual_review`. Record rule results for staff, never silently reject a borrower through the LLM.

Borrower uploads are deferred until lender-specific data minimization, storage, and retention have been approved. Lender verification evidence uses a separate private flow. Information requests use structured text responses in v1.

## Fixed application lifecycle

`draft` belongs to the borrower. Submission produces `submitted`; staff can move it to `under_review`, `needs_information`, or `closed` through the following transitions.

| Current status | Allowed next statuses | Actor |
| --- | --- | --- |
| draft | submitted | Owning borrower |
| submitted | under_review, closed | Lender staff |
| under_review | needs_information, closed | Lender staff |
| needs_information | under_review | Borrower after an answer, or lender staff |
| needs_information | closed | Lender staff |
| closed | None in v1 | — |

Appointments have separate `requested`, `confirmed`, `cancelled`, and `completed` statuses. Application `closed` means intake is closed and is not a credit sanction or rejection. Public status labels are mapped by the platform; staff notes and internal audit reasons never appear in borrower responses.

## Lender verification and publication

Verification states: `not_submitted`, `in_review`, `changes_requested`, `approved`, `suspended`. Review organization identity, applicable RBI registration/authorization, authorized representative, official contacts, required disclosures, and lender-specific data-handling arrangements. The final evidence checklist must be approved for the chosen lender category before a real pilot.

An owner may preview with synthetic data before approval. A server-side publish transaction checks current membership, approved verification, completed policy checks, valid configuration, complete content, and expected draft revision. It pins immutable configuration and content versions. Material changes to identity/disclosures require renewed review; the lender cannot bypass this through chat or JSON edits. Suspension blocks new public applications and public availability, with cache invalidation; existing borrowers retain a controlled status/support route.

Use `/l/{slug}` on the platform domain first. Reserve slugs uniquely; custom domains and subdomains are deferred.

## Pilot acceptance criteria

1. A lender edits text, section order, form questions, permitted rule thresholds, and dashboard preferences without editing application source.
2. The exact same validated configuration drives settings, preview, public rendering, submission validation, and staff display.
3. Unapproved lenders cannot publish or receive public applications, even through direct API calls.
4. A borrower completes the example form; staff sees the amount, answers, screening result, and configuration version; another tenant cannot access them.
5. An unrecognized component, missing content key, invalid rule reference, prohibited field, or injected approval flag is rejected with a stable keyed error.
6. Draft edits and newer content do not alter the published website or historical consent text until explicitly republished.
7. Application submission and notification delivery are idempotent; an n8n outage does not lose an application.
8. Changing a JSON sentence changes the rendered copy through the content provider; no sentence replacement in TSX/Python is required.
9. Unauthorized chat-thread resume, stale configuration updates, and replayed publication requests fail safely.

## India launch gate

Assess the platform's actual LSP/DLA role with the pilot lender and appropriate advisers. Customer acquisition can be within those definitions; calling the product a website builder does not resolve its role. Confirm permitted data categories, India storage/processing, consent withdrawal/retention, grievance/disclosure requirements, and relevant registrations/reporting before real borrower intake. Internal verification is not regulatory approval. Ensure the chosen infrastructure, backups, logs, LLM payloads, and n8n hosting fit those decisions.

Reference: [RBI NBFC Credit Facilities Directions, Chapter III, updated 15 July 2026](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12957). This is a product planning gate, not an exhaustive legal checklist.

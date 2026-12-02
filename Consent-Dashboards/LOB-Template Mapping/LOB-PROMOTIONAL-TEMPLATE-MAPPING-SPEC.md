# Promotional Template ↔ LOB Mapping — Product and Technical Specification

**Document ID:** PTM-LOB-V1  
**Version:** 1.0  
**Status:** Build-ready baseline  
**Date:** 28 July 2026  
**Owners:** Enterprise App, AI Platform, DLT Integrations  
**Approvers:** Product, Design, Consent OS Registrar, Security, DLT Integrations  
**Prototype reviewed:** `LOB-Template Mapping` application, including all mapping routes, review layouts, modals, empty states, filters, drag-and-drop, CSV upload, and upload history.

---

## 1. Executive summary

Enterprises must map every legacy promotional SMS template they intend to continue using to one approved, active Line of Business (LOB). The feature provides:

1. A dashboard showing the complete promotional-template inventory and mapping/approval status.
2. Manual single-template and multi-select mapping.
3. AI-generated mapping suggestions with confidence, rationale, alternatives, freshness, and review controls.
4. A two-stage approval path:
   - Consent OS Registrar review, unless an AI suggestion is accepted unchanged.
   - Registered DLT Registrar approval and mapping write.
5. Registrar bulk review, approve, and reject actions.
6. Versioned remapping after final approval, while preserving the last approved mapping until its replacement is approved.

Manual CSV bulk upload is explicitly excluded from this release even though it exists in the prototype.

The expensive-AI-refresh problem is solved through immutable suggestion snapshots, LOB/template revision hashes, cached embeddings, and event-driven delta refresh. Adding or editing a LOB does not trigger a full LLM run. The AI service cheaply evaluates the changed LOB against all still-eligible template embeddings and re-ranks only materially affected templates.

---

## 2. Problem statement

Legacy promotional templates have no reliable LOB association. Consent enforcement and downstream DLT registration require a deterministic template-to-LOB relationship. Enterprises need to understand what is already mapped, complete unmapped work, submit mappings for approval, and respond to rejections.

The system must also prevent:

- Suggestions generated from incomplete or outdated LOB catalogs from being treated as current.
- A template already under approval from being remapped or suggested again.
- Submission against a LOB or template that became inactive, blacklisted, edited, deleted, rejected, or otherwise ineligible.
- Duplicate approval requests caused by double-clicks, retries, webhooks, or concurrent users.
- An unapproved replacement from displacing the last effective approved mapping.

---

## 3. Objectives and success measures

### 3.1 Objectives

- Map all eligible legacy promotional templates to exactly one eligible LOB.
- Make status and next action unambiguous across enterprise and registrar experiences.
- Reduce manual mapping effort with explainable AI suggestions.
- Avoid full AI recomputation after routine LOB changes.
- Enforce two-stage approval and DLT-write integrity.
- Preserve append-only auditability for every mapping and approval transition.

### 3.2 Product success measures

- At least 95% of eligible legacy promotional templates reach final approved mapping before the migration deadline.
- At least 80% of AI suggestions are accepted unchanged.
- Fewer than 1% of submission attempts fail due to stale LOB/template state after the preflight check.
- Zero templates have more than one active approval request.
- Zero blacklisted/inactive templates or LOBs are written to DLT.
- Delta refresh reduces LLM-reranked templates by at least 80% versus a full rerun after a single LOB change.

### 3.3 Operational service levels

- Dashboard summary: p95 ≤ 2 seconds for up to 1,000,000 templates.
- Search/filter response: p95 ≤ 1.5 seconds.
- Manual draft mapping write: p95 ≤ 1 second.
- Submission preflight and request creation: p95 ≤ 3 seconds, excluding external registrar/DLT processing.
- AI job acknowledgement: ≤ 2 seconds.
- AI progress update lag: ≤ 5 seconds.
- Initial AI run: p95 ≤ 15 minutes for 1,000,000 templates; UI must remain asynchronous.
- Single-LOB delta impact scan: p95 ≤ 5 minutes for 1,000,000 pending templates.
- Registrar webhook acknowledgement: ≤ 2 seconds.
- DLT write retry window: up to 24 hours with exponential backoff.

---

## 4. Non-goals

- Manual CSV bulk upload, CSV validation, CSV error correction, and upload history.
- Creating, editing, approving, or blacklisting Brands and LOBs.
- Creating or editing DLT promotional template content.
- Subscriber consent grant or revoke operations.
- Automatic submission without an explicit enterprise-user action.
- Silent remapping of a finally approved mapping.
- Airtel or Jio DLT mapping API writes until those integrations are available.
- Model training UI or model-configuration UI.

Registrar bulk review/approve/reject is in scope. “Bulk upload” in this document always means the excluded enterprise CSV feature and not registrar bulk decisioning.

---

## 5. Personas and access control

### P-01 Enterprise Mapping Viewer

- Can view dashboard, metrics, templates, suggestions, mapping history, and statuses.
- Cannot create/edit mappings or submit for approval.

### P-02 Enterprise Mapping Editor

- Includes Viewer permissions.
- Can manually map, multi-select map, edit draft/rejected mappings, drag/drop suggestions, accept AI suggestions, and submit.

### P-03 Enterprise Super Admin

- Includes Editor permissions.
- Can acknowledge and proceed with AI generation while draft/pending LOBs exist.
- Can request an explicit full AI refresh.
- Can retry eligible failed submissions.

### P-04 Consent OS Registrar

- Can view individual and bulk mapping requests.
- Can approve or reject requests requiring Consent OS review.
- Cannot edit the requested LOB; rejection must include a reason.

### P-05 DLT Integration Service

- Machine principal only.
- Can consume approved mapping outbox events, write to supported DLTs, and update delivery status.

### P-06 Auditor/Support

- Read-only access to mapping history, approval evidence, AI evidence, and integration attempts.

### Permission rule

All write endpoints enforce tenant, role, enterprise, template, and LOB scope server-side. UI hiding is not authorization. Unauthorized access fails closed with HTTP 403 and `SCR-030`.

---

## 6. Locked product decisions

These decisions remove ambiguity and are normative for v1.

1. The setup checklist does not open an intermediate AI landing page. It opens the confirmation modal; confirmation routes directly to the AI loading screen.
2. Left navigation opens the mapping dashboard, not the AI loading screen.
3. AI mapping is unlocked after at least one LOB is approved and active.
4. If other LOBs are Draft or Pending Approval, show a strong warning but allow an authorized user to continue. No acknowledgement checkbox is required.
5. Every unchanged AI suggestion may bypass Consent OS Registrar approval, regardless of confidence. Low-confidence/conflicted suggestions still require an explicit enterprise-user selection and submission.
6. Any human change—including dropdown edit, drag/drop, or multi-select reassignment—removes the bypass and requires Consent OS Registrar approval.
7. Airtel/Jio mappings may complete enterprise and Consent OS stages, then remain in `DLT_INTEGRATION_PENDING` until APIs are available.
8. A finally approved mapping may be remapped through a versioned replacement. The old approved mapping remains effective until the replacement reaches final DLT approval.
9. Enterprise manual multi-select mapping is in scope. Enterprise CSV bulk upload is out of scope.
10. Consent OS Registrar bulk review, approve, reject, and partial-success handling are in scope.

---

## 7. Terminology

- **Template:** A registered promotional SMS template from a DLT inventory.
- **Eligible template:** Promotional, approval status `APPROVED`, operational status `ACTIVE`, not blacklisted/deleted, owned by the enterprise, and designated for continued use.
- **LOB:** Enterprise Line of Business.
- **Eligible LOB:** Approved, active, not blacklisted/deleted, and owned by the same enterprise.
- **Suggestion:** An immutable AI recommendation for one template revision against one LOB-catalog revision.
- **Draft mapping:** Enterprise assignment not yet submitted.
- **Mapping request:** Versioned approval object linking one template revision and one LOB revision.
- **Effective mapping:** Last mapping with final DLT approval. Used by downstream consent checks.
- **Replacement mapping:** New request intended to supersede an effective mapping after final approval.
- **Unchanged AI acceptance:** Submitted LOB equals the suggestion’s top-ranked LOB and the suggestion/template/LOB revisions are unchanged.
- **Pending Approval:** Any open mapping request waiting for Consent OS/DLT action or operational recovery, including integration hold, technical retry, and `DLT_OPERATIONAL_FAILED`.
- **Rejected:** Latest mapping request received a registrar rejection and no newer request exists.
- **Blacklisted:** Entity is prohibited from mapping or DLT write.

---

## 8. Canonical data model

### 8.1 Template

Required fields:

- `template_id`
- `enterprise_id`
- `template_type` (`PROMOTIONAL`, other)
- `title`
- `message_text`
- `header`
- `registered_dlt` (`VI`, `BSNL`, `AIRTEL`, `JIO`, other)
- `external_dlt_template_id`
- `approval_status` (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`)
- `operational_status` (`ACTIVE`, `INACTIVE`, `BLACKLISTED`, `DELETED`)
- `revision`
- `content_hash`
- `traffic_30d`
- `last_used_at`
- `created_at`, `updated_at`

### 8.2 LOB

- `lob_id`
- `enterprise_id`
- `brand_id`
- `name`
- `description`
- `keywords`
- `status` (`DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `INACTIVE`, `BLACKLISTED`, `DELETED`)
- `revision`
- `semantic_hash`
- `approved_at`
- `updated_at`

### 8.3 AI suggestion

`AiSuggestion` is immutable recommendation evidence. It is never a draft, approval request, or effective mapping.

Required, non-null fields:

- `suggestion_id`
- `enterprise_id`
- `template_id`, `template_revision`, `template_content_hash`
- `suggested_lob_id`, `suggested_lob_revision`
- `lob_catalog_version`
- `model_version`, `prompt_version`, `embedding_version`
- `confidence` in `[0,1]`
- `quality_band` (`HIGH`, `NEEDS_REVIEW`)
- `rationale`
- `evidence_spans[]`
- `alternatives[]` with `lob_id`, `lob_revision`, and `score`
- `conflict_flags[]` (empty array when none)
- `freshness` (`FRESH`, `STALE_LOB`, `STALE_TEMPLATE`, `STALE_MODEL`, `INELIGIBLE`, `ARCHIVED`)
- `job_id`
- `generated_at`

Nullable fields: none. Absence is represented by empty arrays, not null.

Uniqueness and persistence:

- Primary key: `suggestion_id`.
- Unique immutable evidence tuple: (`enterprise_id`, `template_id`, `template_revision`, `suggested_lob_id`, `suggested_lob_revision`, `lob_catalog_version`, `model_version`, `prompt_version`).
- Refresh creates a new suggestion; it never mutates scores, rationale, or evidence on the prior row.
- Freshness may move only from `FRESH` to a stale/ineligible/archived value. That transition and its cause are audited.
- At most one `FRESH` suggestion is actionable per (`enterprise_id`, `template_id`, `template_revision`, `lob_catalog_version`).

### 8.4 Mapping draft

`MappingDraft` is the only mutable pre-submission assignment. It is distinct from both `AiSuggestion` and `MappingRequest`.

Required, non-null fields:

- `mapping_draft_id`
- `enterprise_id`
- `template_id`, `template_revision`
- `requested_lob_id`, `lob_revision`
- `source` (`AI_UNCHANGED`, `AI_OVERRIDDEN`, `MANUAL_SINGLE`, `MANUAL_MULTI`)
- `created_by`, `created_at`, `updated_by`, `updated_at`
- `version` (positive integer optimistic-lock version)
- `status` (`ACTIVE`, `INELIGIBLE`, `CONVERTED`, `DISCARDED`)
- `idempotency_key`

Nullable fields:

- `suggestion_id`: required only for `AI_UNCHANGED` and `AI_OVERRIDDEN`; null for manual sources.
- `replaces_mapping_request_id`: required for a replacement of an effective mapping; otherwise null.
- `invalid_reason_code`, `invalidated_at`: null while `ACTIVE`; required when `INELIGIBLE`.
- `converted_mapping_request_id`, `converted_at`: null until `CONVERTED`; required after conversion.
- `discarded_at`: null unless `DISCARDED`.

Uniqueness and persistence:

- Primary key: `mapping_draft_id`.
- At most one `ACTIVE` draft exists for (`enterprise_id`, `template_id`).
- An active draft may be updated only while the template has no open mapping request.
- Every update checks `version`, increments it by one, and appends an audit event containing before/after references.
- The same (`enterprise_id`, `idempotency_key`, operation) returns the original result.
- LOB/template invalidation marks the draft `INELIGIBLE`; it is retained for history and cannot be submitted.
- User removal marks it `DISCARDED`; rows are never physically overwritten or deleted for correction.

### 8.5 Mapping request

`MappingRequest` begins only after successful atomic submission preflight. It is immutable as to template, LOB, source, suggestion evidence, and replacement linkage.

Required, non-null fields:

- `mapping_request_id`
- `enterprise_id`
- `mapping_draft_id`
- `template_id`, `template_revision`
- `requested_lob_id`, `lob_revision`
- `source` (`AI_UNCHANGED`, `AI_OVERRIDDEN`, `MANUAL_SINGLE`, `MANUAL_MULTI`)
- `state`
- `consent_os_bypass` boolean
- `submitted_by`, `submitted_at`
- `version`
- `created_at`, `updated_at`

Nullable fields:

- `suggestion_id`: required for AI sources; null for manual sources.
- `replaces_mapping_request_id`: required for replacement requests; otherwise null.
- `bypass_evidence_hash`: required when `consent_os_bypass=true`; otherwise null.
- `rejection_stage`, `rejection_code`, `rejection_reason`: all null until regulatory rejection; all non-null after `CONSENT_OS_REJECTED` or `DLT_REJECTED`.
- `operational_failure_code`, `operational_failure_detail`, `operational_failed_at`: all null unless `DLT_OPERATIONAL_FAILED`.
- `last_dlt_attempt_at`, `next_dlt_retry_at`: null before the first DLT attempt; `next_dlt_retry_at` is null outside retry state.

Uniqueness and persistence:

- Primary key: `mapping_request_id`.
- Unique (`enterprise_id`, `mapping_draft_id`): one draft converts at most once.
- Partial unique (`enterprise_id`, `template_id`) for open states defined in §9.3: at most one open request.
- Immutable references are never updated after insert. State/version/operational timestamps change only through listed transitions and append-only events.
- Repeated submit with the same idempotency key returns the original request/result.

### 8.6 Atomic draft-to-request conversion

For each submitted draft, the App service performs these steps in one database transaction:

1. Acquire template/advisory locks in stable `template_id` order.
2. Read the `ACTIVE` draft using `mapping_draft_id` and expected `version`.
3. Re-read tenant, role, template, LOB, suggestion, effective mapping, and open-request state.
4. Apply every §18 preflight rule and recompute AI-bypass eligibility server-side.
5. Insert exactly one `MappingRequest` in:
   - `CONSENT_OS_BYPASSED` for valid unchanged AI, followed by its DLT routing transition; or
   - `CONSENT_OS_PENDING` for manual/overridden/stale-AI routing.
6. Set the draft to `CONVERTED`, populate `converted_mapping_request_id/converted_at`, and increment its version.
7. Append audit and bypass/approval evidence.
8. Insert the Registrar work-item or DLT outbox event required by the chosen route.
9. Commit all records together.

Any failed item rolls back all writes for that item. Batch items are independent transactions after stable-order locking; successful items remain committed and failed items return the common per-item error envelope in §16.2.

### 8.7 Approval decision

Append-only:

- `decision_id`
- `mapping_request_id`
- `stage` (`CONSENT_OS`, `DLT`)
- `decision` (`APPROVED`, `REJECTED`)
- `actor_id` or external registrar identity
- `reason_code`, `reason_text`
- `evidence`
- `decided_at`
- `idempotency_key`

### 8.8 Effective mapping

- `template_id`
- `effective_lob_id`
- `mapping_request_id`
- `effective_from`
- `superseded_at` nullable

### 8.9 Audit event

Append-only:

- `event_id`
- `enterprise_id`
- `entity_type`, `entity_id`, `entity_revision`
- `event_type`
- `actor_type`, `actor_id`
- `reason`
- `before_reference`, `after_reference`
- `correlation_id`, `idempotency_key`
- `occurred_at`

No approval, mapping, consent, or audit record may be overwritten. Corrections create new versions/events.

---

## 9. State machine

### 9.1 Mapping-request states

- `CONSENT_OS_PENDING`
- `CONSENT_OS_BYPASSED`
- `CONSENT_OS_REJECTED`
- `DLT_PENDING`
- `DLT_INTEGRATION_PENDING`
- `DLT_WRITE_RETRY`
- `DLT_OPERATIONAL_FAILED`
- `DLT_APPROVED`
- `DLT_REJECTED`
- `CANCELLED`
- `SUPERSEDED`

`DRAFT` and `SUGGESTED` are not mapping-request states. They belong to `MappingDraft` and `AiSuggestion` respectively. `SUBMISSION_VALIDATING` is a transient API operation status, not a persisted request state.

### 9.2 Transitions

- **ST-001 — Inventory eligible:** Eligible template with no effective/open mapping appears Unmapped.
- **ST-002 — AI suggested:** Fresh AI output creates an immutable `AiSuggestion`; it does not create a draft, request, or effective mapping.
- **ST-003 — Manual draft:** Manual assignment creates or updates an `ACTIVE` `MappingDraft`.
- **ST-004 — AI override:** Editing/dragging an AI suggestion creates or updates an `ACTIVE` `MappingDraft` with source `AI_OVERRIDDEN`.
- **ST-005 — Submit validation and conversion:** Submit runs transient `SUBMISSION_VALIDATING`; successful atomic conversion creates a `MappingRequest` and marks the draft `CONVERTED`. No request row exists before success.
- **ST-006 — AI bypass:** Valid unchanged AI conversion creates `CONSENT_OS_BYPASSED`, then routes to `DLT_PENDING` or `DLT_INTEGRATION_PENDING`.
- **ST-007 — Consent OS review:** Manual/overridden/stale-AI conversion creates `CONSENT_OS_PENDING`.
- **ST-008 — Consent OS approve:** `CONSENT_OS_PENDING` → `DLT_PENDING` for VI/BSNL; → `DLT_INTEGRATION_PENDING` for Airtel/Jio.
- **ST-009 — Consent OS reject:** `CONSENT_OS_PENDING` → `CONSENT_OS_REJECTED`.
- **ST-010 — DLT approve:** `DLT_PENDING` → `DLT_APPROVED`; effective mapping atomically switches to this request.
- **ST-011 — DLT reject:** `DLT_PENDING` → `DLT_REJECTED`; prior effective mapping remains active.
- **ST-012 — DLT technical retry:** `DLT_PENDING` → `DLT_WRITE_RETRY`; retryable failures remain technical and never become registrar rejection.
- **ST-013 — Versioned remap:** A new `ACTIVE` `MappingDraft` references the effective request via `replaces_mapping_request_id`; the old mapping remains effective.
- **ST-014 — Supersede:** On replacement `DLT_APPROVED`, old request becomes `SUPERSEDED`.
- **ST-015 — LOB invalidation before submission:** Draft/suggestion remains historical but becomes non-submittable; UI requires a new eligible LOB.
- **ST-016 — Template invalidation before submission:** Draft/suggestion becomes non-submittable and is removed from actionable queues.
- **ST-017 — Open-request lock:** From `CONSENT_OS_PENDING`, `CONSENT_OS_BYPASSED`, `DLT_PENDING`, `DLT_INTEGRATION_PENDING`, `DLT_WRITE_RETRY`, or `DLT_OPERATIONAL_FAILED`, no second mapping request may be created.
- **ST-018 — Verdict unlock:** After `CONSENT_OS_REJECTED`, `DLT_REJECTED`, or `DLT_APPROVED`, a new versioned mapping may be initiated.
- **ST-019 — AI stale:** Relevant LOB/template/model revision change marks a suggestion stale; stale suggestions cannot use bypass.
- **ST-020 — AI refresh:** Delta/full refresh creates new suggestion versions and archives prior actionable versions.
- **ST-021 — Retry exhausted:** `DLT_WRITE_RETRY` → `DLT_OPERATIONAL_FAILED` after the 24-hour retry window or a configured non-retryable technical failure; append the failure code/detail and alert Support.
- **ST-022 — Operational recovery:** An authorized Super Admin `Retry now` command from `DLT_OPERATIONAL_FAILED` revalidates all invariants and changes to `DLT_WRITE_RETRY`; if revalidation fails, it remains `DLT_OPERATIONAL_FAILED` with a new audit event.
- **ST-023 — Operational cancellation:** Support may change `DLT_OPERATIONAL_FAILED` → `CANCELLED` only when the provider confirms no accepted/late request can complete; cancellation requires reason and preserves any prior effective mapping.

### 9.3 Invariants

1. A template has at most one open mapping request.
2. A template has at most one effective mapping.
3. A request references immutable template and LOB revisions.
4. Only eligible LOBs appear in assignment controls.
5. Pending/open requests are excluded from AI input and AI review.
6. DLT writes revalidate template, LOB, request version, approval evidence, and DLT support immediately before dispatch.
7. Rejection requires a non-empty reason.
8. Technical failure never becomes a regulatory rejection.
9. Effective mapping changes only after DLT approval.
10. Repeated commands/webhooks with the same idempotency key produce one transition.
11. Open request states are `CONSENT_OS_PENDING`, `CONSENT_OS_BYPASSED`, `DLT_PENDING`, `DLT_INTEGRATION_PENDING`, `DLT_WRITE_RETRY`, and `DLT_OPERATIONAL_FAILED`.
12. Drafts and suggestions never satisfy an open-request or effective-mapping predicate.
13. Recovery from `DLT_OPERATIONAL_FAILED` always revalidates current template/LOB eligibility and approval evidence.

---

## 10. Dashboard classification and hero metrics

The four dashboard categories are mutually exclusive and total to **Total eligible templates**.

- **Mapped:** Has a `DLT_APPROVED` effective mapping and no newer open/rejected request.
- **Unmapped:** Eligible and has no effective mapping or open/rejected request. Draft and fresh AI suggestions remain in Unmapped until submitted.
- **Pending Approval:** Latest request is in an open state from §9.3, including Consent OS, DLT, integration hold, technical retry, or `DLT_OPERATIONAL_FAILED`.
- **Rejected:** Latest request is `CONSENT_OS_REJECTED` or `DLT_REJECTED`, with no newer request.

If an approved mapping has a pending replacement, classify it as Pending Approval while showing “Current mapping remains active” in details.

### 10.1 Templates summary

- Donut and legend: Mapped, Unmapped, Pending Approval, Rejected.
- Center value: Total eligible templates.
- Legend row is interactive and switches the corresponding tab.
- Counts come from the same backend predicates used by lists.
- Global inventory totals do not change with search/filter; active-tab chip counts may show filtered results as `shown / total`.

### 10.2 LOB-wise split

- One horizontal stacked bar per eligible LOB.
- Segments: Approved, Pending Approval, Rejected.
- Unmapped is omitted because it has no confirmed LOB; AI-suggested LOBs are not counted here.
- Sort by total templates descending, then LOB name.
- Show full LOB name on hover/focus; do not truncate to an ambiguous six-character label.
- Axis label: `Templates (count)`.
- Legend and segment values must use canonical states above.

---

## 11. Entry points and navigation

### EP-001 Setup checklist

- “Map promotional templates” is enabled after at least one approved, active LOB exists.
- Click opens `SCR-002` or `SCR-003`, never the dashboard or a separate AI landing page.
- Confirm creates/reuses an AI job and routes directly to `SCR-005`.

### EP-002 Left navigation

- “Promo Template Mapping” opens `SCR-013`.

### EP-003 Dashboard action

- “Map Templates” menu contains:
  - `AI suggested mapping`
  - No CSV bulk-upload option in v1.
- AI action opens the same confirmation logic as setup.

### EP-004 Empty-state CTA

- Unmapped empty/action state may open AI confirmation only when eligible templates exist.

### Deep links

- Dashboard tabs support `?tab=mapped|unmapped|pending|rejected`.
- AI job/review deep links require tenant authorization and resolve by `job_id`.
- Invalid/expired links return to dashboard with a non-destructive notice.

---

## 12. Screen-state catalog and 80/20 build grid

For this specification, the **80/20 build grid** means every screen-state defines: purpose, entry/preconditions, data read/write, primary UI/actions (80%), and loading/empty/error/permission/success/copy/accessibility/responsive/analytics behavior (20%).

### SCR-001 — Setup checklist: available

- **Purpose:** Start first AI mapping run.
- **Precondition/read:** At least one eligible LOB; eligible unmapped template count.
- **UI:** Checklist row, status, `Map templates` action.
- **Action/write:** Opens confirmation only.
- **States:** Disabled with reason if zero eligible LOBs or zero eligible templates.
- **Accessibility:** Button name includes promotional template mapping.
- **Analytics:** `mapping_setup_cta_clicked`.

### SCR-002 — AI confirmation: complete LOB catalog

- **Title:** `Generate AI mapping suggestions?`
- **Body:** `AI will compare {template_count} eligible promotional templates with {lob_count} approved, active LOBs. Confirm that all intended LOBs have been created and submitted before continuing. LOB changes made later may refresh affected suggestions.`
- **Secondary:** `Go back`
- **Primary:** `Generate suggestions` (enabled immediately; no acknowledgement checkbox)
- **Write:** POST AI job with current catalog/template snapshot when primary is clicked.
- **No acknowledgement checkbox** on this screen.

### SCR-003 — AI confirmation: draft/pending LOB warning

- **Title:** `Some LOBs are not approved yet`
- **Body:** `{pending_count} LOB(s) are Draft or Pending Approval and will not be considered. Suggestions may need a delta refresh after those LOBs are approved.`
- **Links:** `Review Brands & LOBs`
- **Secondary:** `Wait for LOB approval`
- **Primary:** `Continue with {approved_lob_count} approved LOB(s)` (enabled immediately; no acknowledgement checkbox)
- **Permission:** Primary available only to Mapping Editor/Super Admin as configured; all actions audited.
- **No acknowledgement checkbox** on this screen. Clicking Continue is the affirmative action and is audited.

### SCR-004 — AI blocked: no eligible LOB/template

- Zero eligible LOB copy: `AI mapping is unavailable until at least one LOB is approved and active.`
- CTA: `Go to Brands & LOBs`
- Zero eligible templates copy: `There are no eligible unmapped promotional templates to process.`
- CTA: `View mapping dashboard`

### SCR-005 — AI mapping in progress

- **Stages:** `Reading promotional templates` → `Matching against approved LOBs` → `Preparing ranked suggestions`.
- **Visual:** DLT template source, mapping engine, LOB destinations, indeterminate per-item motion, determinate progress when backend provides it.
- **Status:** processed/eligible count, elapsed time, last update.
- **Actions:** `Run in background`; `Cancel run`.
- **No fake countdown or guaranteed duration.**
- **Reduced motion:** Replace orbit/scan animation with static diagram and progress/status text.
- **Live region:** Polite announcements no more than every 10 seconds.
- Closing/navigating does not cancel the backend job.

### SCR-006 — AI job failed/partially completed

- Retryable copy: `We could not complete suggestion generation. No mapping requests were submitted.`
- Show correlation ID and completed/failed counts.
- Actions: `Retry failed scope`, `Back to dashboard`.
- Non-retryable authorization/data failure shows exact reason and support path.

### SCR-007 — Cancel AI run confirmation

- **Title:** `Cancel this mapping run?`
- **Body:** `Completed suggestion chunks will be archived and will not appear for review. No mappings have been submitted.`
- Secondary `Keep running`; destructive primary `Cancel run`.
- Cancellation is idempotent.

### SCR-008 — Mapping generation complete

- **Title:** `Mapping suggestions are ready`
- **Body:** `{suggestion_count} suggestions generated · {needs_review_count} need review · {no_match_count} remain without a suggestion.`
- Primary `Review suggestions`; secondary `View dashboard`.

### SCR-009 — AI suggestions review

Route: `/template-mapping/run` (post-job). Page title: `AI Template Mapping`. Prototype source: `template-mapping.run.tsx` + `mapping-matcher-view.tsx`.

**Chrome**
- Back control returns to `SCR-013`.
- **Review layout** toggle (persisted): `List` | `Matcher`.
  - `List` = dense multi-column table.
  - `Matcher` = lean stacked rows with detail tooltip.
- Action: `Download suggestions` (CSV export of current review inventory; columns include template ID, title, header, DLT, suggested/assigned LOB, confidence, source).

**Session progress**
- Total template count for the job session.
- Two-segment bar and labels:
  - `Unmapped` — still needs mapping review.
  - `Sent for approval` — mapped and submitted for review.
- Confidence chips (within selected LOB): `All` | `High confidence` | `Needs review`.
- Needs-review info: confidence below configured threshold (v1 default 90%) or conflicting LOB detected.

**LOB master-detail**
- Left rail heading: `Lines of business`.
- One row per eligible LOB: name · brand; counts `N suggested` · `M need review`.
- Synthetic bucket: `No Mapping` for templates with no draft LOB (distinct from AI “no match” inventory).
- Footer helper: `Drag a template onto a LOB to map it. LOB changes are only saved once you send them for approval.`
- Drag/drop between LOB buckets and into `No Mapping` updates **drafts only** and clears AI-bypass eligibility. Multi-row drop confirms when required. Pending/open requests never appear and are not draggable.

**Search and filters**
- Search: template ID / title / message (placeholder `Search`).
- Filters sheet: `Registered DLT` (multi), `Header` (multi), `Last used` single-select `Last 30/60/90/120/150/180 days` (prototype may label this “Created date”; product field is **Last used**).
- LOB filtering is via the left rail, not the filters sheet.
- Freshness / rationale / alternatives / conflicts remain required evidence fields on each suggestion (detail tooltip or row expansion); they are not optional for v1.

**Row content**
- List columns: select, drag handle, Template, Message, Confidence, Header, TSP/Registered DLT.
- Matcher rows: title, message, confidence, detail tooltip with Last used, Header, Traffic (30D), Registered DLT, Template ID.
- Backend must still supply rationale, alternatives, conflicts, and freshness for audit/bypass even when compact UI surfaces a subset.

**Actions**
- Page-select checkboxes; selection cart when ≥1 selected: `Clear` · `Change mapping` · `Send N for approval` (send enabled only when every selected row has a draft LOB).
- Per-LOB header action: `Send N for Approval` submits **all actionable drafts currently visible in that LOB bucket** (respecting active confidence/search/filter). Selection cart submits **selected rows only**.
- Both send paths open `SCR-019`.
- `Change mapping` opens `SCR-016`/`SCR-017` in edit mode (draft only until send).

**Empty / error (review)**
- Load error: `Couldn't load mapping suggestions` · `Try again`.
- Filtered: `No templates match your filters` · `Clear filters` (`SCR-011`).
- High-confidence empty / needs-review empty: chip-specific empty with `Show all`.
- No Mapping empty: `No unmapped templates`.
- Genuine no suggestions: `SCR-010`.

### SCR-010 — No AI suggestions

- Copy: `AI did not find a suitable LOB for the remaining templates. Map them manually or review the approved LOB catalog.`
- Actions: `Map manually`, `Review LOBs`.
- Surfaces when the job completes with zero actionable suggestions or the selected LOB/No Mapping context has nothing left to review.

### SCR-011 — Filtered/search empty

- Dashboard copy: `No templates match your filters` (or equivalent) with `Clear filters`.
- AI review copy: `No templates match your filters` with `Clear filters`.
- Must not imply inventory is empty.

### SCR-012 — Stale AI suggestions

- Banner: `{affected_count} suggestions may be outdated because the LOB catalog or template content changed.`
- Stale rows are read-only for submission.
- Actions: `Refresh affected suggestions`, `Discard stale suggestions`.
- Unaffected fresh rows remain actionable.

### SCR-013 — Mapping dashboard

Route: `/template-mapping` (+ `?tab=`). Prototype source: `template-mapping.index.tsx` + `mapping-summary-charts.tsx`.

- H1: `Promo Template Mapping`.
- Hero: `Templates summary` donut (Mapped / Unmapped / Pending Approval / Rejected) and `LOB wise split` stacked bars per §10.
- Tabs: `Mapped templates`, `Unmapped templates`, `Pending Approval`, `Rejected`.
- Search: `Search promotional templates`.
- Filters sheet: LOB, Header, Registered DLT, Last used (30–180 days) · `Clear` / `Apply`.
- `Map Templates` menu: `AI suggested mapping` only in v1 (CSV Bulk upload entry is deferred — Appendix B).
- Mapped / Pending / Rejected: LOB master-detail (`Lines of business` left rail; template table with Template, Message, Header, TSP/Registered DLT, Action). Pending rows show read-only `Pending`; Rejected shows reason affordance; `Edit` on Mapped/Rejected opens `SCR-016`/`SCR-018` as applicable.
- Unmapped: flat selectable table (Template name, Template Message, Header, Registered DLT, Edit) + selection cart: `Selected N` · `Clear` · `Map Selected` → `SCR-017`.
- Server pagination (`Rows per page`, Previous/Next, showing range).

### SCR-014 — Dashboard genuine empty/first run

Align empty titles with production copy (prototype references):

- Inventory load error: `Couldn't load templates` · `Try again`.
- No mapped: `No mapped templates yet` · run AI or assign manually.
- All mapped / no unmapped: `All templates are mapped`.
- No pending: `No templates pending approval`.
- No rejected: `No rejected templates`.
- Spec also requires a true zero-inventory message when no promotional templates exist after sync.

### SCR-015 — Dashboard filtered empty

- Title: `No templates match your filters`.
- Hint: inventory still has templates in this tab.
- Action: `Clear filters`.

### SCR-016 — Manual single mapping dialog

Prototype source: `lob-assign-dialog.tsx` (single).

| Mode | Title | Description | Primary |
|------|-------|-------------|---------|
| Map (unmapped → LOB) | `Assign to LOB` | `Choose where this template belongs.` | `Submit for Approval` |
| Edit draft / remap start | `Change LOB` | `Move this template to another line of business.` | `Change Mapping` (when approval loop reopens) or `Save LOB change` only if product allows non-reopening edit — v1 always reopens via draft+submit |

**Layout**
- Template summary card: label `Template`, ID, title, message excerpt (full text on hover).
- Section `Line of business`: brand-grouped combobox; placeholder `Select line of business`; options are eligible LOBs only.
- Remap notice when editing a mapping already in/after the approval loop: `Not saved yet. Changing the mapping will not be saved unless you send it for approval.`
- Secondary: `Cancel`.

**Writes**
- Primary never silently DLT-approves. It creates/updates a `MappingDraft` and, when labelled `Submit for Approval` / `Change Mapping`, opens `SCR-019` (or creates a versioned replacement draft per `SCR-018` when an effective mapping exists).
- Drag/drop outside this dialog updates drafts only until the user sends for approval.

### SCR-017 — Manual multi-select mapping dialog

Prototype source: dashboard `Map Selected` cart and AI review `Change mapping` cart → `lob-assign-dialog.tsx` (bulk).

| Mode | Title | Description | Primary |
|------|-------|-------------|---------|
| Bulk map | `Map {n} templates` | `Choose one line of business for all selected templates.` | `Submit for approval` |
| Bulk edit | `Change mapping for {n} templates` | Same description | `Change Mapping` |

- One eligible LOB applies to all selected templates.
- Pending/open/ineligible templates are removed during preflight and reported individually.
- Same brand-grouped LOB picker and remap notice rules as `SCR-016`.
- Primary creates drafts then opens `SCR-019`.
- This is UI multi-select mapping, not CSV upload.

### SCR-018 — Versioned remap dialog

- **Title:** `Change this approved mapping?`
- **Body:** `The current {current_lob} mapping will remain active while {new_lob} is reviewed. If the replacement is approved by the DLT Registrar, it will supersede the current mapping.`
- Displays current and proposed LOB.
- Actions: `Keep current mapping`, `Create replacement request`.

### SCR-019 — Send-for-approval confirmation

- **Title:** `Send {count} mapping request(s) for approval?`
- **Body:** `Submitted mappings cannot be edited while a verdict is pending. Unchanged AI suggestions will skip Consent OS review; changed or manual mappings will be sent to the Consent OS Registrar first.`
- Summary: AI bypass count, Consent OS review count, unsupported-DLT hold count.
- Actions: `Go back`, `Send for approval`.
- Double-click disabled; visible sending state.

### SCR-020 — Submission preflight failure

- Summary: `{success_count} submitted · {failed_count} not submitted`.
- Each failed item shows code, message, and remediation.
- Successfully submitted requests remain submitted; retry targets only failures.
- Actions: `Download failures`, `Fix failed mappings`, `Done`.

### SCR-021 — Submission success

- Title: `Submitted for approval`
- Body: `{count} mapping request(s) were submitted. Track progress in Pending Approval.`
- Breakdown by next stage.
- Actions: `View pending approvals`, `Back to dashboard`.

### SCR-022 — Pending Approval

- Shows current stage: Consent OS, DLT, DLT integration pending, retrying DLT write, or DLT operationally failed.
- Shows submitted by/at, source, suggestion evidence, current effective mapping.
- No edit/remap controls.
- For Airtel/Jio: `DLT mapping API integration is pending. Your approved request is safely queued.`

### SCR-023 — Rejected mapping

- Shows stage, registrar, reason code/text, timestamp, previous effective mapping.
- Actions: `Remap`, `View history`.
- Rejection is never silently converted to Unmapped; new request creates a new version.

### SCR-024 — Consent OS Registrar queue

- Server-side filters: enterprise, LOB, DLT, source, confidence, submitted date, SLA age.
- Search by request/template/enterprise/header.
- Select-all applies to current page by default; “select all matching” requires explicit second action.
- Actions: `Review`, `Approve selected`, `Reject selected`.
- AI-unchanged bypass requests do not appear.

### SCR-025 — Consent OS Registrar detail

- Displays template text, template/LOB revisions, enterprise, source, AI rationale/evidence, override history, effective mapping, and audit history.
- Approve confirmation shows downstream DLT destination.
- Reject requires reason code and 20–500 character reason.
- Registrar cannot modify requested LOB.

### SCR-026 — Registrar bulk decision result

- Supports full and partial success.
- Shows succeeded, already-decided, stale, and failed counts.
- Retry includes failed IDs only.
- Every item receives an independent append-only decision.

### SCR-027 — DLT submission pending/approved

- Shows DLT, external request ID, attempt count, last attempt, and acknowledgement.
- Approved view shows effective-from time.

### SCR-028 — DLT technical failure

- Copy: `The registrar-approved mapping could not be written to {DLT}. We will retry automatically.`
- Show next retry, last technical code, correlation ID.
- Admin action `Retry now` is idempotent and permission-controlled.

### SCR-029 — DLT integration pending

- Airtel/Jio only.
- Copy: `{DLT} mapping API integration is not yet available. This approved request is queued and the current effective mapping, if any, remains unchanged.`
- No manual “mark approved” action.

### SCR-030 — No permission

- Copy: `You do not have permission to {action}. Contact an enterprise administrator if you need access.`
- Read-only users may remain on dashboard; unauthorized deep links do not disclose cross-tenant metadata.

### 12.31 Normative 80/20 completeness matrix

This matrix completes every grid field required by §12. Text in backticks is final copy. “Copy above” means the literal strings in that SCR definition are final, including capitalization and punctuation; variables in braces are substituted without changing surrounding wording. `N/A` is an intentional non-applicability, not an omission.

#### A. Purpose, entry, reads, writes, and primary UI/actions

| SCR       | Purpose                                             | Entry/preconditions                                                      | Reads                                                      | Writes                                                        | Primary UI/actions                                                 |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `SCR-001` | Start first AI run.                                 | Setup checklist; eligible tenant; Viewer may view, Editor/Admin may act. | Eligible LOB and eligible-unmapped-template counts.        | None until confirmation.                                      | Checklist status and `Map templates`.                              |
| `SCR-002` | Confirm generation with complete catalog.           | ≥1 eligible LOB/template; no Draft/Pending LOB warning.                  | Counts and catalog/template snapshot versions.             | On primary, create/reuse AI job and audit start action.       | `Go back`, `Generate suggestions` (no checkbox).                   |
| `SCR-003` | Warn about excluded incomplete LOBs.                | ≥1 eligible LOB/template and ≥1 Draft/Pending LOB.                       | Approved/Draft/Pending counts and snapshot versions.       | On primary, audit continue action and create/reuse job.       | Review link, wait, continue (no checkbox).                         |
| `SCR-004` | Explain why AI cannot start.                        | Zero eligible LOBs or zero eligible templates.                           | Both eligibility counts.                                   | None.                                                         | `Go to Brands & LOBs` or `View mapping dashboard`.                 |
| `SCR-005` | Show real asynchronous job progress.                | Authorized user has a queued/running job.                                | §16.4 status and §16.5 events.                             | Background navigation only; cancel opens `SCR-007`.           | Real stages/progress, `Run in background`, `Cancel run`.           |
| `SCR-006` | Report failed or partial AI work.                   | Job is `FAILED` or `PARTIALLY_COMPLETED`.                                | Job error, correlation ID, counts, retryable failed scope. | Retry creates a new affected-scope job.                       | `Retry failed scope`, `Back to dashboard`.                         |
| `SCR-007` | Confirm cancellation.                               | Job is queued/running and cancellable.                                   | Job ID, processed/completed counts.                        | §16.8 cancel; archive chunks; append audit event.             | `Keep running`, `Cancel run`.                                      |
| `SCR-008` | Confirm generated suggestions.                      | Job is completed/partially completed with terminal counts.               | Suggestion/needs-review/no-match counts.                   | None.                                                         | `Review suggestions`, `View dashboard`.                            |
| `SCR-009` | Review and act on fresh suggestions.                | Job owned by tenant; fresh actionable suggestions; no open requests.     | §16.6 list, eligible LOBs, selection state; List/Matcher layout. | Draft via drag/edit; submit via selection or LOB send; download. | Search, filters, chips, No Mapping, carts, send, download.         |
| `SCR-010` | Recover when AI found no match.                     | Terminal job has zero actionable suggestions and ≥1 no-match template.   | No-match count and approved LOB catalog state.             | None until destination action.                                | `Map manually`, `Review LOBs`.                                     |
| `SCR-011` | Distinguish filter/search zero from inventory zero. | Search/filter applied to non-empty AI review inventory.                  | Active query/filter and unfiltered count.                  | Clear query/filter only.                                      | `Clear search and filters`.                                        |
| `SCR-012` | Block stale suggestion submission.                  | One or more formerly actionable suggestions are stale.                   | Suggestion freshness/cause and affected count.             | Start affected refresh or archive stale suggestions.          | Refresh, discard, unaffected-row actions.                          |
| `SCR-013` | Manage all mapping inventory.                       | Authorized navigation/deep link.                                         | §17.1–17.4 summary/list data.                              | Draft mapping and navigation only; submission uses `SCR-019`. | Metrics, chart, tabs, search/filter/sort/page, map menu.           |
| `SCR-014` | Explain genuine first-run/tab emptiness.            | Canonical unfiltered count for relevant scope is zero.                   | Inventory and tab counts.                                  | None.                                                         | Contextual AI/manual navigation where offered.                     |
| `SCR-015` | Explain dashboard filtered zero.                    | Inventory exists but active query/filter yields zero.                    | Active query/filter and unfiltered tab count.              | Clear query/filter only.                                      | `Clear search and filters`.                                        |
| `SCR-016` | Create one manual draft or submit it.               | Eligible editable template; no open request.                             | Template/effective mapping and §17.4 LOBs.                 | §17.5 draft; optional §17.7 submit after `SCR-019`.           | Assign/Change LOB picker, cancel, submit/change mapping.           |
| `SCR-017` | Apply one LOB to selected templates.                | ≥1 selected editable template.                                           | Selected IDs/details and eligible LOBs.                    | §17.6 per-item drafts; optional §17.7 after `SCR-019`.         | Map Selected / Change mapping cart, LOB picker, submit.            |
| `SCR-018` | Confirm versioned replacement.                      | Template has effective mapping and no open request.                      | Effective mapping, proposed draft, LOB revisions.          | Create replacement draft referencing effective request.       | Keep current mapping, create replacement.                          |
| `SCR-019` | Explain routing before submission.                  | ≥1 active valid draft selected.                                          | AI-bypass/review/unsupported-DLT preflight preview.        | §17.7 atomic conversion on confirmation.                      | Go back, send, count/routing summary.                              |
| `SCR-020` | Report per-item preflight results.                  | Batch submission has one or more failed items.                           | §16.2 result envelope and remediation.                     | Retry only after fixes; download is non-state-changing.       | Download failures, fix failed mappings, done.                      |
| `SCR-021` | Confirm successful submission.                      | ≥1 draft converted successfully.                                         | Submitted count and next-stage breakdown.                  | None.                                                         | View pending approvals, back to dashboard.                         |
| `SCR-022` | Show immutable open-request progress.               | Latest request is an open state.                                         | §17.9 request/evidence/attempts/effective mapping.         | None for enterprise user.                                     | View stage/evidence/history; no edit/remap.                        |
| `SCR-023` | Explain regulatory rejection and recovery.          | Latest request is Consent OS/DLT rejected.                               | §17.9 rejection/effective mapping/history.                 | Remap creates a new draft; history is read-only.              | `Remap`, `View history`.                                           |
| `SCR-024` | Work Consent OS queue.                              | Consent OS Registrar role.                                               | §19.2 queue and selection token.                           | Selection state only until decision.                          | Search/filter/page/select, review, approve/reject selected.        |
| `SCR-025` | Decide one request with evidence.                   | Request is `CONSENT_OS_PENDING`; Registrar role.                         | §19.3 detail and allowed actions.                          | §19.4 append-only approve/reject decision.                    | Evidence, approval confirmation, rejection code/reason.            |
| `SCR-026` | Report bulk decision results.                       | §19.5 bulk command completed.                                            | Per-item succeeded/already-decided/stale/failed results.   | Retry only failed IDs.                                        | Result groups, download, retry failed, done.                       |
| `SCR-027` | Show DLT dispatch and approval evidence.            | Request is DLT pending or approved.                                      | §17.9 DLT attempts/provider IDs/decision/effective time.   | None.                                                         | View status, acknowledgement, history.                             |
| `SCR-028` | Explain retryable/exhausted DLT failure.            | Request is `DLT_WRITE_RETRY` or `DLT_OPERATIONAL_FAILED`.                | Failure code, attempt count, next retry, correlation ID.   | Authorized `Retry now` invokes §20.6.                         | Retry status; permission-controlled `Retry now`.                   |
| `SCR-029` | Show unsupported provider hold.                     | Airtel/Jio request is `DLT_INTEGRATION_PENDING`.                         | Provider, queued time, current effective mapping.          | None; later adapter rollout drains queue.                     | Read-only status/history.                                          |
| `SCR-030` | Fail closed for unauthorized action.                | Server returned 403 or protected deep link denied.                       | Requested action label only; no foreign resource metadata. | None.                                                         | Return/remain on permitted surface; contact admin guidance.        |

#### B. Loading, empty, error, permission, and success

| SCR       | Loading                                                            | Empty                                                           | Error                                                                         | Permission                                                       | Success                                                                            |
| --------- | ------------------------------------------------------------------ | --------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `SCR-001` | Skeleton row while counts load.                                    | Disabled reasons cover zero LOB/template; no separate empty.    | Inline retry with correlation ID; no action enabled.                          | Viewer sees disabled action; denied writes use `SCR-030`.        | Opens `SCR-002/003`; no success message.                                           |
| `SCR-002` | Primary shows `Starting…` and is disabled.                         | N/A—screen requires eligible counts.                            | Inline safe-outcome message; retain modal content; retry.                     | Viewer cannot open actionable modal; 403 → `SCR-030`.            | Route to `SCR-005`.                                                                |
| `SCR-003` | Same as `SCR-002`.                                                 | N/A—requires incomplete LOB count.                              | Same as `SCR-002`.                                                            | Primary only for configured Editor/Admin; denial → `SCR-030`.    | Route to `SCR-005`.                                                                |
| `SCR-004` | Counts use skeleton before branch selection.                       | This screen is the explicit zero-data state.                    | Eligibility fetch error replaces CTA with retry.                              | Viewable by Viewer; outbound destinations remain RBAC-protected. | N/A—blocked state.                                                                 |
| `SCR-005` | This screen is loading/progress.                                   | N/A—job exists.                                                 | Terminal/partial failure routes to `SCR-006`.                                 | Unauthorized job is generic 404/`SCR-030`.                       | Terminal success routes/offers `SCR-008`.                                          |
| `SCR-006` | Retry button shows `Retrying…`.                                    | N/A—failure exists.                                             | Non-retryable reason/support path remains visible.                            | Retry hidden/disabled without Editor/Admin role.                 | Accepted retry routes to `SCR-005`.                                                |
| `SCR-007` | Cancel primary shows `Cancelling…`.                                | N/A—job exists.                                                 | Cancel failure keeps dialog open with safe outcome/correlation ID.            | Only creator/Editor/Admin may confirm.                           | Close to cancelled job summary/dashboard; never create mappings.                   |
| `SCR-008` | N/A—terminal data already loaded.                                  | Zero suggestion is handled by `SCR-010`, not this screen.       | Terminal-count fetch error offers retry.                                      | Viewer may view and navigate; editing remains role-gated.        | This is the success state.                                                         |
| `SCR-009` | Row skeletons; controls retain selected values but disable writes. | `SCR-010` genuine no-match; `SCR-011` filtered zero.            | List/action errors identify unchanged state and retry/correlation ID.         | Viewer read-only; Editor/Admin write; denied action → `SCR-030`. | Draft/submission success uses toast or `SCR-021`.                                  |
| `SCR-010` | N/A—terminal no-match known.                                       | This is the explicit no-suggestion empty state.                 | Destination failure is non-destructive and retryable.                         | Manual action hidden for Viewer; LOB review follows its RBAC.    | N/A until destination flow succeeds.                                               |
| `SCR-011` | Results skeleton after query/filter apply.                         | This is explicit filtered empty.                                | Filter fetch error retains criteria and offers retry.                         | Same as `SCR-009`.                                               | Clear restores list.                                                               |
| `SCR-012` | Refreshing rows show per-row loading and remain non-submittable.   | If all stale are discarded, use `SCR-010` or remaining list.    | Refresh failure keeps stale block and offers retry.                           | Viewer may inspect; Editor/Admin may refresh/discard.            | New fresh versions replace actionable rows.                                        |
| `SCR-013` | Summary/chart/list skeletons independently.                        | `SCR-014` genuine, `SCR-015` filtered.                          | Each failed region shows retry/correlation ID without false zero.             | Viewer read-only; write actions role-gated.                      | Draft/submission outcomes use dedicated states.                                    |
| `SCR-014` | N/A after canonical count resolves.                                | This is explicit genuine empty.                                 | Fetch error must never render as empty.                                       | Viewer may view; CTA role-gated.                                 | N/A.                                                                               |
| `SCR-015` | List skeleton while requerying.                                    | This is explicit filtered empty.                                | Query failure retains filters and offers retry.                               | Same as `SCR-013`.                                               | Clear restores list.                                                               |
| `SCR-016` | Template/LOB skeleton; buttons disabled.                           | Zero eligible LOBs links to Brands & LOBs and cannot save.      | Validation errors inline; save errors retain selection.                       | Viewer cannot open; denial → `SCR-030`.                          | Draft toast or proceed to `SCR-019`.                                               |
| `SCR-017` | Selection/LOB skeleton; buttons disabled.                          | Zero surviving selected items closes with per-item explanation. | Per-item failures use §16.2; valid drafts remain saved.                       | Editor/Admin only.                                               | Draft summary or proceed to `SCR-019`.                                             |
| `SCR-018` | Mapping snapshots skeleton; buttons disabled.                      | N/A—effective/proposed mappings required.                       | Version conflict closes write path and reloads current state.                 | Editor/Admin only.                                               | Replacement draft created; old mapping explicitly remains active.                  |
| `SCR-019` | Primary shows `Sending…`; repeat clicks disabled.                  | N/A—requires selected drafts.                                   | Preflight results route to `SCR-020`; total transport failure retains drafts. | Editor/Admin only.                                               | Full success routes to `SCR-021`.                                                  |
| `SCR-020` | Retry/download shows scoped progress.                              | N/A—at least one failed item.                                   | Download/retry failures retain original results.                              | Only original authorized role may retry.                         | Successful fixes may route to `SCR-021`; `Done` returns dashboard.                 |
| `SCR-021` | N/A—submission completed.                                          | N/A—count ≥1.                                                   | Navigation failure leaves confirmation visible.                               | Submitter/Viewer may view within tenant.                         | This is the submission success state.                                              |
| `SCR-022` | Request/evidence skeleton.                                         | N/A—open request exists.                                        | Fetch failure shows retry/correlation ID, not editable fallback.              | Enterprise Viewer+ within tenant; writes absent.                 | Terminal transition routes to approved/rejected presentation.                      |
| `SCR-023` | Detail/history skeleton.                                           | N/A—rejection exists.                                           | Fetch/remap-start error preserves rejection evidence.                         | Viewer sees; Editor/Admin may remap.                             | Replacement draft opens `SCR-018/016`; history opens successfully.                 |
| `SCR-024` | Queue skeleton; bulk actions show progress.                        | `No mapping requests await Consent OS review.`                  | Fetch/action errors retain selection and exact failed IDs.                    | Registrar only; others → `SCR-030`.                              | Decisions route/show `SCR-026`.                                                    |
| `SCR-025` | Detail skeleton; decision buttons disabled.                        | N/A—request exists.                                             | Stale/already-decided reloads result; other error retains entered reason.     | Registrar only.                                                  | Decision confirmation and updated next state.                                      |
| `SCR-026` | Retry failed shows progress.                                       | N/A—result exists.                                              | Retry error preserves both original and latest result.                        | Registrar only.                                                  | This is full/partial success; retry can complete remaining failures.               |
| `SCR-027` | Attempt/status skeleton; pending indicator.                        | N/A—request exists.                                             | Fetch error offers retry; provider technical errors route `SCR-028`.          | Tenant Viewer+; support details role-redacted.                   | Approved state shows effective time.                                               |
| `SCR-028` | Automatic/manual retry progress and next-attempt indicator.        | N/A—failure exists.                                             | Revalidation failure leaves operational-failed state and exact remediation.   | Viewers see status; `Retry now` only Admin/DLT Support.          | Accepted retry changes to `DLT_WRITE_RETRY`; eventual result routes appropriately. |
| `SCR-029` | N/A—queued hold is stable; refresh indicator allowed.              | N/A—request exists.                                             | Fetch error offers retry; no manual approval fallback.                        | Tenant Viewer+; no write permission exists.                      | Later adapter processing routes to `SCR-027/028/023`.                              |
| `SCR-030` | N/A—authorization result is terminal for attempted action.         | N/A.                                                            | This is the permission error state.                                           | No protected data or write is exposed.                           | Return to permitted dashboard is non-state-changing.                               |

#### C. Exact copy, accessibility, responsive behavior, and analytics

| SCR       | Exact copy                                                                                                                                             | Accessibility                                                                           | Responsive                                                         | Analytics                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `SCR-001` | Copy/actions above; disabled reason is `Add at least one approved, active LOB to continue.` or `There are no eligible unmapped promotional templates.` | Named status; action name includes promotional mapping.                                 | Checklist stacks; full reason remains visible.                     | `mapping_setup_cta_clicked`; blocked impression includes reason code.                                             |
| `SCR-002` | Exact title/body/buttons above; loading label `Starting…`; no acknowledgement checkbox.                                                                | Focus trap; description linked; primary enabled without checkbox.                       | Modal becomes full-width sheet below 768 px.                       | `ai_confirmation_viewed`, `ai_job_started`.                                                                       |
| `SCR-003` | Exact title/body/link/buttons above; loading `Starting…`; no acknowledgement checkbox.                                                                 | Counts announced; Continue is the affirmative audited action.                           | Same as `SCR-002`.                                                 | `ai_confirmation_viewed`, `ai_incomplete_lob_continued`, `ai_job_started`.                                         |
| `SCR-004` | Exact branch copy/CTAs above.                                                                                                                          | Heading receives focus; disabled cause is text, not color.                              | Single-column centered state.                                      | `ai_job_failed` with blocked eligibility reason, not a generated job ID.                                          |
| `SCR-005` | Exact stages/actions above; `Starting…`, `Cancelling…`; no duration promise.                                                                           | Polite live updates ≤ every 10 seconds; static reduced-motion alternative.              | Diagram stacks to status cards; actions remain visible.            | `ai_job_started`; progress sampled, background/cancel actions recorded.                                           |
| `SCR-006` | Exact retryable copy/actions above; non-retryable reason comes from stable error.                                                                      | Error heading focused; correlation ID copyable.                                         | Counts and actions stack.                                          | `ai_job_failed`, retry event with failed-scope count.                                                             |
| `SCR-007` | Exact title/body/buttons above; `Cancelling…`.                                                                                                         | Destructive action labelled; focus returns to trigger if kept running.                  | Full-width mobile dialog.                                          | `ai_job_cancelled` only after terminal event; cancel requested separately.                                        |
| `SCR-008` | Exact title/body/actions above.                                                                                                                        | Success heading announced once; counts are text.                                        | Counts wrap/stack.                                                 | `ai_job_completed`.                                                                                               |
| `SCR-009` | All labels/actions above are exact; evidence values are backend data.                                                                                  | Keyboard selection/edit/drag equivalent; table headers; non-color confidence/freshness. | Master-detail becomes sequential selector/list; rows become cards. | `ai_suggestion_viewed`, `ai_suggestion_accepted`, `ai_suggestion_overridden`, plus search/filter/download events. |
| `SCR-010` | Exact copy/actions above.                                                                                                                              | Empty-state heading focused; both destinations descriptive.                             | Centered single column.                                            | No-match impression and destination action.                                                                       |
| `SCR-011` | Exact copy/action above.                                                                                                                               | Announces zero filtered results without saying inventory is empty.                      | Single-column state.                                               | `mapping_search_used`/`mapping_filters_applied` with zero result count.                                           |
| `SCR-012` | Exact banner/actions above.                                                                                                                            | Stale status in text; changed rows announced; focus retained after refresh.             | Banner/actions stack; row cards preserve cause.                    | `ai_suggestion_refreshed`; discard count/cause.                                                                   |
| `SCR-013` | Exact labels in §10/§13 and this SCR; no CSV action.                                                                                                   | Chart text summaries; keyboard tabs; status not color-only.                             | §25 breakpoints; accessible drawer navigation.                     | `mapping_dashboard_viewed`, tab/search/filter/page/sort actions.                                                  |
| `SCR-014` | Exact five empty-state strings above.                                                                                                                  | Correct heading and contextual CTA; no false zero during load/error.                    | Centered single column.                                            | Empty-state impression with canonical tab.                                                                        |
| `SCR-015` | Exact copy/action above.                                                                                                                               | Announces filtered zero and clear action.                                               | Single-column state.                                               | Search/filter zero-result event.                                                                                  |
| `SCR-016` | Exact instructional copy/actions above; errors from §18.                                                                                               | Labelled combobox, grouped options, inline errors, focus return.                        | Full-width mobile dialog; template text wraps.                     | `mapping_draft_saved`; submit intent when selected.                                                               |
| `SCR-017` | Exact actions above; selection and failure messages use §16.2.                                                                                         | Selected list downloadable/announced; per-item errors linked.                           | Full-width; selected items summarized, not clipped.                | Batch draft saved with requested/success/failed counts.                                                           |
| `SCR-018` | Exact title/body/actions above.                                                                                                                        | Current/proposed values compared in labelled structure.                                 | Comparison stacks vertically.                                      | Replacement draft created/cancelled.                                                                              |
| `SCR-019` | Exact title/body/summary/actions above; loading `Sending…`.                                                                                            | Routing summary announced; primary disabled state exposed.                              | Summary rows stack; buttons remain ordered secondary/primary.      | `mapping_submission_started`.                                                                                     |
| `SCR-020` | Exact summary/action labels above; per-item copy from §18.                                                                                             | Result groups and errors have headings; downloadable equivalent.                        | Cards replace wide result table.                                   | `mapping_submission_partial`, `mapping_submission_failed`, retry/download action.                                 |
| `SCR-021` | Exact title/body/actions above.                                                                                                                        | Success heading and next-stage counts announced.                                        | Buttons stack without order reversal.                              | `mapping_submission_completed`.                                                                                   |
| `SCR-022` | Exact Airtel/Jio copy above; stage labels are Consent OS, DLT, Integration pending, Retrying DLT write, Operationally failed.                          | Timeline has text labels/current-step semantics.                                        | Timeline becomes vertical.                                         | Pending-detail viewed; no state-change event.                                                                     |
| `SCR-023` | Exact labels/actions above; reason is registrar-provided text.                                                                                         | Rejection reason/status announced; history keyboard reachable.                          | Detail/history actions stack.                                      | Rejection viewed; remap/history action.                                                                           |
| `SCR-024` | Exact filter/search/action labels above; empty copy from matrix B.                                                                                     | Page/select-all scope announced; bulk bar keyboard accessible.                          | Queue rows become cards; filters use drawer.                       | Registrar queue viewed/filter/select/bulk-start.                                                                  |
| `SCR-025` | Exact action labels; rejection helper `Enter 20–500 characters.`                                                                                       | Evidence headings; reason count/error announced; confirmation focus trap.               | Evidence sections stack.                                           | Individual decision started/completed/failed.                                                                     |
| `SCR-026` | Exact result categories/actions above.                                                                                                                 | Success/failure groups and counts announced; focus moves to result heading.             | Result table becomes cards.                                        | `registrar_bulk_action_completed`, `registrar_bulk_action_partial`, `registrar_bulk_action_failed`.               |
| `SCR-027` | Exact field labels above; approved label `Mapping approved`.                                                                                           | Status timeline and provider IDs readable/copyable.                                     | Fields stack into definition list.                                 | DLT status viewed; approval event comes from backend.                                                             |
| `SCR-028` | Exact failure copy/actions above; failed state adds `Automatic retries have stopped. Retry after resolving the provider issue.`                        | Error/failure not color-only; next retry announced.                                     | Fields/actions stack.                                              | `dlt_mapping_retrying`, `dlt_mapping_exhausted`; manual retry requested.                                          |
| `SCR-029` | Exact copy above; no approval action.                                                                                                                  | Hold state and unchanged effective mapping announced.                                   | Single-column status card.                                         | Integration-pending viewed.                                                                                       |
| `SCR-030` | Exact copy above.                                                                                                                                      | Error heading focused; contact guidance; no leaked labels.                              | Full-width inline/banner or dedicated state.                       | Authorization denial logs action code, role, tenant, correlation ID; no foreign ID.                               |

---

## 13. Dashboard search, filters, pagination, and sorting

### 13.1 Search

- Placeholder: `Search promotional templates`
- Case-insensitive search across template ID, title, message text, header, Registered DLT, assigned/requested LOB.
- Debounce: 300 ms.
- Minimum 2 characters unless searching an exact template ID.
- Search persists while changing tabs and resets page to 1.

### 13.2 Filters

Match the prototype:

1. **LOB:** multi-select eligible and historical referenced LOBs. On Unmapped, this filters draft/suggested LOB; if none exists, result is zero and helper text explains why.
2. **Header:** multi-select; options are backend-derived, not hard-coded.
3. **Registered DLT:** multi-select.
4. **Last used:** single-select `Last 30/60/90/120/150/180 days`.

AI review additionally supports:

5. **Confidence chips:** `All` | `High confidence` | `Needs review` (LOB left rail selects LOB; not a filters-sheet LOB multi-select).
6. **Freshness:** required as suggestion evidence; may surface as badge/row detail even if not a filters-sheet control in the current prototype.

AI review filters sheet fields: Registered DLT, Header, Last used (same day buckets). Do not ship a separate “Created date” product field unless inventory provides a distinct created timestamp.

Filter option counts represent the current tab before that filter dimension is applied. `Clear` resets draft filters; `Apply` commits. Active filter count appears on the button.

### 13.3 Sorting

- Default dashboard: traffic 30D descending, then template ID.
- Pending: oldest submitted first.
- Rejected: newest decision first.
- AI review: Needs review first, confidence descending, traffic descending.
- Sort state is server-side and URL-addressable.

### 13.4 Pagination

- Page sizes: 10, 20, 50, 100; default 20.
- Server returns `total_count`, page, page size, and stable cursor/sort key.
- Selection persists across pages, with a visible selected count.

---

## 14. Manual mapping and drag-and-drop

### 14.1 Manual rules

- Dropdown never shows Draft, Pending, Rejected, Inactive, Blacklisted, Deleted, or cross-tenant LOBs.
- Selection creates a draft; it does not imply approval.
- “Save and send” invokes the same atomic preflight as all submission paths.
- Editing an unchanged AI suggestion changes source to `AI_OVERRIDDEN`, clears bypass eligibility, and records actor/reason.

### 14.2 Drag-and-drop

- Available only for fresh, unsubmitted AI suggestions/drafts.
- Drag one row or all currently selected rows onto an eligible LOB.
- Drop target shows LOB name and selected count.
- Single drop applies to the draft immediately and shows:
  - `Moved 1 template to {LOB}. This change requires Consent OS approval.`
- Multi-drop opens confirmation:
  - `Move {count} templates to {LOB}? These AI suggestions will be treated as manually changed and require Consent OS approval.`
- Success toast includes `Undo` for 10 seconds while no submission has occurred.
- Drag/drop never submits.
- Pending/open rows are not draggable.
- Keyboard equivalent: select rows → `Change mapping` → choose LOB.
- Touch equivalent uses the same dialog; drag is not required.

---

## 15. AI strategy

### 15.1 Eligibility input

AI receives only:

- Promotional templates with approval status `APPROVED`, operational status `ACTIVE`, no blacklist/deletion, and no open mapping request.
- Eligible approved/active LOBs.
- Tenant-scoped data.

Exclude:

- Templates in any pending/open request.
- Finally approved templates unless an explicit replacement-analysis job is requested.
- Pending-approval, rejected, inactive, blacklisted, or deleted templates.
- Draft/pending/rejected/inactive/blacklisted/deleted LOBs.

### 15.2 Suggestion output

For each template:

- Top suggested LOB.
- Confidence.
- Short rationale.
- Evidence spans from template/LOB metadata.
- Up to three alternatives.
- Conflict flags.
- Model/prompt/embedding versions.
- Template and LOB revision evidence.

`HIGH` means confidence ≥ 0.90 and no conflict flag. Everything else is `NEEDS_REVIEW`. This quality band affects presentation only; per the locked decision, any unchanged submitted suggestion may bypass Consent OS review.

### 15.3 Initial generation

1. App requests a job using an idempotency key.
2. AI snapshots eligible template IDs/revisions and eligible LOB IDs/revisions.
3. Existing compatible template and LOB embeddings are reused.
4. Candidate retrieval ranks LOBs per template.
5. LLM/reranker evaluates only candidate pairs.
6. Results stream in chunks.
7. App stores immutable suggestions and freshness evidence.

### 15.4 Delta refresh for LOB changes

On LOB `APPROVED`, eligible semantic edit approval, reactivation, inactivation, or blacklist:

1. LOB service publishes a versioned event.
2. App marks directly dependent suggestions stale.
3. AI embeds only the changed/new LOB revision.
4. AI performs a vector comparison against all still-eligible pending template embeddings. This O(N) vector operation is not an O(N) LLM rerun.
5. Re-rank only templates where:
   - the changed LOB is current top/alternative; or
   - its candidate score exceeds the configured candidate threshold; or
   - it is within 0.05 of the current top score; or
   - current suggestion points to a newly ineligible LOB.
6. Unaffected suggestion versions remain fresh.
7. UI shows `SCR-012` for affected suggestions.

### 15.5 Template changes

- New eligible template: generate only for that template.
- Template content/header edit: invalidate and regenerate only that template.
- Template inactive/blacklisted/deleted: mark suggestion `INELIGIBLE`; remove from actionable queue.

### 15.6 Full refresh triggers

Only:

- Model, prompt, embedding, or taxonomy version declared incompatible.
- Material LOB schema change.
- Data-corruption recovery.
- Explicit Super Admin action with confirmation.

Routine LOB additions/edits must use delta refresh.

### 15.7 Evidence supplied for the App-owned bypass decision

The AI service does not decide or execute Consent OS bypass. It supplies immutable suggestion evidence: freshness, suggested LOB/revision, template revision/hash, LOB catalog version, impact-scan result, model/prompt/embedding versions, confidence, rationale, alternatives, and conflicts.

During atomic submission, the App service owns comparison with the submitted draft, detection of human changes, bypass eligibility, evidence hashing/audit, and approval routing. The App routes through Consent OS review when the suggestion was changed or its bypass evidence is no longer valid; an ineligible template or LOB fails preflight.

---

## 16. Versioned API conventions and App ↔ AI contracts

### 16.1 Common protocol

- Base media type: `application/json`.
- Contract version: request header `Accept-Version: 1`; every response includes `api_version: "1"`.
- Authentication: browser/API requests use the platform bearer session; internal requests use workload identity plus HTTP Message Signatures.
- Tenant authorization: `enterprise_id` in path/body must equal the authorized enterprise. Cross-tenant lookup returns generic `404`, never foreign metadata.
- Correlation: clients may send `X-Correlation-ID`; otherwise the server creates one. Every response returns it.
- Mutation idempotency: `Idempotency-Key` header is required. The body must not carry a different key. Scope is (`enterprise_id`, authenticated principal, method, route, key) for 24 hours; same key+same canonical body returns the original status/body, while same key+different body returns `409 IDEMPOTENCY_KEY_REUSED`.
- Optimistic concurrency: mutable resources require `If-Match: "<version>"`; mismatch returns `409 VERSION_CONFLICT`.
- Timestamps are RFC 3339 UTC. IDs are opaque strings. Counts are integers. Confidence is `[0,1]`.
- Cursor pagination: `limit` default 20, allowed 10/20/50/100; `cursor` is opaque. Responses return `page.next_cursor` and `page.total_count`.
- List sort syntax: `sort=field:asc|desc[,field:asc|desc]`. Unsupported fields return `400 INVALID_SORT`.
- Successful GET: `200`; successful create/start: `201` or `202`; idempotent cancel with no body: `204`.

Common error:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "error": {
    "code": "LOB_REVISION_CHANGED",
    "message": "The LOB changed after this mapping was prepared. Review the latest LOB details and try again.",
    "entity_type": "LOB",
    "entity_id": "LOB-PL-001",
    "current_revision": 5,
    "current_status": "APPROVED",
    "retryable": false,
    "remediation": "Reload eligible LOBs and save a new draft.",
    "details": {}
  }
}
```

Common statuses: `400` malformed/invalid filter, `401` unauthenticated, `403` role denied, `404` absent or cross-tenant, `409` version/idempotency/open-request conflict, `422` valid request failing domain rules, `429` rate limited, `500` internal, `503` dependency unavailable.

### 16.2 Common list and partial-success envelopes

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "as_of": "2026-07-28T10:00:00Z",
  "items": [],
  "page": { "limit": 20, "next_cursor": null, "total_count": 0 }
}
```

Batch mutations return `200` for mixed/full success and `422` only when no item can be evaluated. Each item is independent:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "summary": { "requested": 2, "succeeded": 1, "failed": 1 },
  "results": [
    {
      "client_item_id": "row-1",
      "status": "SUCCEEDED",
      "resource_id": "mr_01",
      "resource_version": 1,
      "next_state": "CONSENT_OS_PENDING"
    },
    {
      "client_item_id": "row-2",
      "status": "FAILED",
      "error": {
        "code": "LOB_INACTIVE",
        "message": "The selected LOB is inactive. Reactivate and approve it, or choose another LOB.",
        "entity_id": "LOB-02",
        "retryable": false,
        "remediation": "Choose an eligible LOB."
      }
    }
  ]
}
```

### 16.3 Create or reuse AI job

`POST /v1/enterprises/{enterprise_id}/template-mapping/ai-jobs`

Authorization: Mapping Editor or Super Admin; `ADMIN_FULL_REFRESH` requires Super Admin.

```json
{
  "trigger": "SETUP_CHECKLIST",
  "scope": "ELIGIBLE_UNMAPPED",
  "acknowledged_incomplete_lobs": false,
  "template_snapshot_version": "tplcat_42",
  "lob_catalog_version": "lobcat_19"
}
```

`202`:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "job": {
    "job_id": "job_01",
    "enterprise_id": "ent_01",
    "trigger": "SETUP_CHECKLIST",
    "scope": "ELIGIBLE_UNMAPPED",
    "status": "QUEUED",
    "stage": "READING_TEMPLATES",
    "reused": false,
    "eligible_template_count": 100,
    "eligible_lob_count": 3,
    "processed_count": 0,
    "suggestion_count": 0,
    "needs_review_count": 0,
    "no_match_count": 0,
    "failure_count": 0,
    "created_at": "2026-07-28T10:00:00Z",
    "heartbeat_at": null
  }
}
```

Statuses: `QUEUED`, `RUNNING`, `PARTIALLY_COMPLETED`, `COMPLETED`, `FAILED`, `CANCELLING`, `CANCELLED`. Stages: `READING_TEMPLATES`, `MATCHING_LOBS`, `PREPARING_SUGGESTIONS`, `FINALIZING`. Identical snapshots may reuse a completed job only after the explicit confirmation represented by this request.

### 16.4 AI job status

`GET /v1/template-mapping/ai-jobs/{job_id}`

Authorization: Viewer or higher for the owning enterprise.

Response is the `job` object from §16.3 plus:

```json
{
  "error": null,
  "completed_at": null,
  "cancelled_at": null,
  "retryable_failed_scope": []
}
```

When failed, `error` uses the common error shape. `404` is returned for absent/cross-tenant jobs.

### 16.5 AI job event stream

`GET /v1/template-mapping/ai-jobs/{job_id}/events?after_event_id={id}`

Authorization: Viewer or higher. Response is `text/event-stream`; heartbeat every 15 seconds. Event IDs are replayable for 24 hours. Event data:

```json
{
  "event_id": "aievt_01",
  "job_id": "job_01",
  "type": "PROGRESS|CHUNK_READY|PARTIAL|COMPLETED|FAILED|CANCELLED",
  "occurred_at": "2026-07-28T10:00:05Z",
  "stage": "MATCHING_LOBS",
  "processed_count": 40,
  "total_count": 100,
  "suggestion_count": 35,
  "needs_review_count": 9,
  "no_match_count": 5,
  "failure_count": 0,
  "chunk_cursor": "opaque-or-null",
  "error": null
}
```

Expired `after_event_id` returns `409 EVENT_CURSOR_EXPIRED`; client falls back to §16.4 polling every 5 seconds, backing off to 30 seconds.

### 16.6 Fetch suggestions

`GET /v1/template-mapping/ai-jobs/{job_id}/suggestions`

Query parameters: `cursor`, `limit`, `q` (2–200 chars unless exact template ID), repeated `lob_id`, repeated `header`, repeated `registered_dlt`, `last_used_days=30|60|90|120|150|180`, `quality_band=HIGH|NEEDS_REVIEW`, `freshness=FRESH|STALE_LOB|STALE_TEMPLATE|STALE_MODEL|INELIGIBLE`, and `sort=quality_band:asc,confidence:desc,traffic_30d:desc`.

`200` uses the common list envelope. Each item is:

```json
{
  "suggestion_id": "sug_01",
  "template": {
    "template_id": "P-92837",
    "revision": 8,
    "title": "Offer",
    "message_text": "…",
    "header": "HDFCBK",
    "registered_dlt": "VI",
    "traffic_30d": 1200,
    "last_used_at": "2026-07-01T00:00:00Z"
  },
  "suggested_lob": { "lob_id": "LOB-PL-001", "revision": 4, "name": "Personal Loans" },
  "confidence": 0.94,
  "quality_band": "HIGH",
  "rationale": "Loan-related intent and keywords match.",
  "evidence_spans": [
    { "source": "template.message_text", "start": 8, "end": 21, "text": "personal loan" }
  ],
  "alternatives": [{ "lob_id": "LOB-HL-002", "lob_revision": 2, "score": 0.42 }],
  "conflict_flags": [],
  "freshness": "FRESH",
  "generated_at": "2026-07-28T10:02:00Z"
}
```

### 16.7 Refresh affected suggestions

`POST /v1/template-mapping/ai-jobs/{job_id}/refresh`

Authorization: Mapping Editor or Super Admin.

```json
{
  "suggestion_ids": ["sug_01"],
  "causal_event_ids": ["lobevt_77"],
  "scope": "AFFECTED_ONLY"
}
```

At least one ID array must be non-empty. Causes are deduplicated. `202` returns the §16.3 job envelope with a new `job_id`; `409 NOTHING_STALE` if all supplied suggestions are already fresh.

### 16.8 Cancel AI job

`POST /v1/template-mapping/ai-jobs/{job_id}:cancel`

Authorization: creator, Mapping Editor, or Super Admin.

```json
{ "reason": "USER_CANCELLED" }
```

`202` returns status `CANCELLING`; repeated cancellation returns the same result. On completion, all generated chunks are marked `ARCHIVED`, no `MappingDraft` or `MappingRequest` is created, and status becomes `CANCELLED`. Completed jobs return `409 JOB_ALREADY_TERMINAL`.

### 16.9 Internal AI event ingestion

`POST /internal/v1/template-mapping/ai-events`

Required headers: `Signature`, `Signature-Input`, `Content-Digest`, `X-Sent-At`, and `Idempotency-Key` equal to `event_id`. Allowed clock skew: 5 minutes.

```json
{
  "event_id": "aievt_01",
  "job_id": "job_01",
  "enterprise_id": "ent_01",
  "template_snapshot_version": "tplcat_42",
  "lob_catalog_version": "lobcat_19",
  "type": "PROGRESS",
  "occurred_at": "2026-07-28T10:00:05Z",
  "payload": { "stage": "MATCHING_LOBS", "processed_count": 40, "total_count": 100 }
}
```

The App verifies signature, ownership, versions, event schema, monotonic counts, and event-ID uniqueness. `202` accepted; duplicate returns original `202`; stale signature `401`; snapshot mismatch `409`; invalid event `422`.

---

## 17. Enterprise App API contracts

Authorization matrix for this section:

- Viewer, Editor, Super Admin, and Auditor/Support may call dashboard, list, eligible-LOB, request-detail, and history GETs within authorized tenant scope.
- Only Editor and Super Admin may create/update drafts or submit requests.
- Auditor/Support audit-event access is read-only and itself audited.
- Every mutation follows §16.1 idempotency/concurrency rules; every list follows §16.2.

### 17.1 Dashboard summary

`GET /v1/enterprises/{enterprise_id}/template-mapping/summary`

Authorization: Viewer or higher.

`200`:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "as_of": "2026-07-28T10:00:00Z",
  "total_eligible": 100,
  "counts": { "mapped": 40, "unmapped": 30, "pending_approval": 20, "rejected": 10 },
  "predicate_version": "mapping-classification-v1"
}
```

The four counts must equal `total_eligible`; reconciliation failure returns last consistent snapshot plus `data_quality_warning=true` and alerts.

### 17.2 LOB split

`GET /v1/enterprises/{enterprise_id}/template-mapping/lob-split`

Query: `cursor`, `limit`, `sort=total:desc,lob_name:asc`.

Each common-list item:

```json
{
  "lob_id": "LOB-PL-001",
  "lob_name": "Personal Loans",
  "approved": 20,
  "pending_approval": 4,
  "rejected": 1,
  "total": 25
}
```

Unmapped and AI-only suggestions are excluded.

### 17.3 Template inventory

`GET /v1/enterprises/{enterprise_id}/templates`

Query: `tab=mapped|unmapped|pending|rejected` required; `cursor`, `limit`, `q`, repeated `lob_id`, `header`, `registered_dlt`, `last_used_days`, and allowed `sort` fields `traffic_30d`, `template_id`, `submitted_at`, `decision_at`.

Each common-list item:

```json
{
  "template_id": "P-92837",
  "revision": 8,
  "title": "Offer",
  "message_text": "…",
  "header": "HDFCBK",
  "registered_dlt": "VI",
  "traffic_30d": 1200,
  "last_used_at": "2026-07-01T00:00:00Z",
  "classification": "PENDING_APPROVAL",
  "active_draft": null,
  "latest_request": {
    "mapping_request_id": "mr_01",
    "state": "CONSENT_OS_PENDING",
    "requested_lob_id": "LOB-PL-001",
    "submitted_at": "2026-07-28T09:00:00Z"
  },
  "effective_mapping": null
}
```

### 17.4 Eligible LOBs

`GET /v1/enterprises/{enterprise_id}/eligible-lobs?include_historical_referenced={boolean}`

Authorization: Viewer or higher. `200` common-list items:

```json
{
  "lob_id": "LOB-PL-001",
  "revision": 4,
  "brand_id": "brand_01",
  "brand_name": "HDFC Bank",
  "name": "Personal Loans",
  "status": "APPROVED",
  "eligible": true,
  "historical_only": false
}
```

Assignment controls use only `eligible=true`; historical rows may be displayed as read-only filter values.

### 17.5 Create or update one draft

`PUT /v1/templates/{template_id}/mapping-draft`

Authorization: Mapping Editor or Super Admin. Requires `If-Match` when updating.

```json
{
  "enterprise_id": "ent_01",
  "lob_id": "LOB-PL-001",
  "source": "MANUAL_SINGLE",
  "suggestion_id": null,
  "replaces_mapping_request_id": null,
  "expected_template_revision": 8,
  "expected_lob_revision": 4
}
```

`201` create or `200` update:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "draft": {
    "mapping_draft_id": "draft_01",
    "template_id": "P-92837",
    "template_revision": 8,
    "requested_lob_id": "LOB-PL-001",
    "lob_revision": 4,
    "source": "MANUAL_SINGLE",
    "suggestion_id": null,
    "replaces_mapping_request_id": null,
    "status": "ACTIVE",
    "version": 1,
    "updated_at": "2026-07-28T10:00:00Z"
  }
}
```

### 17.6 Batch draft write

`POST /v1/template-mapping/drafts:batch`

Authorization: Mapping Editor or Super Admin.

```json
{
  "enterprise_id": "ent_01",
  "items": [
    {
      "client_item_id": "row-1",
      "template_id": "P-1",
      "lob_id": "LOB-1",
      "source": "MANUAL_MULTI",
      "suggestion_id": null,
      "replaces_mapping_request_id": null,
      "expected_template_revision": 2,
      "expected_lob_revision": 4,
      "expected_draft_version": null
    }
  ]
}
```

`200` uses §16.2; successful `resource_id` is `mapping_draft_id`. Maximum 500 items; larger returns `413 BATCH_TOO_LARGE`.

### 17.7 Submit drafts

`POST /v1/template-mapping/requests:submit`

Authorization: Mapping Editor or Super Admin.

```json
{
  "enterprise_id": "ent_01",
  "items": [
    { "client_item_id": "row-1", "mapping_draft_id": "draft_01", "expected_draft_version": 3 }
  ]
}
```

Maximum 500 items. Server executes §8.6. `200` uses §16.2; successful results include `mapping_request_id`, version, and `next_state`. `SUBMISSION_VALIDATING` may be emitted as transient progress but is never stored as request state.

### 17.8 Mapping history

`GET /v1/templates/{template_id}/mapping-history?cursor=&limit=`

Authorization: Viewer or higher; Auditor/Support may access under enterprise scope.

Common-list items are ordered newest first:

```json
{
  "kind": "REQUEST|DRAFT|SUGGESTION|DECISION|EFFECTIVE_MAPPING|AUDIT_EVENT",
  "occurred_at": "2026-07-28T10:00:00Z",
  "resource_id": "mr_01",
  "version": 1,
  "state": "CONSENT_OS_PENDING",
  "actor": { "type": "USER", "id": "user_01" },
  "reason": "Submitted manual mapping",
  "summary": "Personal Loans requested"
}
```

### 17.9 Request detail

`GET /v1/template-mapping/requests/{mapping_request_id}`

`200` returns the complete §8.5 request plus immutable template/LOB snapshots, draft reference, suggestion/bypass evidence, decisions, DLT attempts, effective mapping, and audit events. Sensitive provider payloads are redacted.

### 17.10 Audit event list

`GET /v1/template-mapping/audit-events`

Query: `enterprise_id` required; optional `entity_type`, `entity_id`, `event_type`, `actor_id`, `from`, `to`, `correlation_id`, `cursor`, `limit`. `from/to` maximum range 90 days unless Auditor/Support. Response uses common list envelope with §8.9 fields.

### 17.11 Reports and failure exports

`POST /v1/enterprises/{enterprise_id}/template-mapping/reports`

Authorization: Viewer or higher. Requires `Idempotency-Key`.

```json
{
  "report_type": "AI_SUGGESTIONS|TEMPLATE_INVENTORY|SUBMISSION_FAILURES|REGISTRAR_RESULTS",
  "format": "CSV",
  "filters": { "job_id": "job_01", "tab": null, "submission_correlation_id": null },
  "columns": ["template_id", "title", "suggested_lob", "confidence", "freshness"]
}
```

Allowed columns are report-type-specific and reject unknown/PII fields. `202` returns:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "report_id": "report_01",
  "status": "QUEUED",
  "expires_at": "2026-07-29T10:00:00Z"
}
```

`GET /v1/template-mapping/reports/{report_id}` returns status `QUEUED|RUNNING|READY|FAILED`; when ready it returns a signed download URL valid for 15 minutes, SHA-256 digest, byte count, and content type. Reports contain no resolved subscriber PII or full template text unless the requesting role is explicitly authorized for the `TEMPLATE_INVENTORY` report.

---

## 18. Atomic preflight and exact errors

Each failed item uses the §16.1 error object with stable `code`, final user message, entity ID, current revision/status, retryability, and remediation.

### LOB failures

- `LOB_NOT_FOUND`: `The selected LOB no longer exists. Choose another approved LOB.`
- `LOB_DRAFT`: `The selected LOB is still a draft and cannot receive template mappings.`
- `LOB_PENDING_APPROVAL`: `The selected LOB is awaiting Registrar approval. Try again after it is approved.`
- `LOB_REJECTED`: `The selected LOB was rejected. Choose another approved LOB or revise the LOB request.`
- `LOB_INACTIVE`: `The selected LOB is inactive. Reactivate and approve it, or choose another LOB.`
- `LOB_BLACKLISTED`: `The selected LOB is blacklisted and cannot receive template mappings.`
- `LOB_DELETED`: `The selected LOB was deleted. Choose another approved LOB.`
- `LOB_REVISION_CHANGED`: `The LOB changed after this mapping was prepared. Review the latest LOB details and try again.`
- `LOB_CROSS_TENANT`: Generic permission error; do not reveal foreign metadata.

### Template failures

- `TEMPLATE_NOT_FOUND`: `This promotional template no longer exists.`
- `TEMPLATE_NOT_PROMOTIONAL`: `This template is not promotional and is outside this mapping flow.`
- `TEMPLATE_NOT_APPROVED`: `This promotional template is not approved and cannot be mapped.`
- `TEMPLATE_INACTIVE`: `This template is inactive and cannot be submitted.`
- `TEMPLATE_BLACKLISTED`: `This template was blacklisted and cannot be submitted.`
- `TEMPLATE_DELETED`: `This template was deleted and cannot be submitted.`
- `TEMPLATE_REVISION_CHANGED`: `The template changed after this mapping was prepared. Review the latest template and try again.`
- `TEMPLATE_ALREADY_PENDING`: `This template already has a mapping awaiting a verdict. It cannot be remapped yet.`
- `TEMPLATE_ALREADY_EFFECTIVE_SAME_LOB`: `This template is already approved for the selected LOB.`

### Suggestion/request failures

- `SUGGESTION_STALE`: `This AI suggestion is outdated. Refresh it before using the AI approval bypass.`
- `SUGGESTION_INELIGIBLE`: `This AI suggestion references an ineligible template or LOB.`
- `DRAFT_NOT_FOUND`: `This draft no longer exists. Create the mapping again.`
- `DRAFT_NOT_ACTIVE`: `This draft has already been submitted, discarded, or invalidated.`
- `DRAFT_VERSION_CONFLICT`: `Another user changed this draft. Reload the latest version and try again.`
- `REQUEST_VERSION_CONFLICT`: `Another user changed this mapping request. Reload the latest version and try again.`
- `DUPLICATE_COMMAND`: Return original successful result, not an error.
- `NO_PERMISSION`: `You do not have permission to submit template mappings.`

Preflight also runs immediately before DLT dispatch. Failure there moves the request to `DLT_OPERATIONAL_FAILED`, stores the stable failure code/detail, and alerts App/Support; it never writes invalid data.

---

## 19. Consent OS Registrar API contracts and orchestration

### 19.1 Consent OS routing

- `AI_UNCHANGED` with valid bypass evidence → append `CONSENT_OS_BYPASSED`; do not create Registrar work item.
- `AI_OVERRIDDEN`, `MANUAL_SINGLE`, `MANUAL_MULTI`, or stale AI evidence → `CONSENT_OS_PENDING`.

### 19.2 Registrar queue

`GET /v1/consent-os/template-mapping/requests`

Authorization: Consent OS Registrar only.

Query: `cursor`, `limit`, `q` (request/template/enterprise/header), repeated `enterprise_id`, `lob_id`, `registered_dlt`, `source`, `quality_band`, `submitted_from`, `submitted_to`, `sla_age_min`, `sla_age_max`, and `sort=submitted_at:asc`.

Each common-list item:

```json
{
  "mapping_request_id": "mr_01",
  "version": 1,
  "enterprise": { "enterprise_id": "ent_01", "name": "HDFC Bank" },
  "template": {
    "template_id": "P-1",
    "revision": 2,
    "title": "Offer",
    "header": "HDFCBK",
    "registered_dlt": "VI"
  },
  "requested_lob": { "lob_id": "LOB-1", "revision": 4, "name": "Personal Loans" },
  "source": "MANUAL_SINGLE",
  "state": "CONSENT_OS_PENDING",
  "confidence": null,
  "submitted_by": "user_01",
  "submitted_at": "2026-07-28T10:00:00Z",
  "sla_age_seconds": 3600
}
```

AI-bypassed requests are never returned.

### 19.3 Registrar request detail

`GET /v1/consent-os/template-mapping/requests/{mapping_request_id}`

Authorization: Consent OS Registrar. Returns §17.9 data plus full review evidence and allowed actions. `allowed_actions` is `["APPROVE","REJECT"]` only in `CONSENT_OS_PENDING`.

### 19.4 Individual decision

`POST /v1/consent-os/template-mapping/requests/{mapping_request_id}/decisions`

Requires `If-Match` request version and `Idempotency-Key`.

Approve:

```json
{ "decision": "APPROVED", "reason_code": "REVIEW_CONFIRMED", "reason_text": null }
```

Reject:

```json
{
  "decision": "REJECTED",
  "reason_code": "LOB_INTENT_MISMATCH",
  "reason_text": "Template intent does not match the selected LOB."
}
```

Allowed rejection codes: `LOB_INTENT_MISMATCH`, `TEMPLATE_AMBIGUOUS`, `INSUFFICIENT_EVIDENCE`, `POLICY_RESTRICTION`, `OTHER`. Rejection text is 20–500 characters; required for rejection and for `OTHER`. Approval text is optional and maximum 500 characters.

`201`:

```json
{
  "api_version": "1",
  "correlation_id": "corr_01",
  "decision": {
    "decision_id": "dec_01",
    "mapping_request_id": "mr_01",
    "decision": "APPROVED",
    "decided_at": "2026-07-28T11:00:00Z"
  },
  "request": { "version": 2, "state": "DLT_PENDING" }
}
```

Already-decided same command returns original `201`; contradictory decision returns `409 REQUEST_ALREADY_DECIDED`.

### 19.5 Bulk decisions

`POST /v1/consent-os/template-mapping/requests:bulk-decide`

Maximum 500 explicit items:

```json
{
  "items": [
    {
      "client_item_id": "row-1",
      "mapping_request_id": "mr_01",
      "expected_version": 1,
      "decision": "APPROVED",
      "reason_code": "REVIEW_CONFIRMED",
      "reason_text": null
    }
  ],
  "selection_snapshot": {
    "mode": "EXPLICIT_IDS",
    "filter_hash": null,
    "resolved_at": "2026-07-28T10:55:00Z"
  }
}
```

For “select all matching,” the client first obtains an immutable selection token:

`POST /v1/consent-os/template-mapping/selections`

```json
{
  "filters": { "enterprise_id": ["ent_01"], "registered_dlt": ["VI"], "source": ["MANUAL_SINGLE"] }
}
```

`201` returns `selection_token`, `resolved_count`, `filter_hash`, `expires_at` (15 minutes). Bulk decision may then send `selection_snapshot.mode="TOKEN"` and the token instead of items. Server records the resolved IDs. `200` uses §16.2; successful decisions are never rolled back because another item failed. Retry sends only failed IDs with a new idempotency key.

### 19.6 Registrar status codes

- `400`: malformed filters, reason code, or text length.
- `403`: not Consent OS Registrar.
- `404`: absent/cross-tenant request.
- `409`: stale request version, expired selection token, or already-decided contradiction.
- `422`: request is not in `CONSENT_OS_PENDING`.
- `429`: bulk rate limit.

### 19.7 DLT routing

- VI/BSNL → transactional outbox event after Consent OS approval/bypass.
- Airtel/Jio → `DLT_INTEGRATION_PENDING`, retained until integration rollout.
- Other DLTs → configuration-driven; default fail closed to integration pending.

---

## 20. DLT integration contract

### 20.1 Outbox event

`template_lob_mapping.ready_for_dlt.v1`

Payload:

```json
{
  "event_id": "uuid",
  "mapping_request_id": "uuid",
  "enterprise_id": "uuid",
  "template_id": "P-92837",
  "external_dlt_template_id": "string",
  "registered_dlt": "VI|BSNL",
  "lob_id": "LOB-PL-001",
  "template_revision": 8,
  "lob_revision": 4,
  "approval_evidence": {
    "consent_os": "APPROVED|BYPASSED",
    "decision_id": "uuid-or-null",
    "bypass_evidence_hash": "string-or-null"
  },
  "idempotency_key": "mapping_request_id:version"
}
```

### 20.2 Normalized DLT adapter request

The integration service converts the outbox event to this provider-neutral command:

```json
{
  "provider": "VI",
  "operation": "MAP_TEMPLATE_TO_LOB",
  "provider_template_id": "1107161234567890123",
  "enterprise_id": "ent_01",
  "lob_external_key": "LOB-PL-001",
  "mapping_request_id": "mr_01",
  "requested_at": "2026-07-28T11:00:00Z",
  "idempotency_key": "mr_01:1"
}
```

Concrete normalized mapping:

| Normalized field       | VI adapter                                 | BSNL adapter                              |
| ---------------------- | ------------------------------------------ | ----------------------------------------- |
| `provider_template_id` | `templateId`                               | `template_id`                             |
| `enterprise_id`        | `entityId`                                 | `pe_id`                                   |
| `lob_external_key`     | `lobCode`                                  | `business_line_code`                      |
| `mapping_request_id`   | `clientReferenceId`                        | `client_reference_id`                     |
| `idempotency_key`      | `X-Idempotency-Key` header and `requestId` | `Idempotency-Key` header and `request_id` |
| `requested_at`         | `requestTimestamp` RFC 3339                | `requested_at` RFC 3339                   |

Normalized provider response:

```json
{
  "provider": "VI",
  "provider_request_id": "vi_7788",
  "status": "ACCEPTED|APPROVED|REJECTED|TECHNICAL_FAILURE",
  "business_code": "string-or-null",
  "business_message": "string-or-null",
  "retryable": false,
  "occurred_at": "2026-07-28T11:00:05Z"
}
```

### 20.3 DLT adapter behavior

1. Validate event schema/signature.
2. Re-fetch/validate request if event is older than 5 minutes.
3. Translate to VI/BSNL provider contract.
4. Send provider idempotency key where supported.
5. Store redacted request/response, provider request ID, HTTP status, and latency.
6. Publish accepted/approved/rejected/technical-failure events.

### 20.4 Inbound DLT callback

`POST /internal/v1/dlt/template-mapping/callbacks/{provider}`

`provider` is `vi` or `bsnl`. Required headers: `Signature`, `Signature-Input`, `Content-Digest`, `X-Sent-At`, `X-Provider-Event-ID`. Signature uses the configured provider public key over method, path, digest, timestamp, and event ID.

```json
{
  "provider_event_id": "vi_evt_991",
  "provider_request_id": "vi_7788",
  "mapping_request_id": "mr_01",
  "idempotency_key": "mr_01:1",
  "status": "APPROVED",
  "business_code": null,
  "business_message": null,
  "occurred_at": "2026-07-28T11:03:00Z"
}
```

Rules:

1. Reject missing/invalid signatures with `401`.
2. Reject timestamps older/newer than 5 minutes with `401 CALLBACK_TIMESTAMP_INVALID`, except an authenticated reconciliation endpoint may ingest older provider results.
3. Persist `provider_event_id` under a unique (`provider`, `provider_event_id`) constraint before state processing.
4. Duplicate identical event returns the original `202`; duplicate ID with a different digest returns `409 CALLBACK_EVENT_CONFLICT` and alerts Security.
5. Match `provider_request_id`, `mapping_request_id`, and idempotency key; mismatch returns `422 CALLBACK_REFERENCE_MISMATCH`.
6. A terminal state cannot be contradicted. Duplicate/late equivalent results are ignored with an audit event; conflicting terminal results enter reconciliation and never change effective mapping automatically.
7. Store redacted payload, digest, signature key ID, receipt time, processing result, and correlation ID.

`202`:

```json
{ "api_version": "1", "correlation_id": "corr_01", "accepted": true, "duplicate": false }
```

### 20.5 Retries

- Retry network, timeout, HTTP 429, and 5xx.
- Backoff: 1m, 5m, 15m, 1h, 4h, then every 6h through 24h.
- Honor `Retry-After`.
- Do not retry provider business rejection automatically.
- After retry exhaustion, transition to `DLT_OPERATIONAL_FAILED`, move the command to DLQ, and alert.
- Manual retry uses the same idempotency key.

### 20.6 Operational recovery

`POST /v1/template-mapping/requests/{mapping_request_id}:retry-dlt`

Authorization: Super Admin or DLT Support; request must be `DLT_OPERATIONAL_FAILED`. Requires `If-Match` and `Idempotency-Key`.

```json
{ "reason": "Provider connectivity restored" }
```

Reason length 20–500. Server executes `ST-022`; `202` returns request state `DLT_WRITE_RETRY` and next attempt. Failed revalidation returns `422` with §18 error and leaves state unchanged.

### 20.7 Finalization

On DLT approval:

- Append DLT approval decision.
- Mark request `DLT_APPROVED`.
- Atomically create/update effective mapping.
- Supersede prior effective request.
- Emit `template_lob_mapping.effective.v1`.

On DLT rejection:

- Append rejection.
- Preserve prior effective mapping.
- Show `SCR-023`.

---

## 21. Consent safety and PII

This feature configures LOB routing; it does not grant, revoke, or imply subscriber consent.

1. Downstream promotional communication must continue to call the existing consent-check API scoped by Purpose, Channel, subscriber, and effective LOB.
2. Missing/errored consent checks fail closed and block communication.
3. Mapping changes never mutate consent grants/revocations.
4. Existing grant/revoke parity and affirmative-action requirements remain unchanged.
5. No pre-ticked acknowledgement is permitted in this feature.
6. Template message text may contain placeholders but must not contain resolved subscriber PII in AI inputs.
7. MSISDN is not required or accepted by mapping APIs. If support logs contain it from external correlation, mask all but the final four digits.
8. Tenant data must not cross AI retrieval indexes.
9. All state changes are append-only and include actor, reason, timestamp, and correlation ID.

Applicable consent operations remain owned by the Consent service:

- Grant consent
- Revoke consent
- Check consent
- Consent summary
- List by date
- List by MSISDN
- List by LOB

No new UI/backend action in this feature invokes those operations.

---

## 22. Empty, loading, error, permission, success, and concurrency coverage

### Empty

- Zero templates, zero eligible LOBs, zero unmapped, zero mapped, zero pending, zero rejected, no AI suggestions, no search result, no filter result.

### Loading

- Dashboard skeleton, list skeleton, AI progress, submit spinner, registrar bulk action progress, DLT retry state.

### Errors

- Dashboard/summary fetch.
- List fetch.
- AI create/status/chunk/refresh/cancel.
- Draft save.
- Submission preflight per entity.
- Registrar fetch/approve/reject/partial.
- DLT technical/business.
- Download report.

### Permission

- Read-only dashboard.
- Write action 403.
- Registrar-only routes.
- Cross-tenant deep links.

### Success

- Draft saved.
- Drag/drop draft changed/undone.
- AI complete.
- Submission full/partial.
- Registrar full/partial.
- DLT approved.

### Concurrency/idempotency

- Double-click submit.
- Browser retry after timeout.
- Two users edit same draft.
- LOB/template changes between review and submit.
- Duplicate registrar webhook.
- Duplicate outbox event.
- DLT timeout followed by late success.

---

## 23. Notifications

- In-app and email for AI job complete/failed.
- In-app for Consent OS/DLT verdict.
- Admin alert for DLT retry exhaustion.
- Notification links to authorized request detail.
- No template message content in email.

---

## 24. Analytics and observability

### Product events

- `mapping_dashboard_viewed`
- `mapping_tab_selected`
- `mapping_search_used`
- `mapping_filters_applied`
- `mapping_setup_cta_clicked`
- `ai_confirmation_viewed`
- `ai_incomplete_lob_continued`
- `ai_job_started|completed|failed|cancelled`
- `ai_suggestion_viewed|accepted|overridden|refreshed`
- `mapping_dragged`
- `mapping_draft_saved`
- `mapping_submission_started|completed|partial|failed`
- `registrar_bulk_action_started|completed|partial|failed`
- `dlt_mapping_approved|rejected|retrying|exhausted`

Every event includes enterprise ID, actor role, correlation ID, source surface, counts, and versions; never resolved PII or full template text.

### Technical metrics

- API latency/error by endpoint.
- AI queue/run duration and chunk lag.
- Suggestion acceptance/override and stale rate.
- Delta affected ratio and avoided LLM calls.
- Open-request lock conflicts.
- Consent OS SLA age.
- DLT latency, rejection, retry, and DLQ rate by provider.
- Count reconciliation drift; alert if summary/list predicates disagree.

### Logs/traces

- Distributed trace from enterprise submit through Registrar and DLT.
- Structured logs with stable error codes.
- Audit store retention follows enterprise regulatory policy; minimum 7 years unless Legal specifies longer.

---

## 25. Accessibility and responsive behavior

- WCAG 2.2 AA.
- All controls keyboard operable with visible focus.
- Drag/drop has dialog-based keyboard/touch equivalent.
- Charts have text summaries and accessible values.
- Status is never color-only.
- Modals trap focus, announce title/description, return focus to trigger, and support Escape unless a critical write is in flight.
- Tables expose headers and selection state.
- Tooltips are available on focus, not hover only.
- Respect reduced motion.
- At <1024 px, replace desktop sidebar with accessible drawer navigation.
- At <768 px, charts stack; LOB master-detail becomes sequential selector + list; wide tables become cards with the same data/actions.
- Long LOB/template names wrap or truncate with accessible full-value disclosure.

---

## 26. Security and data controls

- TLS in transit and platform encryption at rest.
- Service-to-service authentication and signed callbacks.
- Tenant-scoped authorization on every query and mutation.
- CSRF protection for browser writes.
- Rate limits on AI job creation, submit, and registrar bulk actions.
- Malware/content controls on report downloads; CSV upload is absent.
- AI provider must not train on enterprise data and must meet approved regional-residency policy.
- Prompt-injection defense: template/LOB text is untrusted data, never executable instruction.
- Secrets and provider credentials remain in managed secret storage.

---

## 27. Acceptance criteria

### Entry and confirmation

- **AC-001:** Given at least one eligible LOB, when the user clicks Map templates from setup, then `SCR-002` or `SCR-003` opens without an intermediate page.
- **AC-002:** Given no eligible LOB, when setup renders, then mapping is blocked with `SCR-004`.
- **AC-003:** Given Draft/Pending LOBs, when the user starts AI mapping, then `SCR-003` names the excluded count and offers Continue without an acknowledgement checkbox.
- **AC-004:** Given `SCR-002` or `SCR-003` is open, when the modal renders, then the primary action is enabled immediately with no acknowledgement checkbox.
- **AC-005:** Given a confirmation modal, when the user clicks the primary action, then one idempotent AI job is created/reused and `SCR-005` opens.
- **AC-006:** Given left navigation, when Promo Template Mapping is clicked, then `SCR-013` opens.

### AI generation and refresh

- **AC-007:** Given an inventory containing templates with mixed approval and operational statuses, when an AI job runs, then only promotional templates that are `APPROVED`, `ACTIVE`, non-blacklisted, same-enterprise, and free of open requests are included.
- **AC-008:** Given an AI job, when progress changes, then `SCR-005` displays real backend stage/progress and supports reduced motion.
- **AC-009:** Given a queued or running AI job, when the user leaves `SCR-005` without confirming cancellation, then the job continues in the background.
- **AC-010:** Given cancel confirmation, when Cancel is confirmed twice, then one cancellation occurs.
- **AC-011:** Given an AI job reaches completion, when its terminal result is displayed, then `SCR-008` reports suggestion, needs-review, and no-match counts.
- **AC-012:** Given an AI job fails, when its terminal result is displayed, then `SCR-006` shows retryability and correlation ID and confirms that no mappings were submitted.
- **AC-013:** Given a new approved LOB, when refresh is triggered, then AI scans all eligible template embeddings but LLM-reranks only affected templates.
- **AC-014:** Given an unaffected fresh suggestion, when another LOB changes, then that suggestion remains actionable.
- **AC-015:** Given a suggestion is affected by a relevant LOB/template/model change, when the change event is processed, then the suggestion becomes stale and cannot use bypass until refreshed.
- **AC-016:** Given an eligible template’s content or header is edited, when the template event is processed, then only that template’s suggestion is invalidated and regenerated.
- **AC-017:** Given a model, prompt, embedding, taxonomy, or schema version is declared incompatible, when refresh scope is determined, then a full refresh is required and recorded.

### Dashboard

- **AC-018:** Given a consistent dashboard snapshot, when summary counts are calculated, then Mapped + Unmapped + Pending + Rejected equals Total eligible.
- **AC-019:** Given a displayed legend or tab count, when the user activates that legend/tab, then the list uses the identical canonical predicate as the displayed count.
- **AC-020:** Given an effective mapping has a pending replacement, when the dashboard classifies the template, then the template is Pending and its prior effective mapping is identified as active.
- **AC-021:** Given LOB-split data is requested, when the split is calculated, then only approved, pending, and rejected requested/effective mappings are counted and Unmapped is excluded.
- **AC-022:** Given valid search text, when the search is applied, then server search covers every field in §13.1 within the stated SLA.
- **AC-023:** Given filters, when Apply is clicked, then results and option counts follow §13.2 and page resets to 1.
- **AC-024:** Given inventory exists but the active query/filter has no matches, when list results resolve, then `SCR-015` appears instead of a genuine empty state.
- **AC-025:** Given the unfiltered canonical count for a tab is zero, when that tab resolves, then the matching copy in `SCR-014` appears.

### Manual and drag/drop mapping

- **AC-026:** Given an assignment control is opened, when its LOB options load, then only eligible LOBs are displayed.
- **AC-027:** Given a manual mapping change via drag/drop or dialog without confirming Send for approval, when the draft is saved locally, then no approval request is created until `SCR-019` confirms.
- **AC-028:** Given multiple selected templates, when one LOB is applied, then per-item validation results are returned.
- **AC-029:** Given a fresh AI suggestion, when its LOB is changed, then source becomes AI_OVERRIDDEN and bypass is removed.
- **AC-030:** Given selected AI rows, when dragged to a LOB, then drafts change but no submission occurs.
- **AC-031:** Given more than one selected row is dragged to another LOB, when the drop is attempted, then confirmation names the count, target LOB, and Consent OS consequence before any draft changes.
- **AC-032:** Given a drag change not submitted, when Undo is clicked within 10 seconds, then prior drafts are restored.
- **AC-033:** Given a keyboard or touch user selects templates, when Change mapping is used, then the dialog can perform every operation available through drag/drop.

### Submission and locking

- **AC-034:** Given an unchanged fresh AI suggestion, when submitted, then Consent OS bypass evidence is appended and routing proceeds to DLT/hold.
- **AC-035:** Given any human-changed/manual mapping, when submitted, then it enters Consent OS Pending.
- **AC-036:** Given a stale AI suggestion, when submitted, then bypass is denied; the user must refresh or submit through Consent OS review.
- **AC-037:** Given a selected LOB changes status or revision before submission, when atomic preflight runs, then the exact §18 error is returned and no invalid request is created.
- **AC-038:** Given a selected template changes status or revision before submission, when atomic preflight runs, then the exact §18 error is returned and no invalid request is created.
- **AC-039:** Given an open request, when remap is attempted, then it is blocked until verdict.
- **AC-040:** Given duplicate submission commands use the same idempotency key and body, when the server processes them, then exactly one request/result exists and every duplicate receives that result.
- **AC-041:** Given a submission batch contains both valid and invalid drafts, when atomic preflight runs per item, then valid items submit and `SCR-020` reports failures independently.
- **AC-042:** Given an effective mapping has a replacement request, when the replacement is still under review, rejected, or operationally failed, then the old mapping remains effective until replacement DLT approval.

### Registrar

- **AC-043:** Given a request qualifies for unchanged-AI bypass, when draft-to-request conversion commits, then no Consent OS work item is created.
- **AC-044:** Given a Consent OS request is opened, when Registrar detail loads, then it shows immutable template/LOB revisions and all required evidence.
- **AC-045:** Given a Registrar chooses Reject, when the decision is submitted, then an allowed reason code and a 20–500 character reason are mandatory.
- **AC-046:** Given a Registrar submits a bulk approval/rejection, when items are processed, then each request receives an independent append-only decision.
- **AC-047:** Given a bulk command has partial failure, when results are returned, then successful decisions remain committed and only failed IDs are retryable.
- **AC-048:** Given an already-decided request is included in a repeated identical command, when the server evaluates it, then the prior result is returned without a contradictory decision.

### DLT

- **AC-049:** Given Consent OS approval or bypass for VI/BSNL, when the approval transaction commits, then exactly one idempotent DLT outbox event is emitted.
- **AC-050:** Given a request targets Airtel/Jio while its adapter is unavailable, when Consent OS approval/bypass completes, then the request enters DLT Integration Pending and is not falsely marked approved.
- **AC-051:** Given a retryable DLT technical error, when dispatch fails, then retries follow §20.5 and the request remains in a technical state.
- **AC-052:** Given the DLT returns a business rejection, when the callback is validated, then no automatic retry occurs and the prior effective mapping remains.
- **AC-053:** Given the DLT returns a valid approval, when finalization commits, then the effective mapping switches atomically and the old request is superseded.
- **AC-054:** Given duplicate, replayed, or late DLT callbacks, when signature/deduplication and state rules run, then at most one final transition occurs and conflicting terminal results enter reconciliation.
- **AC-055:** Given the template, LOB, request, or evidence becomes invalid immediately before DLT write, when dispatch preflight runs, then dispatch fails closed to `DLT_OPERATIONAL_FAILED` and Support is alerted.

### Permission, consent, audit, and PII

- **AC-056:** Given Viewer role, when a write is attempted, then server returns 403 and no state changes.
- **AC-057:** Given a request contains cross-tenant IDs, when authorization runs, then no foreign metadata is disclosed.
- **AC-058:** Given any mapping or approval transition, when the transition commits, then actor, reason, timestamp, revisions, and correlation ID are appended.
- **AC-059:** Given any mapping activity, when its transaction completes, then no subscriber consent record is created, changed, or deleted.
- **AC-060:** Given downstream communication has a missing or errored consent check, when send eligibility is evaluated, then communication is blocked.
- **AC-061:** Given an AI payload, log, or event is produced, when it is serialized or persisted, then it contains no resolved MSISDN or subscriber PII.

### UX and non-functional

- **AC-062:** Given an inventory of 1,000,000 templates, when dashboard/search operations run, then they meet §3.3 SLAs using server-side pagination.
- **AC-063:** Given reduced-motion preference is enabled, when an AI progress view renders, then animation is replaced by a static accessible view.
- **AC-064:** Given keyboard-only use, when a user performs mapping, review, or Registrar workflows, then every action is operable without drag or pointer input.
- **AC-065:** Given the viewport is below a §25 breakpoint, when navigation and master-detail screens render, then they follow §25 without action or data loss.
- **AC-066:** Given an API error reaches the UI, when error feedback is rendered, then copy identifies the safe outcome, retry path, and correlation ID where applicable.
- **AC-067:** Given summary/list canonical predicates drift, when reconciliation runs, then monitoring alerts and the UI does not silently display conflicting counts.

### Out-of-scope enforcement

- **AC-068:** Given the v1 enterprise UI is rendered, when mapping actions and routes are enumerated, then no CSV bulk-upload or upload-history action is exposed.
- **AC-069:** Given a Consent OS Registrar opens the Registrar UI, when pending requests are available, then bulk select, review, approve, and reject remain available.
- **AC-070:** Given no Airtel/Jio mapping API is available, when a request is processed or an operator attempts override, then no manual action can mark DLT approval.

### Explicitly covered branches and actions

- **AC-071:** Given zero eligible unmapped promotional templates, when setup or an AI entry point is evaluated, then `SCR-004` shows the zero-template copy and no AI job is created.
- **AC-072:** Given an AI run has completed one or more chunks but has submitted no mapping, when cancellation is confirmed, then all completed chunks are archived, no draft/request/effective mapping is created, and repeated cancellation returns the same result.
- **AC-073:** Given an AI job ends with no suitable suggestions for remaining templates, when `SCR-010` is displayed, then `Map manually` opens manual mapping and `Review LOBs` opens the authorized Brands & LOBs destination.
- **AC-074:** Given one or more drafts submit successfully, when `SCR-021` is displayed, then the next-stage breakdown is accurate, `View pending approvals` opens the Pending tab, and `Back to dashboard` opens `SCR-013`.
- **AC-075:** Given a request is rejected, when `SCR-023` is displayed, then `Remap` starts a new versioned draft while preserving the prior effective mapping and `View history` opens the complete append-only history.
- **AC-076:** Given a request is `DLT_OPERATIONAL_FAILED` and the actor is an authorized Super Admin or DLT Support user, when `Retry now` is confirmed with a valid reason, then §20.6 revalidates invariants and either moves the request to `DLT_WRITE_RETRY` or leaves it failed with exact remediation.

---

## 28. Screen/acceptance traceability

| Screen    | Exact acceptance coverage                                                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SCR-001` | `AC-001`, `AC-002`, `AC-071`                                                                                                                                                       |
| `SCR-002` | `AC-001`, `AC-004`, `AC-005`                                                                                                                                                       |
| `SCR-003` | `AC-001`, `AC-003`, `AC-004`, `AC-005`                                                                                                                                             |
| `SCR-004` | `AC-002`, `AC-071`                                                                                                                                                                 |
| `SCR-005` | `AC-005`, `AC-008`, `AC-009`, `AC-063`                                                                                                                                             |
| `SCR-006` | `AC-012`, `AC-066`                                                                                                                                                                 |
| `SCR-007` | `AC-010`, `AC-072`                                                                                                                                                                 |
| `SCR-008` | `AC-011`                                                                                                                                                                           |
| `SCR-009` | `AC-007`, `AC-014`, `AC-015`, `AC-022`, `AC-023`, `AC-026`, `AC-029`, `AC-030`, `AC-031`, `AC-032`, `AC-033`, `AC-034`, `AC-035`, `AC-036`, `AC-063`, `AC-064`, `AC-065`, `AC-066` |
| `SCR-010` | `AC-073`                                                                                                                                                                           |
| `SCR-011` | `AC-024`, `AC-066`                                                                                                                                                                 |
| `SCR-012` | `AC-013`, `AC-014`, `AC-015`, `AC-016`, `AC-017`, `AC-036`, `AC-066`                                                                                                               |
| `SCR-013` | `AC-006`, `AC-018`, `AC-019`, `AC-020`, `AC-021`, `AC-022`, `AC-023`, `AC-062`, `AC-065`, `AC-067`, `AC-068`                                                                       |
| `SCR-014` | `AC-025`                                                                                                                                                                           |
| `SCR-015` | `AC-024`, `AC-066`                                                                                                                                                                 |
| `SCR-016` | `AC-026`, `AC-027`, `AC-034`, `AC-035`, `AC-036`, `AC-037`, `AC-038`, `AC-039`, `AC-040`, `AC-056`, `AC-066`                                                                       |
| `SCR-017` | `AC-026`, `AC-028`, `AC-035`, `AC-037`, `AC-038`, `AC-039`, `AC-040`, `AC-041`, `AC-056`, `AC-064`, `AC-066`                                                                       |
| `SCR-018` | `AC-039`, `AC-042`, `AC-075`                                                                                                                                                       |
| `SCR-019` | `AC-034`, `AC-035`, `AC-036`, `AC-040`, `AC-041`, `AC-066`                                                                                                                         |
| `SCR-020` | `AC-037`, `AC-038`, `AC-039`, `AC-040`, `AC-041`, `AC-066`                                                                                                                         |
| `SCR-021` | `AC-074`                                                                                                                                                                           |
| `SCR-022` | `AC-039`, `AC-042`, `AC-049`, `AC-050`, `AC-051`, `AC-066`                                                                                                                         |
| `SCR-023` | `AC-042`, `AC-052`, `AC-075`                                                                                                                                                       |
| `SCR-024` | `AC-043`, `AC-046`, `AC-047`, `AC-048`, `AC-064`, `AC-069`                                                                                                                         |
| `SCR-025` | `AC-044`, `AC-045`, `AC-048`, `AC-064`, `AC-066`                                                                                                                                   |
| `SCR-026` | `AC-046`, `AC-047`, `AC-048`, `AC-066`                                                                                                                                             |
| `SCR-027` | `AC-049`, `AC-050`, `AC-051`, `AC-052`, `AC-053`, `AC-054`, `AC-066`                                                                                                               |
| `SCR-028` | `AC-051`, `AC-055`, `AC-066`, `AC-076`                                                                                                                                             |
| `SCR-029` | `AC-050`, `AC-070`                                                                                                                                                                 |
| `SCR-030` | `AC-056`, `AC-057`                                                                                                                                                                 |

Cross-cutting exact coverage:

- Append-only transition evidence on state-changing screens (`SCR-002`, `SCR-003`, `SCR-007`, `SCR-009`, `SCR-012`, `SCR-016`, `SCR-017`, `SCR-018`, `SCR-019`, `SCR-020`, `SCR-023`, `SCR-025`, `SCR-026`, `SCR-028`) → `AC-058`.
- Subscriber-consent isolation across all mapping screens → `AC-059`, `AC-060`.
- AI payload/log/event PII safety (`SCR-002`, `SCR-003`, `SCR-004`, `SCR-005`, `SCR-006`, `SCR-007`, `SCR-008`, `SCR-009`, `SCR-010`, `SCR-011`, `SCR-012`) → `AC-061`.
- Responsive and keyboard behavior for all interactive screens → `AC-063`, `AC-064`, `AC-065`.

Every product Figma frame must use the exact `SCR-###` identifier in its frame name or annotation.

---

## 29. Figma/prototype handoff requirements

### 29.1 Required frame set

Create or annotate one frame for every `SCR-001` through `SCR-030`. For data-dense states, variants are required for:

- Default
- Loading
- Empty
- Filtered empty
- Error
- No permission
- Success
- Long content/overflow
- Mobile

### 29.2 Required component states

For button, select, checkbox, tab, filter, row, drag target, modal, toast, and pagination:

- Default
- Hover
- Focus
- Active/selected
- Disabled
- Loading
- Error

### 29.3 Prototype corrections

The existing prototype must not be implemented literally in these areas:

1. Replace conflicting `approved`, `mapped`, and `unmapped` definitions with §9–10 (drafts/AI suggestions stay Unmapped until submitted).
2. Hide enterprise CSV Bulk Upload and Upload History from v1 production nav (screens documented in Appendix B for a later phase).
3. Keep **List / Matcher** review layouts from the prototype (`SCR-009`); remove only the Preview-state QA dropdown.
4. Make AI Filters functional and label the date filter **Last used**.
5. Replace fake 10-second AI/validation timers with backend state.
6. Do not auto-approve manual or drag/drop changes; drafts only until `SCR-019`.
7. Do not allow edits while approval is pending.
8. Replace “cannot be appealed” with the exact copy in `SCR-019`.
9. Surface rationale, alternatives, freshness, and stage-specific approval details (compact UI may put some in tooltips/detail).
10. Add mobile navigation and keyboard alternatives.
11. Do not ship the “Applies instantly” remap path; remaps always create drafts / versioned replacements.

### 29.4 Design tokens

Use the existing WiselyConsent design system tokens for color, typography, spacing, elevation, radius, focus, status, and motion. No hard-coded provider/LOB color may be the only status indicator. Design must annotate token/component names.

---

## 30. Team deliverables

### 30.1 Enterprise App Team

- Implement `SCR-001–023`, `SCR-030`, navigation, dashboard, search/filter/sort, server pagination, manual/multi mapping, AI review, drag/drop and alternatives.
- Implement canonical state projection and all APIs in §17–18.
- Implement transactional locks, idempotency, outbox, append-only audit, notifications, analytics, and reconciliation.
- Implement Consent OS Registrar UI `SCR-024–026` if owned by App; otherwise provide contracts to Registrar App owner.
- Remove/hide excluded prototype CSV and prototype-only controls.

### 30.2 AI Team

- Implement eligibility, immutable suggestions, rationale/alternatives/conflicts, version evidence, async job/chunk APIs, and failure semantics.
- Implement embedding cache, delta impact scan, selective reranking, full-refresh gates, and quality monitoring.
- Guarantee tenant isolation and no training on enterprise data.
- Provide model/prompt/embedding version compatibility policy.

### 30.3 DLT API Team

- Implement VI and BSNL adapters, signed outbox consumption, provider request/response mapping, idempotency, callback handling, retries, DLQ, and operational metrics.
- Preserve Airtel/Jio integration-pending records for later adapters.
- Provide stable business/technical error taxonomy and sandbox certification.

### 30.4 Shared dependencies

- Brands/LOB service events and revisioned API.
- DLT template inventory sync/status events.
- Enterprise RBAC.
- Consent OS Registrar service/UI.
- Notification service.
- Audit/event store.
- Analytics/observability platform.

---

## 31. Rollout and migration

1. Backfill eligible legacy promotional-template inventory read-only.
2. Enable dashboard for internal tenants; reconcile counts.
3. Enable manual draft mapping.
4. Enable AI jobs without submission; validate quality/cost.
5. Enable Consent OS submissions and registrar bulk actions.
6. Enable VI sandbox, then production.
7. Enable BSNL sandbox, then production.
8. Enable Airtel/Jio adapters later; drain integration-pending queue idempotently.

Feature flags:

- `template_lob_dashboard`
- `template_lob_manual_mapping`
- `template_lob_ai_mapping`
- `template_lob_registrar_submission`
- `template_lob_dlt_vi`
- `template_lob_dlt_bsnl`

Rollback disables new writes/jobs but preserves dashboard, pending processing, audit, and effective mappings.

---

## 32. Test strategy

- Unit tests for canonical predicates, transitions, freshness, bypass evidence, and all §18 errors.
- Contract tests for App↔AI, Registrar, VI, and BSNL.
- Property tests for one-open-request/one-effective-mapping invariants.
- Concurrency tests for double submit, two editors, late callbacks, and replacement approval.
- Scale tests at 1,000,000 templates.
- Accessibility tests plus keyboard/manual screen-reader review.
- Security tests for tenant isolation, RBAC, callback signatures, prompt injection, and PII leakage.
- Chaos tests for AI callback loss, registrar timeout, DLT timeout/late success, and outbox redelivery.
- Reconciliation tests proving metrics equal canonical list counts.

Release requires all `AC-001` through `AC-076` automated or explicitly assigned a manual test with evidence.

---

## 33. Build-readiness statement

This specification contains no unresolved product questions. The decisions in §6 are the build baseline. Any requested policy change must update the affected `ST-###`, `SCR-###`, `AC-###`, API contracts, copy, and Figma frames before implementation.

---

## Appendix A — Prototype screen coverage matrix

Source folder: `LOB-Template Mapping` (React `src/` is normative for layout; `promo-template-mapping/` HTML is legacy parity only).

| Prototype surface | Route / trigger | Spec coverage |
|-------------------|-----------------|---------------|
| Dashboard | `/template-mapping` | `SCR-013`, `SCR-014`, `SCR-015`, §10, §13 |
| Map Templates → AI suggested mapping | Opens confirm → `/template-mapping/run?mode=ai` | `SCR-002` / `SCR-003` (no checkbox), then `SCR-005` |
| AI blocked / zero eligible | (must be added if missing in prototype) | `SCR-004` |
| AI loading scene | `/template-mapping/run` while job running | `SCR-005` |
| Drop / cancel run | Back during loading | `SCR-007` (align copy to spec) |
| AI job failed / partial | (must be added if missing) | `SCR-006` |
| AI suggestions ready | `mapping-complete-dialog.tsx` | `SCR-008` (align counts/CTAs to spec) |
| AI review List / Matcher | `/template-mapping/run` after job | `SCR-009` |
| No Mapping bucket, confidence chips, selection cart, per-LOB Send | `mapping-matcher-view.tsx` | `SCR-009` |
| Review filtered / load empty | matcher empty states | `SCR-011`, load-error branch of `SCR-009` |
| No AI suggestions | review empty | `SCR-010` |
| Stale suggestions banner | (must be added if missing) | `SCR-012` |
| Manual Assign / Change LOB | `lob-assign-dialog.tsx` single | `SCR-016` |
| Map Selected / Change mapping bulk | selection cart → dialog | `SCR-017` |
| Versioned remap | Edit on effective mapping | `SCR-018` (replace instant-apply preview) |
| Send for Approval | `send-for-approval-dialog.tsx` | `SCR-019` (keep routing summary in spec) |
| Submission failure / success | (partially via `submitted-for-approval-dialog.tsx`) | `SCR-020`, `SCR-021` |
| Pending / Rejected detail | dashboard tabs + badges | `SCR-022`, `SCR-023` (expand stage detail as needed) |
| Registrar queue / detail / bulk | not in this prototype | `SCR-024`–`SCR-026` |
| DLT pending / retry / integration hold | not fully in prototype | `SCR-027`–`SCR-029` |
| No permission | not in prototype | `SCR-030` |
| Setup checklist | not on `/` (redirects to dashboard) | `SCR-001` (owned by Home/setup elsewhere) |
| Bulk upload + validating + result | `/template-mapping/run?mode=bulk` | **Deferred — Appendix B** |
| Upload history | `/template-mapping/upload-history` | **Deferred — Appendix B** |
| Preview state sidebar | `mapping-preview-store.ts` | Prototype QA only — do not ship |
| Migration Approvals | `/migration-approvals` | Out of this feature |

Every in-scope prototype interaction above must have a matching SCR, AC, and (where applicable) API contract before build sign-off.

---

## Appendix B — Deferred CSV bulk upload (prototype reference)

Enterprise CSV bulk upload remains **out of scope for v1**. The following prototype screens are preserved here so a future phase can reuse them without redesign:

| Step | Route / UI | Key labels |
|------|------------|------------|
| Upload | `/template-mapping/run?mode=bulk` · `bulk-mapping-flow.tsx` | `Bulk upload mapping`, drop CSV, `Choose file`, `Download template (CSV)`, columns `template_id` + `lob_id`, max 10 MB |
| Validating | same | `Processing your data`, structure/ID/duplicate checks |
| Validation result | same | `Validation result`, errors by type, valid rows, `Re-upload file`, `Submit for approval` |
| Success | `submitted-for-approval-dialog.tsx` | `Submitted for Approval`, `Back to mapping` |
| History | `/template-mapping/upload-history` | `Upload History`, volume downloads, status Completed/Processing/Failed |

v1 production must hide `Bulk upload` from the `Map Templates` menu and remove upload-history nav entry points.

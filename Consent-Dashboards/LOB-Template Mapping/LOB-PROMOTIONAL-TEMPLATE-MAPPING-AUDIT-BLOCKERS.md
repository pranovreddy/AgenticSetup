# Remaining Audit Blockers

**Audit status:** NOT READY  
**Specification:** `LOB-PROMOTIONAL-TEMPLATE-MAPPING-SPEC.md`

## Specification blockers

1. Clarify that the remap dialog creates a replacement **draft**, not a request.
2. Resolve the DLT Support permission/cancellation inconsistency.
3. Add certified VI/BSNL endpoints, authentication, status/error mappings, and reconciliation contracts.
4. Define complete AI event payloads for chunk, partial, completion, failure, and cancellation events.
5. Define the failed-scope item schema and AI retry endpoint.
6. Lock the AI candidate threshold and model/prompt/embedding compatibility policy.
7. Add action-level acceptance criteria for:
   - Retry failed AI scope
   - Download report
   - Discard stale suggestions
   - Submission-failure actions

## Figma and prototype blockers

1. No complete Figma frame set exists for `SCR-001` through `SCR-030`.
2. The prototype still exposes excluded CSV Bulk Upload and Upload History.
3. The intended drag/drop rule is clear, but the prototype implementation is not aligned: drag/drop calls `remapTemplates(...)`, whose mock store sets `approved: true`, and some review paths call `approveTemplates(...)` after remapping. Drag/drop must instead update an editable `MappingDraft` only; Consent OS routing starts only after an explicit `Send for approval`.
4. Prototype AI progress uses a simulated ten-second timer and drop-on-leave behavior.
5. AI review filters, rationale, alternatives, evidence, and freshness states are incomplete.
6. Submission and completion dialog copy conflicts with the specification.
7. Prototype-only Preview State and Review Layout controls remain exposed.
8. Mobile navigation, keyboard alternatives, and reduced-motion designs are incomplete.

## Closure criteria

The audit can be rerun after:

- The seven specification blockers above are resolved.
- Certified VI/BSNL contracts are supplied.
- Figma/prototype frames are updated and annotated with matching `SCR-###` identifiers.

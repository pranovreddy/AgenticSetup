import { useSyncExternalStore } from "react";

/**
 * Prototype preview states for Promo Template Mapping.
 * Each state is scoped to one or more pages so the sidebar
 * dropdown only lists what applies to the current surface.
 */

export type MappingPreviewPage = "inventory" | "review" | "bulk" | "history";

export type MappingPreviewState =
  | "default"
  // Inventory
  | "empty-mapped"
  | "empty-unmapped"
  | "empty-pending"
  | "empty-rejected"
  | "inventory-filtered-empty"
  | "inventory-load-error"
  // AI review
  | "empty-suggestions"
  | "empty-no-mapping"
  | "empty-high-confidence"
  | "empty-needs-review"
  | "review-filtered-empty"
  | "all-sent-for-approval"
  | "review-load-error"
  // DLT technical failure (SCR-028)
  | "dlt-failure-bulk-all"
  | "dlt-failure-bulk-partial"
  | "dlt-failure-single"
  // Submission preflight failure (SCR-020 / C5)
  | "preflight-failure-all"
  | "preflight-failure-partial"
  | "preflight-failure-single"
  // Bulk
  | "bulk-upload-error-format"
  | "bulk-upload-error-size"
  | "bulk-upload-error-parse"
  | "bulk-result-all-valid"
  | "bulk-result-all-errors"
  | "bulk-result-mixed"
  // History
  | "history-empty"
  | "history-load-error"
  // Shared remap behaviors (inventory + review)
  | "remap-reopens-approval";

export type MappingPreviewMeta = {
  value: MappingPreviewState;
  label: string;
  hint: string;
  pages: MappingPreviewPage[];
};

export const MAPPING_PREVIEW_STATES: MappingPreviewMeta[] = [
  {
    value: "default",
    label: "Default data",
    hint: "Live seed inventory and queues",
    pages: ["inventory", "review", "bulk", "history"],
  },

  // —— Inventory ——
  {
    value: "empty-mapped",
    label: "Empty · Mapped",
    hint: "Mapped tab has nothing to show",
    pages: ["inventory"],
  },
  {
    value: "empty-unmapped",
    label: "Empty · Unmapped",
    hint: "All templates are already mapped",
    pages: ["inventory"],
  },
  {
    value: "empty-pending",
    label: "Empty · Pending approval",
    hint: "Nothing waiting on regulator review",
    pages: ["inventory"],
  },
  {
    value: "empty-rejected",
    label: "Empty · Rejected",
    hint: "No regulator rejections yet",
    pages: ["inventory"],
  },
  {
    value: "inventory-filtered-empty",
    label: "Filtered to zero",
    hint: "Inventory exists but filters hide everything",
    pages: ["inventory"],
  },
  {
    value: "inventory-load-error",
    label: "Load error",
    hint: "Couldn’t load the template inventory",
    pages: ["inventory"],
  },

  // —— AI review ——
  {
    value: "empty-suggestions",
    label: "Empty · Suggestions",
    hint: "No open AI mapping suggestions",
    pages: ["review"],
  },
  {
    value: "empty-no-mapping",
    label: "Empty · No Mapping",
    hint: "No Mapping bucket has no templates",
    pages: ["review"],
  },
  {
    value: "empty-high-confidence",
    label: "Empty · High confidence",
    hint: "No high-confidence suggestions in this LOB",
    pages: ["review"],
  },
  {
    value: "empty-needs-review",
    label: "Empty · Needs review",
    hint: "Nothing needs review in this LOB",
    pages: ["review"],
  },
  {
    value: "review-filtered-empty",
    label: "Filtered to zero",
    hint: "Search or filters hide every template",
    pages: ["review"],
  },
  {
    value: "all-sent-for-approval",
    label: "All sent for approval",
    hint: "Every suggestion was already submitted",
    pages: ["review"],
  },
  {
    value: "review-load-error",
    label: "Load error",
    hint: "Couldn’t load mapping suggestions",
    pages: ["review"],
  },

  // —— DLT technical failure (SCR-028) ——
  {
    value: "dlt-failure-bulk-all",
    label: "DLT failure · Bulk all",
    hint: "Every mapping in a bulk send fails DLT write",
    pages: ["inventory", "review"],
  },
  {
    value: "dlt-failure-bulk-partial",
    label: "DLT failure · Bulk partial",
    hint: "Some selected mappings fail DLT write; others succeed",
    pages: ["inventory", "review"],
  },
  {
    value: "dlt-failure-single",
    label: "DLT failure · Single",
    hint: "One template submit fails DLT write",
    pages: ["inventory", "review"],
  },

  // —— Submission preflight failure (SCR-020) ——
  {
    value: "preflight-failure-all",
    label: "Preflight · All failed",
    hint: "Every draft fails atomic preflight (§18); none submitted",
    pages: ["inventory", "review"],
  },
  {
    value: "preflight-failure-partial",
    label: "Preflight · Partial",
    hint: "Some drafts submit; others return §18 errors (SCR-020)",
    pages: ["inventory", "review"],
  },
  {
    value: "preflight-failure-single",
    label: "Preflight · Single failed",
    hint: "One draft fails eligibility preflight",
    pages: ["inventory", "review"],
  },

  // —— Bulk ——
  {
    value: "bulk-upload-error-format",
    label: "Upload error · Format",
    hint: "Non-CSV file rejected on upload",
    pages: ["bulk"],
  },
  {
    value: "bulk-upload-error-size",
    label: "Upload error · Size",
    hint: "File larger than 10 MB",
    pages: ["bulk"],
  },
  {
    value: "bulk-upload-error-parse",
    label: "Upload error · Parse",
    hint: "CSV couldn’t be read or is missing columns",
    pages: ["bulk"],
  },
  {
    value: "bulk-result-all-valid",
    label: "Result · All valid",
    hint: "Validation passed with no errors",
    pages: ["bulk"],
  },
  {
    value: "bulk-result-all-errors",
    label: "Result · All errors",
    hint: "Every row failed validation",
    pages: ["bulk"],
  },
  {
    value: "bulk-result-mixed",
    label: "Result · Mixed",
    hint: "Some valid rows and some errors",
    pages: ["bulk"],
  },

  // —— History ——
  {
    value: "history-empty",
    label: "Empty history",
    hint: "No bulk uploads yet",
    pages: ["history"],
  },
  {
    value: "history-load-error",
    label: "Load error",
    hint: "Couldn’t load upload history",
    pages: ["history"],
  },

  // —— Remap (inventory + review) ——
  {
    value: "remap-reopens-approval",
    label: "Remap reopens approval",
    hint: "Changing LOB needs re-approval (SCR-018)",
    pages: ["inventory", "review"],
  },
];

const PREVIEW_VALUE_SET = new Set<string>(MAPPING_PREVIEW_STATES.map((s) => s.value));

function previewFromUrl(): MappingPreviewState {
  if (typeof window === "undefined") return "default";
  const value = new URLSearchParams(window.location.search).get("preview");
  if (value && PREVIEW_VALUE_SET.has(value)) return value as MappingPreviewState;
  return "default";
}

let state: MappingPreviewState = previewFromUrl();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getMappingPreviewState(): MappingPreviewState {
  return state;
}

export function setMappingPreviewState(next: MappingPreviewState) {
  if (state === next) return;
  state = next;
  emit();
}

export function useMappingPreviewState() {
  return useSyncExternalStore(subscribe, getMappingPreviewState, getMappingPreviewState);
}

export function resolveMappingPreviewPage(
  pathname: string,
  search: unknown,
): MappingPreviewPage | null {
  if (!pathname.startsWith("/template-mapping")) return null;
  if (pathname.startsWith("/template-mapping/state-catalog")) return null;
  if (pathname.startsWith("/template-mapping/upload-history")) return "history";
  if (pathname.startsWith("/template-mapping/run")) {
    const mode =
      typeof search === "object" && search && "mode" in search
        ? (search as { mode?: string }).mode
        : undefined;
    return mode === "bulk" ? "bulk" : "review";
  }
  return "inventory";
}

export function previewStatesForPage(page: MappingPreviewPage): MappingPreviewMeta[] {
  return MAPPING_PREVIEW_STATES.filter((s) => s.pages.includes(page));
}

export function isPreviewValidForPage(
  preview: MappingPreviewState,
  page: MappingPreviewPage,
): boolean {
  return previewStatesForPage(page).some((s) => s.value === preview);
}

/** Legacy / shared helpers used across inventory + review. */
export function previewHidesAiSuggestions(preview: MappingPreviewState) {
  return preview === "empty-suggestions" || preview === "all-sent-for-approval";
}

export function previewHidesUnmapped(preview: MappingPreviewState) {
  return preview === "empty-unmapped";
}

export function previewForcesFilteredEmpty(preview: MappingPreviewState) {
  return preview === "inventory-filtered-empty" || preview === "review-filtered-empty";
}

export function previewRemapBehavior(
  preview: MappingPreviewState,
): "reopens" | "default" {
  if (preview === "remap-reopens-approval") return "reopens";
  return "default";
}

export function previewForcesInventoryTabEmpty(
  preview: MappingPreviewState,
  tab: "active" | "pending" | "rejected" | "mapped" | "unmapped",
) {
  if (preview === "empty-mapped" && (tab === "mapped" || tab === "active")) {
    return true;
  }
  if (preview === "empty-unmapped" && (tab === "unmapped" || tab === "active")) {
    return true;
  }
  if (preview === "empty-pending" && tab === "pending") return true;
  if (preview === "empty-rejected" && tab === "rejected") return true;
  return false;
}

export function previewInventoryLoadError(preview: MappingPreviewState) {
  return preview === "inventory-load-error";
}

export function previewReviewLoadError(preview: MappingPreviewState) {
  return preview === "review-load-error";
}

export function previewHidesNoMapping(preview: MappingPreviewState) {
  return preview === "empty-no-mapping";
}

export function previewHidesHighConfidence(preview: MappingPreviewState) {
  return preview === "empty-high-confidence";
}

export function previewHidesNeedsReview(preview: MappingPreviewState) {
  return preview === "empty-needs-review";
}

export function previewAllSentForApproval(preview: MappingPreviewState) {
  return preview === "all-sent-for-approval";
}

export type BulkPreviewMode =
  | "default"
  | "upload-error-format"
  | "upload-error-size"
  | "upload-error-parse"
  | "result-all-valid"
  | "result-all-errors"
  | "result-mixed";

export function previewBulkMode(preview: MappingPreviewState): BulkPreviewMode {
  switch (preview) {
    case "bulk-upload-error-format":
      return "upload-error-format";
    case "bulk-upload-error-size":
      return "upload-error-size";
    case "bulk-upload-error-parse":
      return "upload-error-parse";
    case "bulk-result-all-valid":
      return "result-all-valid";
    case "bulk-result-all-errors":
      return "result-all-errors";
    case "bulk-result-mixed":
      return "result-mixed";
    default:
      return "default";
  }
}

export function previewHistoryEmpty(preview: MappingPreviewState) {
  return preview === "history-empty";
}

export function previewHistoryLoadError(preview: MappingPreviewState) {
  return preview === "history-load-error";
}

/** SCR-028 DLT technical failure preview variants. */
export type DltFailurePreviewMode = "bulk-all" | "bulk-partial" | "single";

export function previewDltFailureMode(
  preview: MappingPreviewState,
): DltFailurePreviewMode | null {
  switch (preview) {
    case "dlt-failure-bulk-all":
      return "bulk-all";
    case "dlt-failure-bulk-partial":
      return "bulk-partial";
    case "dlt-failure-single":
      return "single";
    default:
      return null;
  }
}

export function previewForcesDltFailureTab(preview: MappingPreviewState) {
  return previewDltFailureMode(preview) != null;
}

/**
 * Stable mock failure metadata for SCR-028 previews.
 * `indexAmongScope` is the 0-based index within the submitted/pending set.
 */
export function previewDltFailureForIndex(
  mode: DltFailurePreviewMode,
  indexAmongScope: number,
  scopeSize: number,
): { failed: boolean; code: string; dlt: string; correlationId: string; nextRetry: string } {
  const dlt = indexAmongScope % 2 === 0 ? "VI" : "BSNL";
  const code =
    indexAmongScope % 3 === 0
      ? "DLT_TIMEOUT"
      : indexAmongScope % 3 === 1
        ? "DLT_UNAVAILABLE"
        : "DLT_WRITE_REJECTED";
  const correlationId = `dlt-corr-${String(1000 + indexAmongScope).padStart(4, "0")}`;
  const nextRetry = "in ~15 min";

  if (mode === "bulk-all") {
    return { failed: true, code, dlt, correlationId, nextRetry };
  }
  if (mode === "single") {
    return {
      failed: indexAmongScope === 0 || scopeSize === 1,
      code,
      dlt,
      correlationId,
      nextRetry,
    };
  }
  // partial — fail odd indices so mixed selections stay mixed
  return {
    failed: scopeSize === 1 ? true : indexAmongScope % 2 === 1,
    code,
    dlt,
    correlationId,
    nextRetry,
  };
}

export type DltFailureResultItem = {
  id: string;
  title: string;
  dlt: string;
  code: string;
  correlationId: string;
};

/** Split a submitted id list into succeeded vs failed under the active DLT failure preview. */
export function previewSplitDltFailures(
  mode: DltFailurePreviewMode,
  items: { id: string; title: string }[],
): { succeeded: DltFailureResultItem[]; failed: DltFailureResultItem[] } {
  const succeeded: DltFailureResultItem[] = [];
  const failed: DltFailureResultItem[] = [];
  items.forEach((item, index) => {
    const meta = previewDltFailureForIndex(mode, index, items.length);
    const row: DltFailureResultItem = {
      id: item.id,
      title: item.title,
      dlt: meta.dlt,
      code: meta.code,
      correlationId: meta.correlationId,
    };
    if (meta.failed) failed.push(row);
    else succeeded.push(row);
  });
  return { succeeded, failed };
}

/** SCR-020 submission preflight failure preview variants. */
export type PreflightFailurePreviewMode = "all" | "partial" | "single";

export function previewPreflightFailureMode(
  preview: MappingPreviewState,
): PreflightFailurePreviewMode | null {
  switch (preview) {
    case "preflight-failure-all":
      return "all";
    case "preflight-failure-partial":
      return "partial";
    case "preflight-failure-single":
      return "single";
    default:
      return null;
  }
}

/** §18 preflight codes + user-facing message and remediation for SCR-020 demos. */
const PREFLIGHT_ERROR_FIXTURES = [
  {
    code: "LOB_INACTIVE",
    message: "The selected LOB is inactive. Reactivate and approve it, or choose another LOB.",
    remediation: "Pick an approved active LOB, then send again.",
  },
  {
    code: "LOB_REVISION_CHANGED",
    message:
      "The LOB changed after this mapping was prepared. Review the latest LOB details and try again.",
    remediation: "Reload the LOB, confirm the mapping, then send again.",
  },
  {
    code: "TEMPLATE_ALREADY_PENDING",
    message:
      "This template already has a mapping awaiting a verdict. It cannot be remapped yet.",
    remediation: "Wait for the open request to finish, or withdraw it if allowed.",
  },
  {
    code: "TEMPLATE_REVISION_CHANGED",
    message:
      "The template changed after this mapping was prepared. Review the latest template and try again.",
    remediation: "Review the updated template text, then create a new draft.",
  },
  {
    code: "LOB_BLACKLISTED",
    message: "The selected LOB is blacklisted and cannot receive template mappings.",
    remediation: "Choose another approved LOB that is not blacklisted.",
  },
  {
    code: "DRAFT_VERSION_CONFLICT",
    message: "Another user changed this draft. Reload the latest version and try again.",
    remediation: "Reload the draft and reconfirm the mapping before sending.",
  },
] as const;

export type PreflightFailureResultItem = {
  id: string;
  title: string;
  code: string;
  message: string;
  remediation: string;
  retryable: boolean;
};

export function previewPreflightFailureForIndex(
  mode: PreflightFailurePreviewMode,
  indexAmongScope: number,
  scopeSize: number,
): { failed: boolean } & Omit<PreflightFailureResultItem, "id" | "title"> {
  const fixture = PREFLIGHT_ERROR_FIXTURES[indexAmongScope % PREFLIGHT_ERROR_FIXTURES.length]!;
  const base = {
    code: fixture.code,
    message: fixture.message,
    remediation: fixture.remediation,
    retryable: fixture.code !== "LOB_BLACKLISTED" && fixture.code !== "TEMPLATE_ALREADY_PENDING",
  };

  if (mode === "all") {
    return { failed: true, ...base };
  }
  if (mode === "single") {
    return {
      failed: indexAmongScope === 0 || scopeSize === 1,
      ...base,
    };
  }
  // partial — fail odd indices so mixed selections stay mixed
  return {
    failed: scopeSize === 1 ? true : indexAmongScope % 2 === 1,
    ...base,
  };
}

/** Split a submit batch into succeeded vs preflight-failed under the active SCR-020 preview. */
export function previewSplitPreflightFailures(
  mode: PreflightFailurePreviewMode,
  items: { id: string; title: string }[],
): { succeeded: { id: string; title: string }[]; failed: PreflightFailureResultItem[] } {
  const succeeded: { id: string; title: string }[] = [];
  const failed: PreflightFailureResultItem[] = [];
  items.forEach((item, index) => {
    const meta = previewPreflightFailureForIndex(mode, index, items.length);
    if (meta.failed) {
      failed.push({
        id: item.id,
        title: item.title,
        code: meta.code,
        message: meta.message,
        remediation: meta.remediation,
        retryable: meta.retryable,
      });
    } else {
      succeeded.push(item);
    }
  });
  return { succeeded, failed };
}

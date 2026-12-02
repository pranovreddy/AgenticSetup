import type {
  DltFailureResultItem,
  PreflightFailureResultItem,
} from "@/lib/mapping-preview-store";

export const CATALOG_COUNTS = {
  sendConfirm: 24,
  submittedSingle: 1,
  submittedBulk: 24,
  mappingComplete: 86,
  concurrencyTotal: 40,
  concurrencyAlreadySent: 12,
  concurrencyRemaining: 28,
  partialSubmitted: 28,
  partialAlreadyPending: 12,
  partialFailed: 0,
  dltSucceeded: 18,
  dltFailed: 6,
  preflightSucceeded: 20,
  preflightFailed: 4,
  preflightSingleFailed: 1,
} as const;

export const CATALOG_DLT_FAILED: DltFailureResultItem[] = [
  {
    id: "2444449445",
    title: "Pre-approved PL limit",
    dlt: "JIO",
    code: "DLT_TIMEOUT",
    correlationId: "corr-dlt-7f2a",
  },
  {
    id: "3123153233",
    title: "HL tranche cashback",
    dlt: "AIRTEL",
    code: "DLT_UNAVAILABLE",
    correlationId: "corr-dlt-7f2a",
  },
  {
    id: "5828356607",
    title: "Card upgrade invite",
    dlt: "VIL",
    code: "DLT_REJECTED",
    correlationId: "corr-dlt-7f2a",
  },
  {
    id: "9210661328",
    title: "Possession gift voucher",
    dlt: "BSNL",
    code: "DLT_TIMEOUT",
    correlationId: "corr-dlt-7f2a",
  },
  {
    id: "6862486299",
    title: "Card-linked loan offer",
    dlt: "JIO",
    code: "DLT_UNAVAILABLE",
    correlationId: "corr-dlt-7f2a",
  },
  {
    id: "1729651076",
    title: "Welcome bonus activate",
    dlt: "AIRTEL",
    code: "DLT_TIMEOUT",
    correlationId: "corr-dlt-7f2a",
  },
];

export const CATALOG_DLT_SINGLE: DltFailureResultItem[] = [CATALOG_DLT_FAILED[0]!];

export const CATALOG_PREFLIGHT_FAILED: PreflightFailureResultItem[] = [
  {
    id: "2444449445",
    title: "Pre-approved PL limit",
    code: "MAP_ALREADY_PENDING",
    message: "This template already has an open approval request.",
    remediation: "Wait for the pending request to complete, or withdraw it first.",
    retryable: false,
  },
  {
    id: "3123153233",
    title: "HL tranche cashback",
    code: "LOB_INACTIVE",
    message: "The target line of business is deactivated.",
    remediation: "Remap to an active LOB, then send again.",
    retryable: true,
  },
  {
    id: "5828356607",
    title: "Card upgrade invite",
    code: "TEMPLATE_NOT_ELIGIBLE",
    message: "Template is not eligible for mapping submission.",
    remediation: "Check template status in inventory and fix eligibility.",
    retryable: true,
  },
  {
    id: "9210661328",
    title: "Possession gift voucher",
    code: "STALE_DRAFT",
    message: "Draft mapping changed since you opened this review.",
    remediation: "Refresh suggestions and review the latest mapping.",
    retryable: true,
  },
];

export const CATALOG_PREFLIGHT_SINGLE: PreflightFailureResultItem[] = [
  CATALOG_PREFLIGHT_FAILED[0]!,
];

export const CATALOG_VALID_TEMPLATE_IDS = [
  "2444449445",
  "3123153233",
  "5828356607",
  "9210661328",
  "6862486299",
];

export const CATALOG_ERROR_TYPES = [
  { type: "unknown_template", label: "Unknown Template ID", count: 3 },
  { type: "unknown_lob", label: "Unknown LOB", count: 1 },
  { type: "duplicate_template", label: "Duplicate templates", count: 2 },
] as const;

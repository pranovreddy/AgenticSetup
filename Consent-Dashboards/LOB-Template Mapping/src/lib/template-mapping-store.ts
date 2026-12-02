import { useSyncExternalStore } from "react";
import { CSV_SEED_TEMPLATES } from "./template-csv-seed";

export type Tsp = "Airtel" | "Vodafone" | "Jio" | "BSNL";
export type MappingSource = "agent" | "bulk" | "manual";

export type LobLifecycleStatus = "active" | "deactivated";

export type LobDef = {
  id: string;
  name: string;
  brand: string;
  brandColor: string;
  /** Headline inventory size for this LOB (universe). */
  universeTotal: number;
  universeAuto: number;
  universeReview: number;
  /** LOB lifecycle — deactivated LOBs stay listed; templates remain remappable. */
  lifecycleStatus: LobLifecycleStatus;
};

export type TemplateOperationalStatus =
  | "active"
  | "inactive"
  | "suspended"
  | "blacklisted";

export type TemplateMapping = {
  id: string;
  title: string;
  sample: string;
  header: string;
  tsp: Tsp;
  confidence: number;
  variables: number;
  /** LOB the agent originally bucketed this into (null if never mapped). */
  agentLobId: string | null;
  /** Current assigned LOB; null means unmapped. */
  assignedLobId: string | null;
  /** Alternate prior assignment when agent conflicts with existing mapping. */
  conflictLobName?: string;
  approved: boolean;
  source: MappingSource;
  /** Number of messages sent for this template. */
  traffic: number;
  /** ISO date (YYYY-MM-DD) when the template was last used. */
  lastUsed: string;
  /** Regulator register approval state. */
  regulatorStatus: "none" | "pending" | "rejected";
  /** Reason when regulatorStatus is rejected. */
  rejectionReason?: string;
  /**
   * Pending replacement LOB while `assignedLobId` stays the effective mapping
   * (SCR-018 / §6.8). Cleared when the replacement is approved or cancelled.
   */
  replacementLobId?: string | null;
  /** DLT / enterprise operational status for the template itself. */
  operationalStatus: TemplateOperationalStatus;
};

/** Inventory page tabs — Active (needs mapping + mapped), Pending, Rejected. */
export type TemplateListTab = "unmapped" | "mapped" | "pending" | "rejected";

/** Pseudo-LOB rail id for unassigned templates under Active. */
export const NEEDS_MAPPING_RAIL_ID = "__needs_mapping__";

export type RegulatorSubmissionSource = "ai" | "bulk";

export type MappingSnapshot = {
  templates: TemplateMapping[];
  sessionCommitted: boolean;
  lastCommitSummary: string | null;
  bulkAppliedCount: number;
  submittedForApproval: boolean;
  lastSubmissionSource: RegulatorSubmissionSource | null;
  lastSubmissionAt: string | null;
  lastSubmissionCount: number;
};

export const CONFIDENCE_THRESHOLD = 0.9;

export const LOB_CATALOG: LobDef[] = [
  {
    id: "LOB-PL-001",
    name: "Personal Loans",
    brand: "HDFC BANK",
    brandColor: "#1E3A8A",
    universeTotal: 24_812,
    universeAuto: 23_604,
    universeReview: 1_208,
    lifecycleStatus: "active",
  },
  {
    id: "LOB-HL-002",
    name: "Home Loans",
    brand: "HDFC BANK",
    brandColor: "#2563EB",
    universeTotal: 18_440,
    universeAuto: 17_902,
    universeReview: 538,
    lifecycleStatus: "active",
  },
  {
    id: "LOB-CC-003",
    name: "Credit Cards",
    brand: "HDFC BANK",
    brandColor: "#60A5FA",
    universeTotal: 41_207,
    universeAuto: 39_980,
    universeReview: 1_227,
    lifecycleStatus: "deactivated",
  },
];

export const LOB_BY_ID = Object.fromEntries(LOB_CATALOG.map((l) => [l.id, l]));
export const LOB_BY_NAME = Object.fromEntries(LOB_CATALOG.map((l) => [l.name, l]));
export const LOB_NAMES = LOB_CATALOG.map((l) => l.name);
export const KNOWN_LOB_IDS = new Set(LOB_CATALOG.map((l) => l.id));

export function isLobDeactivated(lob: LobDef | string | null | undefined) {
  if (!lob) return false;
  const def = typeof lob === "string" ? LOB_BY_ID[lob] : lob;
  return def?.lifecycleStatus === "deactivated";
}

export function statusOf(t: TemplateMapping): "auto" | "review" | "unmapped" {
  if (!t.assignedLobId) return "unmapped";
  if (t.approved) return "auto";
  return t.confidence >= CONFIDENCE_THRESHOLD ? "auto" : "review";
}

export function isMapped(t: TemplateMapping) {
  return Boolean(t.assignedLobId && KNOWN_LOB_IDS.has(t.assignedLobId));
}

/** Templates still needing a LOB assignment (Unmapped inventory tab). */
export function needsMapping(t: TemplateMapping) {
  return templateListTab(t) === "unmapped";
}

/** Count of unassigned templates on the Unmapped tab. */
export function needsMappingCount(templates: TemplateMapping[]) {
  return templates.filter(needsMapping).length;
}

/** Last effective LOB used by consent checks (assigned until replacement is DLT-approved). */
export function hasEffectiveMapping(t: TemplateMapping) {
  return isMapped(t) && t.approved && t.regulatorStatus !== "rejected";
}

export function hasOpenReplacement(t: TemplateMapping) {
  return Boolean(
    t.replacementLobId &&
      KNOWN_LOB_IDS.has(t.replacementLobId) &&
      t.regulatorStatus === "pending",
  );
}

/** Edited / submitted mapping awaiting a verdict. */
export function isUnderReview(t: TemplateMapping) {
  return t.regulatorStatus === "pending";
}

/**
 * Target LOB for an in-flight map/remap (template stays in its source bucket).
 */
export function mappingChangeTargetLobId(t: TemplateMapping): string | null {
  if (t.replacementLobId && KNOWN_LOB_IDS.has(t.replacementLobId)) {
    return t.replacementLobId;
  }
  return null;
}

/** Short action line for pending/rejected chips, e.g. "Mapped to Home Loans". */
export function mappingChangeActionLabel(t: TemplateMapping): string | null {
  const targetId = mappingChangeTargetLobId(t);
  if (!targetId) return null;
  const name = lobName(targetId);
  if (!t.assignedLobId) return `Mapped to ${name}`;
  return `Remapped to ${name}`;
}

/**
 * Inventory membership — exclusive.
 * Rejected by request state.
 * Unassigned stay under Unmapped / No Mapping (including in-flight first maps awaiting approval).
 * Assigned with an open remap request sit under Pending Approval.
 * Assigned (non-pending/rejected) sit under Mapped.
 */
export function templateListTab(t: TemplateMapping): TemplateListTab {
  if (t.regulatorStatus === "rejected") return "rejected";
  // First maps from No Mapping stay in that bucket until approved.
  if (!isMapped(t)) return "unmapped";
  if (t.regulatorStatus === "pending") return "pending";
  return "mapped";
}

/** Normalize legacy URL tabs onto Unmapped / Mapped / Pending / Rejected. */
export function normalizeInventoryTab(
  tab: string | undefined | null,
): TemplateListTab | undefined {
  if (!tab) return undefined;
  if (tab === "active" || tab === "blacklisted" || tab === "suspended") {
    return "mapped";
  }
  if (
    tab === "unmapped" ||
    tab === "mapped" ||
    tab === "pending" ||
    tab === "rejected"
  ) {
    return tab;
  }
  return undefined;
}

/** Counts for inventory chips (exclusive membership). */
export function templateTabCounts(templates: TemplateMapping[]) {
  const counts: Record<TemplateListTab, number> = {
    unmapped: 0,
    mapped: 0,
    pending: 0,
    rejected: 0,
  };
  for (const t of templates) {
    counts[templateListTab(t)]++;
  }
  return counts;
}

export function operationalStatusLabel(status: TemplateOperationalStatus) {
  switch (status) {
    case "active":
      return "Active";
    case "inactive":
      return "Inactive";
    case "suspended":
      return "Suspended";
    case "blacklisted":
      return "Blacklisted";
  }
}

export function lobName(id: string | null | undefined) {
  if (!id) return "Unmapped";
  return LOB_BY_ID[id]?.name ?? id;
}

export function lobIdFromName(name: string) {
  return LOB_BY_NAME[name]?.id;
}

function seedTraffic(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return 1_200 + (hash % 48_000);
}

function seedLastUsed(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const daysAgo = hash % 90;
  const d = new Date(2026, 6, 16); // 16 Jul 2026
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function withDefaults(templates: TemplateMapping[]): TemplateMapping[] {
  return templates.map((t) => ({
    ...t,
    traffic: t.traffic ?? seedTraffic(t.id),
    lastUsed: t.lastUsed ?? seedLastUsed(t.id),
    regulatorStatus: t.regulatorStatus ?? "none",
    rejectionReason: t.rejectionReason,
    replacementLobId: t.replacementLobId ?? null,
    operationalStatus: t.operationalStatus ?? "active",
  }));
}

const TSPS: Tsp[] = ["Airtel", "Vodafone", "Jio", "BSNL"];

const HEADER_BY_LOB: Record<string, string> = {
  "LOB-PL-001": "HDFCBK",
  "LOB-HL-002": "HDFCHL",
  "LOB-CC-003": "HDFCCC",
};

const CONFLICT_BY_LOB: Record<string, string> = {
  "LOB-PL-001": "Credit Cards",
  "LOB-HL-002": "Personal Loans",
  "LOB-CC-003": "Personal Loans",
};

type SeedRow = Omit<
  TemplateMapping,
  | "approved"
  | "source"
  | "traffic"
  | "lastUsed"
  | "regulatorStatus"
  | "operationalStatus"
> & {
  approved?: boolean;
  regulatorStatus?: TemplateMapping["regulatorStatus"];
  rejectionReason?: string;
  operationalStatus?: TemplateOperationalStatus;
};

/** Spread CSV templates across LOBs while keeping demo review states. */
function seedBucket(index: number): {
  lobId: string | null;
  header: string;
} {
  // 34 / 33 / 21 mapped + 18 unmapped = 106
  if (index < 34) return { lobId: "LOB-PL-001", header: "HDFCBK" };
  if (index < 67) return { lobId: "LOB-HL-002", header: "HDFCHL" };
  if (index < 88) return { lobId: "LOB-CC-003", header: "HDFCCC" };
  return { lobId: null, header: "HDFCBK" };
}

function seedConfidence(index: number, mapped: boolean): number {
  if (!mapped) return 0;
  // ~30% high confidence within mapped set
  const high = index % 10 < 3;
  if (high) return Number((0.91 + (index % 9) / 100).toFixed(2));
  return Number((0.62 + (index % 27) / 100).toFixed(2));
}

function seedOperationalStatus(index: number): TemplateOperationalStatus {
  if (index % 37 === 3) return "blacklisted";
  if (index % 41 === 5) return "suspended";
  // Keep no-mapping templates visible in inventory.
  if (index % 17 === 2 && index < 88) return "inactive";
  return "active";
}

function seed(): TemplateMapping[] {
  const rows: SeedRow[] = CSV_SEED_TEMPLATES.map((tpl, index) => {
    const { lobId, header } = seedBucket(index);
    const mapped = Boolean(lobId);
    const confidence = seedConfidence(index, mapped);
    const isReview = mapped && confidence < CONFIDENCE_THRESHOLD;
    const operationalStatus = seedOperationalStatus(index);

    let regulatorStatus: TemplateMapping["regulatorStatus"] = "none";
    let rejectionReason: string | undefined;
    let conflictLobName: string | undefined;
    let replacementLobId: string | null | undefined;

    // Operational blocks take the Blacklisted/Suspended tabs — skip approval noise.
    if (mapped && lobId && operationalStatus === "active") {
      if (index % 29 === 7) {
        regulatorStatus = "pending";
        conflictLobName = CONFLICT_BY_LOB[lobId];
        // Demo in-flight remaps: stay on current LOB with a pending target.
        const others = LOB_CATALOG.map((l) => l.id).filter((id) => id !== lobId);
        replacementLobId = others[index % others.length] ?? null;
      } else if (index % 31 === 11) {
        regulatorStatus = "rejected";
        conflictLobName = CONFLICT_BY_LOB[lobId];
        rejectionReason =
          "LOB mapping conflicts with template intent. Reassign or revise template copy.";
        const others = LOB_CATALOG.map((l) => l.id).filter((id) => id !== lobId);
        replacementLobId = others[(index + 1) % others.length] ?? null;
      } else if (isReview && index % 5 === 0) {
        conflictLobName = CONFLICT_BY_LOB[lobId];
      }
    }

    return {
      id: tpl.id,
      title: tpl.title,
      sample: tpl.sample,
      header: mapped ? (HEADER_BY_LOB[lobId!] ?? header) : header,
      tsp: TSPS[index % TSPS.length]!,
      confidence,
      variables: tpl.variables,
      agentLobId: lobId,
      assignedLobId: lobId,
      approved: false,
      regulatorStatus,
      operationalStatus,
      ...(rejectionReason ? { rejectionReason } : {}),
      ...(conflictLobName ? { conflictLobName } : {}),
      ...(replacementLobId ? { replacementLobId } : {}),
    };
  });

  return rows.map((r) => ({
    ...r,
    approved: r.approved ?? false,
    source: (r.assignedLobId ? "agent" : "manual") as MappingSource,
    traffic: seedTraffic(r.id),
    lastUsed: seedLastUsed(r.id),
    regulatorStatus: r.regulatorStatus ?? "none",
    operationalStatus: r.operationalStatus ?? "active",
  }));
}

/** Legacy keys — cleared so refresh always reseeds demo data. */
const LEGACY_STORAGE_KEYS = [
  "wisely.template-mapping.v5",
  "wisely.template-mapping.v4",
  "wisely.template-mapping.v3",
];

function freshSnapshot(): MappingSnapshot {
  return {
    templates: withDefaults(seed()),
    sessionCommitted: false,
    lastCommitSummary: null,
    bulkAppliedCount: 0,
    submittedForApproval: false,
    lastSubmissionSource: null,
    lastSubmissionAt: null,
    lastSubmissionCount: 0,
  };
}

let snapshot: MappingSnapshot = freshSnapshot();

let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function ensureHydrated() {
  if (hydrated || typeof window === "undefined") return;
  // Drop any prior sessionStorage so a hard refresh always shows seed tabs.
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    }
  } catch {
    /* ignore */
  }
  snapshot = freshSnapshot();
  hydrated = true;
}

export function getMappingSnapshot(): MappingSnapshot {
  ensureHydrated();
  return snapshot;
}

export function subscribeMappings(listener: () => void) {
  ensureHydrated();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMappingStore() {
  return useSyncExternalStore(subscribeMappings, getMappingSnapshot, getMappingSnapshot);
}

export function universeTotals() {
  return LOB_CATALOG.reduce(
    (acc, l) => {
      acc.total += l.universeTotal;
      acc.auto += l.universeAuto;
      acc.review += l.universeReview;
      return acc;
    },
    { total: 0, auto: 0, review: 0 },
  );
}

/** Working-set counts from editable samples (honest preview scope). */
export function workingSetCounts(templates: TemplateMapping[]) {
  let auto = 0;
  let review = 0;
  for (const t of templates) {
    if (statusOf(t) === "auto") auto++;
    else review++;
  }
  return { total: templates.length, auto, review, approved: templates.filter((t) => t.approved).length };
}

export function groupByAssigned(templates: TemplateMapping[]) {
  return LOB_CATALOG.map((lob) => {
    const rows = templates.filter((t) => t.assignedLobId === lob.id);
    const auto = rows.filter((t) => statusOf(t) === "auto").length;
    const review = rows.filter((t) => statusOf(t) === "review").length;
    return { lob, templates: rows, auto, review };
  });
}

export function unmappedTemplates(templates: TemplateMapping[]) {
  return templates.filter((t) => !isMapped(t));
}

export function groupByAgentBucket(templates: TemplateMapping[]) {
  return LOB_CATALOG.map((lob) => {
    const rows = templates.filter((t) => t.agentLobId === lob.id);
    const auto = rows.filter((t) => statusOf(t) === "auto").length;
    const review = rows.filter((t) => statusOf(t) === "review").length;
    return { lob, templates: rows, auto, review };
  });
}

export function runAgentMapping() {
  let mapped = 0;
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) => {
      if (t.agentLobId) return t;
      // Leave a thin slice unmatched so Unsuggested has real inventory after a run.
      let hash = 0;
      for (let i = 0; i < t.id.length; i++) hash = (hash * 31 + t.id.charCodeAt(i)) >>> 0;
      if (hash % 9 === 0) return t;
      const inferred = inferAgentLob(t);
      if (!inferred) return t;
      mapped++;
      return {
        ...t,
        agentLobId: inferred.lobId,
        assignedLobId: inferred.lobId,
        confidence: inferred.confidence,
        source: "agent" as MappingSource,
        approved: false,
      };
    }),
  };
  emit();
  return mapped;
}

function inferAgentLob(t: TemplateMapping): { lobId: string; confidence: number } | null {
  if (t.header === "HDFCHL") return { lobId: "LOB-HL-002", confidence: 0.86 };
  if (t.header === "HDFCCC") return { lobId: "LOB-CC-003", confidence: 0.88 };

  const text = `${t.title} ${t.sample}`.toLowerCase();
  if (/(credit card|card ending|card statement|cashback|millennia|infinia|reward points)/.test(text)) {
    return { lobId: "LOB-CC-003", confidence: 0.74 };
  }
  if (/(home loan|property|plot loan|mortgage|disbursal tranche|resthouse)/.test(text)) {
    return { lobId: "LOB-HL-002", confidence: 0.76 };
  }
  if (/(personal loan|top-up|emi|loan|pre-approved|disbursal|finance)/.test(text)) {
    return { lobId: "LOB-PL-001", confidence: 0.82 };
  }
  if (t.header === "HDFCBK") return { lobId: "LOB-PL-001", confidence: 0.52 };
  return null;
}

export function remapTemplates(ids: string[], assignedLobId: string, source: MappingSource = "manual") {
  const set = new Set(ids);
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) =>
      set.has(t.id)
        ? {
            ...t,
            assignedLobId,
            agentLobId: t.agentLobId ?? assignedLobId,
            approved: true,
            source,
            conflictLobName: undefined,
            replacementLobId: null,
          }
        : t,
    ),
  };
  emit();
}

export function remapTemplate(id: string, assignedLobId: string, source: MappingSource = "manual") {
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) =>
      t.id === id
        ? {
            ...t,
            assignedLobId,
            agentLobId: t.agentLobId ?? assignedLobId,
            approved: true,
            source,
            conflictLobName: undefined,
            replacementLobId: null,
          }
        : t,
    ),
  };
  emit();
}

/**
 * SCR-018 — create a versioned replacement without displacing the effective mapping.
 * `assignedLobId` stays active; `replacementLobId` is submitted for approval.
 */
export function createReplacementMapping(id: string, replacementLobId: string) {
  proposeMappingChange([id], replacementLobId);
}

/**
 * Propose a map/remap that stays in the source bucket until approval.
 * - Unmapped → keeps `assignedLobId` null, sets `replacementLobId`
 * - Mapped → keeps current `assignedLobId`, sets `replacementLobId`
 */
export function proposeMappingChange(ids: string[], targetLobId: string) {
  if (!KNOWN_LOB_IDS.has(targetLobId) || ids.length === 0) return;
  const set = new Set(ids);
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) => {
      if (!set.has(t.id)) return t;
      if (t.regulatorStatus === "pending") return t;
      if (t.assignedLobId === targetLobId) {
        return {
          ...t,
          replacementLobId: null,
          rejectionReason: undefined,
        };
      }
      return {
        ...t,
        replacementLobId: targetLobId,
        regulatorStatus: "pending" as const,
        approved: true,
        source: "manual" as MappingSource,
        conflictLobName: undefined,
        rejectionReason: undefined,
      };
    }),
  };
  emit();
}

/** Templates listed on the inventory matcher (active in DLT only). */
export function isShownInInventory(t: TemplateMapping) {
  return t.operationalStatus === "active";
}

export function unmapTemplates(ids: string[]) {
  const set = new Set(ids);
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) =>
      set.has(t.id)
        ? {
            ...t,
            assignedLobId: null,
            agentLobId: null,
            approved: false,
            source: "manual" as MappingSource,
            confidence: 0,
            conflictLobName: undefined,
            replacementLobId: null,
            regulatorStatus: "none" as const,
            rejectionReason: undefined,
          }
        : t,
    ),
  };
  emit();
}

export function approveTemplates(ids: string[]) {
  const set = new Set(ids);
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) =>
      set.has(t.id)
        ? {
            ...t,
            approved: true,
            regulatorStatus: t.regulatorStatus === "none" ? ("pending" as const) : t.regulatorStatus,
            source: t.source === "bulk" ? "bulk" : "manual",
          }
        : t,
    ),
  };
  emit();
}

export function applyBulkMappings(rows: { template_id: string; lob_id: string }[]) {
  const byId = new Map(rows.map((r) => [r.template_id, r.lob_id]));
  let applied = 0;
  snapshot = {
    ...snapshot,
    templates: snapshot.templates.map((t) => {
      const lobId = byId.get(t.id);
      if (!lobId || !KNOWN_LOB_IDS.has(lobId)) return t;
      applied++;
      return {
        ...t,
        assignedLobId: lobId,
        approved: true,
        source: "bulk" as MappingSource,
        conflictLobName: undefined,
      };
    }),
    bulkAppliedCount: snapshot.bulkAppliedCount + applied,
  };
  emit();
  return applied;
}

export function commitSession() {
  const ws = workingSetCounts(snapshot.templates);
  const summary = `Committed ${ws.approved} approved of ${ws.total} preview templates · ${ws.review} still need review`;
  snapshot = {
    ...snapshot,
    sessionCommitted: true,
    lastCommitSummary: summary,
  };
  emit();
  return summary;
}

export function approvedTemplateCount(templates: TemplateMapping[]) {
  return templates.filter((t) => t.approved).length;
}

/** Airtel/Jio have no live DLT mapping API yet (§6.7 / SCR-029). */
export function isUnsupportedDlt(tsp: Tsp) {
  return tsp === "Airtel" || tsp === "Jio";
}

/**
 * Unchanged AI suggestion eligible for Consent OS bypass (ST-006).
 * Human/manual/bulk changes always require Consent OS review.
 */
export function isAiBypassEligible(t: TemplateMapping) {
  return (
    t.source === "agent" &&
    Boolean(t.assignedLobId) &&
    t.assignedLobId === t.agentLobId
  );
}

export type SubmissionRoutingSummary = {
  total: number;
  aiBypass: number;
  consentOsReview: number;
  unsupportedDltHold: number;
};

/** SCR-019 routing preview for a submit batch. */
export function computeSubmissionRouting(
  templates: TemplateMapping[],
): SubmissionRoutingSummary {
  let aiBypass = 0;
  let consentOsReview = 0;
  let unsupportedDltHold = 0;
  for (const t of templates) {
    if (isAiBypassEligible(t)) aiBypass++;
    else consentOsReview++;
    if (isUnsupportedDlt(t.tsp)) unsupportedDltHold++;
  }
  return {
    total: templates.length,
    aiBypass,
    consentOsReview,
    unsupportedDltHold,
  };
}

export type SubmissionNextStageBreakdown = {
  consentOsPending: number;
  dltPending: number;
  dltIntegrationPending: number;
};

/** SCR-021 next-stage breakdown immediately after a successful submit. */
export function computeSubmissionNextStages(
  templates: TemplateMapping[],
): SubmissionNextStageBreakdown {
  let consentOsPending = 0;
  let dltPending = 0;
  let dltIntegrationPending = 0;
  for (const t of templates) {
    if (isAiBypassEligible(t)) {
      if (isUnsupportedDlt(t.tsp)) dltIntegrationPending++;
      else dltPending++;
    } else {
      consentOsPending++;
    }
  }
  return { consentOsPending, dltPending, dltIntegrationPending };
}

export function submitForRegulatorApproval(
  source: RegulatorSubmissionSource,
  opts?: { onlyIds?: string[] },
) {
  const only = opts?.onlyIds ? new Set(opts.onlyIds) : null;
  const candidates = snapshot.templates.filter(
    (t) =>
      t.approved &&
      t.regulatorStatus === "none" &&
      (!only || only.has(t.id)),
  );
  const count = candidates.length;
  if (count === 0) {
    return {
      ok: false as const,
      count: 0,
      message: "Approve at least one template before submitting.",
    };
  }
  const idSet = new Set(candidates.map((t) => t.id));
  const now = new Date().toISOString();
  const summary = `Submitted ${count} template${count === 1 ? "" : "s"} for regulator approval`;
  snapshot = {
    ...snapshot,
    sessionCommitted: true,
    submittedForApproval: true,
    lastSubmissionSource: source,
    lastSubmissionAt: now,
    lastSubmissionCount: count,
    lastCommitSummary: summary,
    templates: snapshot.templates.map((t) =>
      idSet.has(t.id) ? { ...t, regulatorStatus: "pending" as const } : t,
    ),
  };
  emit();
  return { ok: true as const, count, message: summary };
}

export function knownTemplateIds() {
  return new Set(getMappingSnapshot().templates.map((t) => t.id));
}

export function downloadCsv(filename: string, templates: TemplateMapping[]) {
  const header = [
    "template_id",
    "title",
    "header",
    "tsp",
    "assigned_lob_id",
    "assigned_lob",
    "status",
    "confidence",
    "source",
    "approved",
    "traffic",
    "last_used",
    "sample",
  ];
  const lines = templates.map((t) =>
    [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.header,
      t.tsp,
      t.assignedLobId ?? "",
      `"${lobName(t.assignedLobId)}"`,
      statusOf(t),
      Math.round(t.confidence * 100) + "%",
      t.source,
      t.approved ? "yes" : "no",
      t.traffic,
      t.lastUsed,
      `"${t.sample.replace(/"/g, '""')}"`,
    ].join(","),
  );
  const blob = new Blob([[header.join(","), ...lines].join("\n") + "\n"], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

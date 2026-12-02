import { useEffect, useState } from "react";
import type { TemplateListTab, TemplateMapping } from "@/lib/template-mapping-store";
import { CONFIDENCE_THRESHOLD } from "@/lib/template-mapping-store";

/** §13.1 search debounce. */
export const SEARCH_DEBOUNCE_MS = 300;

export type InventorySort =
  | "traffic_desc"
  | "pending_oldest"
  | "rejected_newest"
  | "id_asc"
  | "id_desc";

export type ReviewSort = "review_default" | "confidence_desc" | "traffic_desc";

export function defaultInventorySort(tab: TemplateListTab): InventorySort {
  if (tab === "pending") return "pending_oldest";
  if (tab === "rejected") return "rejected_newest";
  return "traffic_desc";
}

export function defaultReviewSort(): ReviewSort {
  return "confidence_desc";
}

/**
 * Debounce a value by `ms` (default §13.1 300ms).
 */
export function useDebouncedValue<T>(value: T, ms = SEARCH_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/**
 * §13.1 — apply search only after 2 characters, unless the query is an exact template ID.
 */
export function effectiveSearchQuery(
  raw: string,
  knownTemplateIds?: Iterable<string>,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length >= 2) return trimmed.toLowerCase();
  if (knownTemplateIds) {
    for (const id of knownTemplateIds) {
      if (id.toLowerCase() === trimmed.toLowerCase()) return trimmed.toLowerCase();
    }
  }
  return "";
}

export function matchesTemplateSearch(
  t: TemplateMapping,
  q: string,
  assignedLobLabel?: string,
): boolean {
  if (!q) return true;
  const hay = [
    t.id,
    t.title,
    t.sample,
    t.header,
    t.tsp,
    assignedLobLabel ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function needsReview(t: TemplateMapping) {
  return t.confidence < CONFIDENCE_THRESHOLD || Boolean(t.conflictLobName);
}

/** §13.3 inventory sorts (client-side stand-in for server sort keys). */
export function sortInventoryTemplates(
  templates: TemplateMapping[],
  sort: InventorySort,
): TemplateMapping[] {
  const rows = [...templates];
  rows.sort((a, b) => {
    switch (sort) {
      case "pending_oldest":
        // Proxy for oldest submitted first until submitted_at exists
        return a.id.localeCompare(b.id);
      case "rejected_newest":
        // Proxy for newest decision first
        return b.id.localeCompare(a.id);
      case "id_asc":
        return a.id.localeCompare(b.id);
      case "id_desc":
        return b.id.localeCompare(a.id);
      case "traffic_desc":
      default: {
        if (b.traffic !== a.traffic) return b.traffic - a.traffic;
        return a.id.localeCompare(b.id);
      }
    }
  });
  return rows;
}

/**
 * §13.3 AI review: Needs review first, confidence descending, traffic descending.
 */
export function sortReviewTemplates(
  templates: TemplateMapping[],
  sort: ReviewSort = "review_default",
): TemplateMapping[] {
  const rows = [...templates];
  rows.sort((a, b) => {
    if (sort === "traffic_desc") {
      if (b.traffic !== a.traffic) return b.traffic - a.traffic;
      return a.id.localeCompare(b.id);
    }
    if (sort === "confidence_desc") {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      if (b.traffic !== a.traffic) return b.traffic - a.traffic;
      return a.id.localeCompare(b.id);
    }
    const aNeeds = needsReview(a) ? 0 : 1;
    const bNeeds = needsReview(b) ? 0 : 1;
    if (aNeeds !== bNeeds) return aNeeds - bNeeds;
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    if (b.traffic !== a.traffic) return b.traffic - a.traffic;
    return a.id.localeCompare(b.id);
  });
  return rows;
}

export const INVENTORY_SORT_OPTIONS: { value: InventorySort; label: string }[] = [
  { value: "traffic_desc", label: "Traffic (high → low)" },
  { value: "pending_oldest", label: "Oldest pending first" },
  { value: "rejected_newest", label: "Newest rejected first" },
  { value: "id_asc", label: "Template ID (A → Z)" },
  { value: "id_desc", label: "Template ID (Z → A)" },
];

export const REVIEW_SORT_OPTIONS: { value: ReviewSort; label: string }[] = [
  { value: "review_default", label: "Needs review first" },
  { value: "confidence_desc", label: "Confidence (high → low)" },
  { value: "traffic_desc", label: "Traffic (high → low)" },
];

import hdfcLogo from "@/assets/hdfc-bank-logo.png";
import { Checkbox } from "@/components/ui/checkbox";
import { SendForApprovalDialog } from "@/components/send-for-approval-dialog";
import {
  DEFAULT_PAGE_SIZE,
  TablePagination,
  paginate,
} from "@/components/table-pagination";
import {
  addReviewSelection,
  clearReviewSelection,
  removeReviewSelection,
  setReviewSelection,
  toggleReviewSelection,
  useReviewSelection,
} from "@/lib/review-selection-store";
import {
  previewAllSentForApproval,
  previewForcesFilteredEmpty,
  previewHidesAiSuggestions,
  previewHidesHighConfidence,
  previewHidesNeedsReview,
  previewHidesNoMapping,
  previewHidesUnmapped,
  previewReviewLoadError,
  useMappingPreviewState,
} from "@/lib/mapping-preview-store";
import { MappingEmptyState } from "@/components/mapping-empty-state";
import { NeedsReviewInfo } from "@/components/needs-review-info";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CONFIDENCE_THRESHOLD,
  LOB_CATALOG,
  TemplateMapping,
  Tsp,
  lobName,
  proposeMappingChange,
  unmapTemplates,
  useMappingStore,
} from "@/lib/template-mapping-store";
import {
  defaultReviewSort,
  effectiveSearchQuery,
  matchesTemplateSearch,
  sortReviewTemplates,
  useDebouncedValue,
  type ReviewSort,
} from "@/lib/mapping-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Filter, GripVertical, Info, Search, Unlink, X } from "lucide-react";
import { useEffect, useMemo, useState, type DragEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

const DRAG_MIME = "application/x-template-ids";
export const NO_MAPPING_KEY = "__no_mapping__";
const TSP_OPTIONS: Tsp[] = ["Airtel", "Vodafone", "Jio", "BSNL"];
const HEADER_OPTIONS = ["HDFCBK", "HDFCHL", "HDFCCC"] as const;
const DRAG_HINT_STORAGE_KEY = "wisely.ai-mapping.drag-hint-dismissed.v1";

type ReviewTab = "suggestions" | "submitted";
type ConfidenceFilter = "all" | "high" | "needs";

function classNames(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

function toggleInSet<T>(prev: Set<T>, value: T) {
  const next = new Set(prev);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}


function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

function matchesAttributeFilters(
  t: TemplateMapping,
  selectedTsps: Set<Tsp>,
  selectedHeaders: Set<string>,
) {
  if (selectedTsps.size > 0 && !selectedTsps.has(t.tsp)) return false;
  if (selectedHeaders.size > 0 && !selectedHeaders.has(t.header)) return false;
  return true;
}

function isOpenAgentRow(t: TemplateMapping) {
  return Boolean(t.agentLobId) && !t.approved && t.regulatorStatus !== "pending";
}

function needsManualReview(t: TemplateMapping) {
  return t.confidence < CONFIDENCE_THRESHOLD || Boolean(t.conflictLobName);
}

function isAiSuggestion(t: TemplateMapping) {
  return isOpenAgentRow(t) && !needsManualReview(t);
}

function isNeedsReview(t: TemplateMapping) {
  return isOpenAgentRow(t) && needsManualReview(t);
}

function isSubmitted(t: TemplateMapping) {
  return Boolean(t.agentLobId) && (t.approved || t.regulatorStatus === "pending");
}

function matchesTab(t: TemplateMapping, tab: ReviewTab) {
  if (tab === "suggestions") return isOpenAgentRow(t);
  return isSubmitted(t);
}

function isNoMappingRow(t: TemplateMapping) {
  return !t.assignedLobId && !t.approved && t.regulatorStatus !== "pending";
}

function matchesConfidence(t: TemplateMapping, filter: ConfidenceFilter) {
  if (filter === "all") return true;
  if (filter === "high") return isAiSuggestion(t);
  return isNeedsReview(t);
}

function parseDragIds(raw: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    /* single id fallback */
  }
  return [raw];
}

function FilterChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={classNames(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition shrink-0",
        active
          ? "border-transparent bg-[oklch(0.22_0.02_260)] text-white"
          : "border-transparent bg-muted/70 text-foreground hover:bg-muted",
      )}
    >
      <span>{label}</span>
      <span
        className={classNames(
          "tabular-nums",
          active ? "text-white/70" : "text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function ConfidenceBadge({
  pct,
  needsReview,
  conflictLobName,
}: {
  pct: number;
  needsReview: boolean;
  conflictLobName?: string | null;
}) {
  return (
    <span
      className={classNames(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums",
        needsReview
          ? "bg-[oklch(0.95_0.05_75)] text-[oklch(0.45_0.14_75)]"
          : "bg-success-soft text-success",
      )}
      title={conflictLobName ? `Also matches ${conflictLobName}` : undefined}
    >
      <span
        className={classNames(
          "size-1.5 rounded-full",
          needsReview ? "bg-[oklch(0.55_0.14_75)]" : "bg-success",
        )}
        aria-hidden
      />
      {`${pct}% Confidence`}
    </span>
  );
}

export type ReviewDensity = "lean" | "dense";

const DENSE_GRID =
  "grid-cols-[28px_28px_minmax(9rem,1.2fr)_minmax(10rem,1.5fr)_88px_72px_72px] gap-x-4";

const ROW_CHECKBOX_CLASS =
  "size-4 rounded-[3px] border border-border bg-background shadow-none data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary";

const ROW_GRIP_CLASS =
  "size-4 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground/55";

/**
 * Two-column review: pick a LOB on the left, multi-select templates on the
 * right, and drag them onto another LOB to remap.
 * - lean: compact stacked rows (Matcher)
 * - dense: multi-column table (List)
 */
export function MappingMatcherView({
  density = "lean",
  initialQuery,
  initialSort,
  initialPage,
  initialPageSize,
  toolbarLeading,
  toolbarPortalId,
  selectedKey: selectedKeyProp,
  onSelectedKeyChange,
}: {
  density?: ReviewDensity;
  initialQuery?: string;
  initialSort?: ReviewSort;
  initialPage?: number;
  initialPageSize?: number;
  /** Optional leading controls (e.g. Suggested / Unsuggested tabs) for the toolbar row. */
  toolbarLeading?: ReactNode;
  /** When set, search + filters render into this element instead of the matcher toolbar. */
  toolbarPortalId?: string;
  /** Controlled LOB / No Mapping selection. */
  selectedKey?: string;
  onSelectedKeyChange?: (key: string) => void;
}) {
  const isDense = density === "dense";
  const snap = useMappingStore();
  const navigate = useNavigate();
  const preview = useMappingPreviewState();
  const selectedList = useReviewSelection();
  const selectedIds = useMemo(() => new Set(selectedList), [selectedList]);
  const [internalSelectedKey, setInternalSelectedKey] = useState<string>(
    selectedKeyProp ?? LOB_CATALOG[0]?.id ?? "",
  );
  const selectedKey = selectedKeyProp ?? internalSelectedKey;
  const setSelectedKey = (key: string) => {
    onSelectedKeyChange?.(key);
    if (selectedKeyProp === undefined) setInternalSelectedKey(key);
  };
  useEffect(() => {
    if (selectedKeyProp != null) setInternalSelectedKey(selectedKeyProp);
  }, [selectedKeyProp]);
  const [queryInput, setQueryInput] = useState(initialQuery ?? "");
  const debouncedQuery = useDebouncedValue(queryInput);
  const knownIds = useMemo(() => snap.templates.map((t) => t.id), [snap.templates]);
  const q = effectiveSearchQuery(debouncedQuery, knownIds);
  const reviewSort: ReviewSort = defaultReviewSort();
  const activeTab: ReviewTab = "suggestions";
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceFilter>("all");
  const [draggingIds, setDraggingIds] = useState<string[]>([]);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
  const [page, setPage] = useState(initialPage ?? 1);
  const [pageSize, setPageSize] = useState(initialPageSize ?? DEFAULT_PAGE_SIZE);
  const [pendingDrop, setPendingDrop] = useState<{
    ids: string[];
    targetLobId: string;
  } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedTsps, setSelectedTsps] = useState<Set<Tsp>>(new Set());
  const [selectedHeaders, setSelectedHeaders] = useState<Set<string>>(new Set());
  const [draftTsps, setDraftTsps] = useState<Set<Tsp>>(new Set());
  const [draftHeaders, setDraftHeaders] = useState<Set<string>>(new Set());
  const [draftConfidenceFilter, setDraftConfidenceFilter] =
    useState<ConfidenceFilter>("all");
  const [showDragHint, setShowDragHint] = useState(false);
  const [toolbarPortalEl, setToolbarPortalEl] = useState<HTMLElement | null>(null);
  const hideAi = previewHidesAiSuggestions(preview) || previewAllSentForApproval(preview);
  const hideUnmapped = previewHidesUnmapped(preview);
  const hideNoMapping = previewHidesNoMapping(preview);
  const hideHigh = previewHidesHighConfidence(preview);
  const hideNeeds = previewHidesNeedsReview(preview);
  const forceFilteredEmpty = previewForcesFilteredEmpty(preview);
  const loadError = previewReviewLoadError(preview);
  const filterCount =
    selectedTsps.size +
    selectedHeaders.size +
    (confidenceFilter !== "all" ? 1 : 0);
  const hasAttributeFilters = filterCount > 0;

  useEffect(() => {
    if (!toolbarPortalId) {
      setToolbarPortalEl(null);
      return;
    }
    let cancelled = false;
    let attempts = 0;
    const find = () => {
      const el = document.getElementById(toolbarPortalId);
      if (cancelled) return;
      setToolbarPortalEl(el);
      if (!el && attempts < 20) {
        attempts += 1;
        requestAnimationFrame(find);
      }
    };
    find();
    return () => {
      cancelled = true;
    };
  }, [toolbarPortalId]);

  useEffect(() => {
    if (hideHigh) setConfidenceFilter("high");
    else if (hideNeeds) setConfidenceFilter("needs");
  }, [hideHigh, hideNeeds]);

  useEffect(() => {
    if (hideNoMapping && selectedKey === NO_MAPPING_KEY) {
      setSelectedKey(LOB_CATALOG[0]?.id ?? "");
    }
  }, [hideNoMapping, selectedKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const dismissed = window.localStorage.getItem(DRAG_HINT_STORAGE_KEY) === "1";
      if (!dismissed) setShowDragHint(true);
    } catch {
      setShowDragHint(true);
    }
  }, []);

  const filteredTemplates = useMemo(() => {
    if (forceFilteredEmpty || loadError) return [];
    return snap.templates.filter((t) => {
      if (hideAi && isOpenAgentRow(t) && activeTab === "suggestions") return false;
      if (hideUnmapped && !t.assignedLobId) return false;
      if (hideHigh && isAiSuggestion(t)) return false;
      if (hideNeeds && isNeedsReview(t)) return false;
      return (
        matchesTab(t, activeTab) &&
        matchesTemplateSearch(t, q, lobName(t.assignedLobId)) &&
        matchesAttributeFilters(t, selectedTsps, selectedHeaders)
      );
    });
  }, [
    snap.templates,
    activeTab,
    q,
    hideAi,
    hideUnmapped,
    hideHigh,
    hideNeeds,
    forceFilteredEmpty,
    loadError,
    selectedTsps,
    selectedHeaders,
  ]);

  const filterCounts = useMemo(() => {
    const pool = snap.templates.filter((t) => {
      if (hideAi && isOpenAgentRow(t) && activeTab === "suggestions") return false;
      if (hideUnmapped && !t.assignedLobId) return false;
      return matchesTab(t, activeTab);
    });
    const headers: Record<string, number> = {};
    const tsps: Record<string, number> = {};
    let high = 0;
    let needs = 0;
    for (const t of pool) {
      headers[t.header] = (headers[t.header] ?? 0) + 1;
      tsps[t.tsp] = (tsps[t.tsp] ?? 0) + 1;
      if (isNeedsReview(t)) needs += 1;
      else if (isAiSuggestion(t)) high += 1;
    }
    return { headers, tsps, confidence: { high, needs, all: pool.length } };
  }, [snap.templates, activeTab, hideAi, hideUnmapped]);

  const buckets = useMemo(() => {
    const lobBuckets = LOB_CATALOG.map((lob) => ({
      key: lob.id,
      name: lob.name,
      brand: lob.brand,
      templates: filteredTemplates.filter((t) => t.assignedLobId === lob.id),
      isNoMapping: false as const,
    }));

    const noMappingTemplates =
      forceFilteredEmpty || hideUnmapped || hideNoMapping || loadError
        ? []
        : snap.templates.filter(
            (t) =>
              isNoMappingRow(t) &&
              matchesTemplateSearch(t, q, lobName(t.assignedLobId)) &&
              matchesAttributeFilters(t, selectedTsps, selectedHeaders),
          );

    return [
      ...lobBuckets,
      {
        key: NO_MAPPING_KEY,
        name: "No Mapping",
        brand: null as string | null,
        templates: noMappingTemplates,
        isNoMapping: true as const,
      },
    ];
  }, [
    filteredTemplates,
    snap.templates,
    forceFilteredEmpty,
    hideUnmapped,
    hideNoMapping,
    loadError,
    q,
    selectedTsps,
    selectedHeaders,
  ]);

  const lobTemplates = useMemo(() => {
    return buckets.find((b) => b.key === selectedKey)?.templates ?? [];
  }, [buckets, selectedKey]);

  const selectedBucket = useMemo(
    () => buckets.find((b) => b.key === selectedKey) ?? null,
    [buckets, selectedKey],
  );

  const selectedIsNoMapping = selectedKey === NO_MAPPING_KEY;

  const confidenceCounts = useMemo(() => {
    let high = 0;
    let needs = 0;
    for (const t of lobTemplates) {
      if (isNeedsReview(t)) needs += 1;
      else if (isAiSuggestion(t)) high += 1;
    }
    return { all: lobTemplates.length, high, needs };
  }, [lobTemplates]);

  const selectedTemplates = useMemo(() => {
    const rows =
      activeTab !== "suggestions"
        ? lobTemplates
        : lobTemplates.filter((t) => matchesConfidence(t, confidenceFilter));
    return sortReviewTemplates(rows, reviewSort);
  }, [lobTemplates, activeTab, confidenceFilter, reviewSort]);

  const paged = useMemo(
    () => paginate(selectedTemplates, page, pageSize),
    [selectedTemplates, page, pageSize],
  );

  useEffect(() => {
    setPage(1);
  }, [
    selectedKey,
    activeTab,
    confidenceFilter,
    q,
    reviewSort,
    pageSize,
    selectedTsps,
    selectedHeaders,
  ]);

  // §13 — keep review query/sort/page URL-addressable on the run route
  useEffect(() => {
    void navigate({
      to: "/template-mapping/run",
      search: (prev) => ({
        ...prev,
        q: queryInput.trim() || undefined,
        sort: reviewSort,
        page,
        pageSize: pageSize as 10 | 20 | 50 | 100,
      }),
      replace: true,
    });
  }, [q, reviewSort, page, pageSize]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleIds = useMemo(() => paged.slice.map((t) => t.id), [paged.slice]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const someVisibleSelected = visibleIds.some((id) => selectedIds.has(id));

  function selectLob(key: string) {
    setSelectedKey(key);
    setConfidenceFilter("all");
    clearReviewSelection();
    setPage(1);
  }

  function openFilters() {
    setDraftTsps(new Set(selectedTsps));
    setDraftHeaders(new Set(selectedHeaders));
    setDraftConfidenceFilter(confidenceFilter);
    setFiltersOpen(true);
  }

  function applyFilters() {
    setSelectedTsps(new Set(draftTsps));
    setSelectedHeaders(new Set(draftHeaders));
    setConfidenceFilter(draftConfidenceFilter);
    clearReviewSelection();
    setPage(1);
    setFiltersOpen(false);
  }

  function clearDraftFilters() {
    setDraftTsps(new Set());
    setDraftHeaders(new Set());
    setDraftConfidenceFilter("all");
  }

  function clearAppliedFilters() {
    setSelectedTsps(new Set());
    setSelectedHeaders(new Set());
    setConfidenceFilter("all");
    setPage(1);
  }

  function dismissDragHint() {
    setShowDragHint(false);
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DRAG_HINT_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures (private mode / denied access).
    }
  }

  function currentLobIdOf(templateId: string): string | null {
    const t = snap.templates.find((row) => row.id === templateId);
    return t?.assignedLobId ?? null;
  }

  function canDropIdsOn(targetKey: string, ids: string[]) {
    if (ids.length === 0) return false;
    if (targetKey === NO_MAPPING_KEY) {
      return ids.some((id) => currentLobIdOf(id) != null);
    }
    return ids.some((id) => currentLobIdOf(id) !== targetKey);
  }

  function idsToMove(targetKey: string, ids: string[]) {
    if (targetKey === NO_MAPPING_KEY) {
      return ids.filter((id) => currentLobIdOf(id) != null);
    }
    return ids.filter((id) => currentLobIdOf(id) !== targetKey);
  }

  function handleDropOnLob(targetKey: string, e: DragEvent) {
    e.preventDefault();
    const parsed = parseDragIds(e.dataTransfer.getData(DRAG_MIME));
    const ids = parsed.length > 0 ? parsed : draggingIds;
    setDropTargetKey(null);
    setDraggingIds([]);
    const moveIds = idsToMove(targetKey, ids);
    if (moveIds.length === 0) return;
    const count = moveIds.length;
    if (targetKey === NO_MAPPING_KEY) {
      unmapTemplates(moveIds);
      clearReviewSelection();
      toast.success(
        count === 1
          ? "Moved 1 template to No Mapping"
          : `Moved ${fmt(count)} templates to No Mapping`,
      );
      return;
    }
    setPendingDrop({ ids: moveIds, targetLobId: targetKey });
  }

  function confirmPendingDrop() {
    if (!pendingDrop) return;
    const { ids, targetLobId } = pendingDrop;
    const count = ids.length;
    const fromUnmapped = ids.every((id) => currentLobIdOf(id) == null);
    proposeMappingChange(ids, targetLobId);
    clearReviewSelection();
    setPendingDrop(null);
    const targetName = lobName(targetLobId);
    const verb = fromUnmapped ? "Mapped" : "Remapped";
    toast.success(
      count === 1
        ? `Pending approval · ${verb} to ${targetName}`
        : `${fmt(count)} templates pending approval · ${verb} to ${targetName}`,
    );
  }

  const pendingDropTargetName = pendingDrop
    ? lobName(pendingDrop.targetLobId)
    : "";
  const pendingDropCount = pendingDrop?.ids.length ?? 0;
  const pendingDropTitle =
    pendingDropCount === 1
      ? "Send this template for approval?"
      : `Send ${fmt(pendingDropCount)} templates for approval?`;
  const pendingDropDescription =
    pendingDropCount === 1
      ? `This template will be sent for approval. Once approved, it will move to ${pendingDropTargetName}.`
      : `These templates will be sent for approval. Once approved, they will move to ${pendingDropTargetName}.`;

  if (loadError) {
    return (
      <section
        className="mt-5"
        aria-label={isDense ? "LOB template list" : "LOB template matcher"}
      >
        <MappingEmptyState
          variant="error"
          title="Couldn’t load mapping suggestions"
          description="Something went wrong while loading this review. Check your connection and try again."
          action={
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="text-sm font-semibold text-ai hover:underline"
            >
              Try again
            </button>
          }
        />
      </section>
    );
  }

  const searchAndFilters = (
    <>
      <div className="relative w-[220px] shrink-0">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
          placeholder="Search promotional templates"
          aria-label="Search promotional templates"
          className="w-full min-w-0 rounded-xl border border-border bg-card py-2 pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground shadow-card focus:outline-none focus:ring-2 focus:ring-ai/25 focus:border-ai/20 transition"
        />
      </div>
      <button
        type="button"
        aria-label="Filters"
        onClick={openFilters}
        className={classNames(
          "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition shadow-card whitespace-nowrap",
          hasAttributeFilters
            ? "border-ai/40 bg-ai-soft text-ai"
            : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted",
        )}
      >
        <Filter className="size-3.5 shrink-0" />
        Filters
        {hasAttributeFilters && (
          <span className="ml-0.5 grid size-4 place-items-center rounded-full bg-ai text-[10px] tabular-nums text-ai-foreground">
            {filterCount}
          </span>
        )}
      </button>
    </>
  );

  return (
    <section
      className={toolbarLeading || toolbarPortalId ? undefined : "mt-5"}
      aria-label={isDense ? "LOB template list" : "LOB template matcher"}
    >
      {toolbarPortalId
        ? toolbarPortalEl
          ? createPortal(searchAndFilters, toolbarPortalEl)
          : null
        : null}
      {(toolbarLeading || !toolbarPortalId) && (
        <div className="mt-4 flex flex-nowrap items-center gap-2.5">
          {toolbarLeading}
          {!toolbarPortalId && (
            <div className="ml-auto flex flex-nowrap items-center gap-2.5">
              {searchAndFilters}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
          {/* LOBs column */}
          <aside className="flex flex-col self-start overflow-hidden rounded-xl border border-border bg-card shadow-card lg:sticky lg:top-6">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-transparent px-4 py-2.5">
              <div className="min-w-0">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  Lines of business
                </h2>
              </div>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {fmt(LOB_CATALOG.length)}
              </span>
            </div>
            <ul
              className="divide-y divide-border p-0"
              role="listbox"
              aria-label="Lines of business"
            >
              {buckets.map(({ key, name, brand, templates, isNoMapping }) => {
                const active = selectedKey === key;
                const isDropTarget = dropTargetKey === key;
                const needsCount = templates.filter((t) => isNeedsReview(t)).length;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => selectLob(key)}
                      onDragOver={(e) => {
                        const types = Array.from(e.dataTransfer.types);
                        const isTemplateDrag =
                          draggingIds.length > 0 || types.includes(DRAG_MIME);
                        if (!isTemplateDrag) return;
                        if (draggingIds.length > 0 && !canDropIdsOn(key, draggingIds)) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        setDropTargetKey(key);
                      }}
                      onDragLeave={() => {
                        setDropTargetKey((prev) => (prev === key ? null : prev));
                      }}
                      onDrop={(e) => handleDropOnLob(key, e)}
                      className={classNames(
                        "flex w-full items-center gap-3 border-l-[3px] px-4 py-3 text-left transition",
                        active
                          ? "border-l-ai bg-ai-soft text-foreground"
                          : "border-l-transparent hover:bg-muted/50",
                        isDropTarget && "bg-ai-soft ring-inset ring-2 ring-ai/40",
                      )}
                    >
                      <div
                        className={classNames(
                          "grid size-8 shrink-0 place-items-center overflow-hidden rounded-md border border-border",
                          isNoMapping ? "bg-muted text-muted-foreground" : "bg-white",
                        )}
                      >
                        {isNoMapping ? (
                          <Unlink className="size-3.5" aria-hidden />
                        ) : (
                          <img
                            src={hdfcLogo}
                            alt=""
                            className="size-6 object-contain"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className="truncate text-[13px] font-semibold tracking-tight"
                          title={brand ? `${name} · ${brand}` : name}
                        >
                          <span>{name}</span>
                          {brand && (
                            <span className="font-medium text-muted-foreground">
                              {" "}
                              · {brand}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          {isNoMapping
                            ? `${fmt(templates.length)} templates`
                            : activeTab === "suggestions"
                              ? (
                                  <>
                                    {fmt(templates.length)} suggested
                                    {needsCount > 0 && (
                                      <>
                                        {" · "}
                                        <span className="text-[oklch(0.45_0.14_75)]">
                                          {fmt(needsCount)} need review
                                        </span>
                                      </>
                                    )}
                                  </>
                                )
                              : `${fmt(templates.length)} templates`}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Templates column */}
          <div className="@container flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_4%,transparent)]">
            {selectedBucket && (
              <div className="shrink-0 border-b border-border bg-surface/50 px-4 py-3">
                <h2 className="truncate text-[12px] font-semibold tracking-tight text-foreground">
                  {selectedBucket.name}
                  {selectedBucket.brand && (
                    <span className="font-medium text-muted-foreground">
                      {" "}
                      · {selectedBucket.brand}
                    </span>
                  )}
                </h2>
              </div>
            )}
            {activeTab === "suggestions" && !selectedIsNoMapping && (
              <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/70 px-4 py-2.5">
                <Checkbox
                  checked={
                    allVisibleSelected
                      ? true
                      : someVisibleSelected
                        ? "indeterminate"
                        : false
                  }
                  disabled={visibleIds.length === 0}
                  onCheckedChange={() => {
                    if (allVisibleSelected) removeReviewSelection(visibleIds);
                    else addReviewSelection(visibleIds);
                  }}
                  aria-label="Select all templates on this page"
                  className={ROW_CHECKBOX_CLASS}
                />
                <FilterChip
                  label="All"
                  count={confidenceCounts.all}
                  active={confidenceFilter === "all"}
                  onClick={() => setConfidenceFilter("all")}
                />
                <FilterChip
                  label="High confidence"
                  count={confidenceCounts.high}
                  active={confidenceFilter === "high"}
                  onClick={() => setConfidenceFilter("high")}
                />
                <div className="inline-flex items-center gap-1">
                  <FilterChip
                    label="Needs review"
                    count={confidenceCounts.needs}
                    active={confidenceFilter === "needs"}
                    onClick={() => setConfidenceFilter("needs")}
                  />
                  <NeedsReviewInfo />
                </div>
              </div>
            )}

            <div className={classNames("relative min-w-0", isDense && "overflow-x-auto")}>
              {isDense && selectedTemplates.length > 0 && (
                <div
                  role="row"
                  className={classNames(
                    "grid shrink-0 items-center border-b border-border bg-surface/60 px-4 py-2.5 text-[10px] font-bold tracking-[0.08em] uppercase text-muted-foreground",
                    isDense && "min-w-[720px]",
                    DENSE_GRID,
                  )}
                >
                  <span aria-hidden className="block size-7" />
                  <span aria-hidden className="block size-7" />
                  <span>Template</span>
                  <span>Message</span>
                  <span>Confidence</span>
                  <span>Header</span>
                  <span>TSP</span>
                </div>
              )}

              {showDragHint && !loadError && selectedTemplates.length > 0 && (
                <div className="pointer-events-none absolute left-11 top-22 z-20">
                  <div className="pointer-events-auto relative max-w-[340px] rounded-xl bg-[oklch(0.21_0.03_259)] px-4 py-3 shadow-[0_6px_16px_color-mix(in_oklab,var(--foreground)_20%,transparent)]">
                    <button
                      type="button"
                      onClick={dismissDragHint}
                      className="absolute right-2 top-2 rounded-md p-1 text-white/60 transition hover:text-white"
                      aria-label="Close drag-and-drop tip"
                    >
                      <X className="size-3.5" />
                    </button>
                    <p className="pr-5 text-[13px] leading-6 text-white/95">
                      Hold the dots and <span className="font-semibold">drag onto a LOB</span> to
                      change a mapping.
                    </p>
                    <div className="absolute -top-1.5 left-1 size-3 rotate-45 bg-[oklch(0.21_0.03_259)]" />
                  </div>
                </div>
              )}

              <ul
                className={classNames(
                  "divide-y divide-border/60 p-0",
                  isDense && selectedTemplates.length > 0 && "min-w-[720px]",
                )}
                aria-multiselectable="true"
                aria-label="Templates"
              >
              {selectedTemplates.length === 0 ? (
                <li className="list-none">
                  <MappingEmptyState
                    variant={
                      q || forceFilteredEmpty || hasAttributeFilters ? "filtered" : "empty"
                    }
                    title={
                      q || forceFilteredEmpty || hasAttributeFilters
                        ? "No templates match your filters"
                        : selectedIsNoMapping
                          ? "No unmapped templates"
                          : hideAi || previewAllSentForApproval(preview)
                            ? "All suggestions are cleared"
                            : confidenceFilter === "high"
                              ? "No high-confidence suggestions here"
                              : confidenceFilter === "needs"
                                ? "Nothing needs review here"
                                : activeTab === "suggestions"
                                  ? "No unmapped templates pending review"
                                  : "Nothing in this LOB"
                    }
                    description={
                      q || forceFilteredEmpty || hasAttributeFilters
                        ? "Try another search or clear filters to see templates in this LOB again."
                        : selectedIsNoMapping
                          ? "Templates without a LOB will show up here. Drag one onto a LOB to map it."
                          : hideAi || previewAllSentForApproval(preview)
                            ? "Every mapping suggestion was sent for approval or cleared. New agent runs will appear here."
                            : confidenceFilter !== "all"
                              ? "Try the other confidence chip, or clear the filter to see all unmapped templates in this LOB."
                              : activeTab === "suggestions"
                                ? "All templates for this LOB are cleared, or already mapped."
                                : "Nothing in this LOB for the selected queue."
                    }
                    action={
                      confidenceFilter !== "all" &&
                      !q &&
                      !forceFilteredEmpty &&
                      !hasAttributeFilters ? (
                        <button
                          type="button"
                          onClick={() => setConfidenceFilter("all")}
                          className="text-sm font-semibold text-ai hover:underline"
                        >
                          Show all
                        </button>
                      ) : q || forceFilteredEmpty || hasAttributeFilters ? (
                        <button
                          type="button"
                          onClick={() => {
                            setQueryInput("");
                            clearAppliedFilters();
                          }}
                          className="text-sm font-semibold text-ai hover:underline"
                        >
                          Clear filters
                        </button>
                      ) : undefined
                    }
                  />
                </li>
              ) : (
                paged.slice.map((t) => {
                  const isChecked = selectedIds.has(t.id);
                  const isDragging = draggingIds.includes(t.id);
                  const needsReview = needsManualReview(t);
                  const confPct = Math.round(t.confidence * 100);
                  const showConfidence = activeTab === "suggestions" && !selectedIsNoMapping;

                  const onDragStart = (e: DragEvent) => {
                    const ids =
                      selectedIds.has(t.id) && selectedIds.size > 0
                        ? [...selectedIds]
                        : [t.id];
                    if (!selectedIds.has(t.id)) {
                      setReviewSelection([t.id]);
                    }
                    setDraggingIds(ids);
                    e.dataTransfer.setData(DRAG_MIME, JSON.stringify(ids));
                    e.dataTransfer.effectAllowed = "move";
                  };

                  const onDragEnd = () => {
                    setDraggingIds([]);
                    setDropTargetKey(null);
                  };

                  if (isDense) {
                    return (
                      <li key={t.id}>
                        <div
                          draggable
                          onDragStart={onDragStart}
                          onDragEnd={onDragEnd}
                          className={classNames(
                            "group grid cursor-grab items-center rounded-none border-0 bg-card px-4 py-3.5 active:cursor-grabbing transition",
                            DENSE_GRID,
                            isChecked ? "bg-muted/60" : "hover:bg-muted/30",
                            isDragging && "opacity-50",
                          )}
                        >
                          <div
                            className="grid size-7 place-items-center"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => toggleReviewSelection(t.id)}
                              aria-label={`Select ${t.title}`}
                              className={ROW_CHECKBOX_CLASS}
                            />
                          </div>
                          <span
                            className="grid size-7 shrink-0 place-items-center"
                            aria-hidden
                          >
                            <GripVertical className={ROW_GRIP_CLASS} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <TooltipProvider delayDuration={150}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="truncate text-[13px] font-semibold tracking-tight text-foreground cursor-default">
                                      {t.title}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="bottom"
                                    align="start"
                                    className="max-w-xs bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed whitespace-normal"
                                  >
                                    {t.title}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <span className="shrink-0 font-mono text-[11px] text-muted-foreground/70">
                                {t.id}
                              </span>
                              {isDragging && draggingIds.length > 1 && isChecked && (
                                <span className="inline-flex shrink-0 rounded-md bg-ai px-1.5 py-0.5 text-[10px] font-bold text-ai-foreground">
                                  {fmt(draggingIds.length)}
                                </span>
                              )}
                            </div>
                          </div>
                          <TooltipProvider delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="line-clamp-2 cursor-default text-[12px] leading-5 text-muted-foreground">
                                  {t.sample}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent
                                side="bottom"
                                align="start"
                                className="max-w-sm bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed whitespace-normal"
                              >
                                {t.sample}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          <div>
                            {showConfidence ? (
                              <ConfidenceBadge
                                pct={confPct}
                                needsReview={needsReview}
                                conflictLobName={t.conflictLobName}
                              />
                            ) : (
                              <span className="text-[12px] text-muted-foreground">—</span>
                            )}
                          </div>
                          <div>
                            <span className="inline-flex rounded-md bg-accent/80 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-ai">
                              {t.header}
                            </span>
                          </div>
                          <div className="text-[12px] text-muted-foreground">{t.tsp}</div>
                        </div>
                      </li>
                    );
                  }

                  return (
                    <li key={t.id}>
                      <div
                        draggable
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                        className={classNames(
                          "group flex cursor-grab items-center gap-2.5 rounded-none border-0 bg-card px-4 py-4 active:cursor-grabbing transition",
                          isChecked ? "bg-muted/50" : "hover:bg-muted/25",
                          isDragging && "opacity-50",
                        )}
                      >
                        <div className="flex shrink-0 items-center gap-2">
                          <div
                            className="shrink-0"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => toggleReviewSelection(t.id)}
                              aria-label={`Select ${t.title}`}
                              className={ROW_CHECKBOX_CLASS}
                            />
                          </div>
                          <GripVertical className={ROW_GRIP_CLASS} aria-hidden />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <TooltipProvider delayDuration={150}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="min-w-0 truncate text-[14px] font-semibold tracking-tight text-foreground cursor-default">
                                    {t.title}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent
                                  side="bottom"
                                  align="start"
                                  className="max-w-xs bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed whitespace-normal"
                                >
                                  {t.title}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <span className="shrink-0 font-mono text-[12px] text-muted-foreground/65">
                              {t.id}
                            </span>
                            {isDragging && draggingIds.length > 1 && isChecked && (
                              <span className="inline-flex shrink-0 rounded-md bg-ai px-1.5 py-0.5 text-[10px] font-bold text-ai-foreground">
                                {fmt(draggingIds.length)}
                              </span>
                            )}
                          </div>
                          <TooltipProvider delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="line-clamp-1 cursor-default text-[13px] leading-relaxed text-muted-foreground">
                                  {t.sample}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent
                                side="bottom"
                                align="start"
                                className="max-w-sm bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed whitespace-normal"
                              >
                                {t.sample}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 pt-0.5">
                          {showConfidence && (
                            <ConfidenceBadge
                              pct={confPct}
                              needsReview={needsReview}
                              conflictLobName={t.conflictLobName}
                            />
                          )}
                          <div
                            className="shrink-0"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <TooltipProvider delayDuration={150}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
                                    aria-label={`Details for ${t.title}`}
                                  >
                                    <Info className="size-3.5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent
                                  side="left"
                                  align="start"
                                  className="w-56 bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2.5"
                                >
                                  <dl className="space-y-1.5 text-xs">
                                    <div className="flex items-baseline justify-between gap-3">
                                      <dt className="text-muted-foreground">Header</dt>
                                      <dd className="font-mono font-semibold text-foreground">
                                        {t.header}
                                      </dd>
                                    </div>
                                    <div className="flex items-baseline justify-between gap-3">
                                      <dt className="text-muted-foreground">Registered DLT</dt>
                                      <dd className="font-medium text-foreground">{t.tsp}</dd>
                                    </div>
                                  </dl>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })
              )}
            </ul>
            </div>

            {selectedTemplates.length > 0 && (
              <div className="shrink-0 border-t border-border p-3 bg-surface/50">
                <TablePagination
                  page={paged.page}
                  pageSize={pageSize}
                  total={selectedTemplates.length}
                  noun="templates"
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                />
              </div>
            )}
            </div>
          </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-[400px]"
        >
          <SheetHeader className="space-y-0 border-b border-border px-6 pt-6 pb-4 text-left">
            <SheetTitle className="pr-8 text-xl font-bold tracking-tight">Filters</SheetTitle>
          </SheetHeader>

          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                  Confidence score
                </h3>
                {draftConfidenceFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setDraftConfidenceFilter("all")}
                    className="text-xs font-semibold text-ai hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ul className="space-y-1">
                {(
                  [
                    {
                      key: "high" as const,
                      label: "High confidence",
                      count: filterCounts.confidence.high,
                    },
                    {
                      key: "needs" as const,
                      label: "Needs review",
                      count: filterCounts.confidence.needs,
                    },
                  ] as const
                ).map(({ key, label, count }) => (
                  <li key={key}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2.5 transition hover:bg-muted/50">
                      <input
                        type="radio"
                        name="confidence-filter"
                        checked={draftConfidenceFilter === key}
                        onChange={() => setDraftConfidenceFilter(key)}
                        className="size-4 border-border accent-[var(--ai)]"
                      />
                      <span className="flex-1 text-sm font-medium">{label}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {count}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                  Registered DLT
                </h3>
                {draftTsps.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftTsps(new Set())}
                    className="text-xs font-semibold text-ai hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ul className="space-y-1">
                {TSP_OPTIONS.map((tsp) => (
                  <li key={tsp}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2.5 transition hover:bg-muted/50">
                      <input
                        type="checkbox"
                        checked={draftTsps.has(tsp)}
                        onChange={() => setDraftTsps((prev) => toggleInSet(prev, tsp))}
                        className="size-4 rounded border-border accent-[var(--ai)]"
                      />
                      <span className="flex-1 text-sm font-medium">{tsp}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {filterCounts.tsps[tsp] ?? 0}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                  Header
                </h3>
                {draftHeaders.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftHeaders(new Set())}
                    className="text-xs font-semibold text-ai hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ul className="space-y-1">
                {HEADER_OPTIONS.map((header) => (
                  <li key={header}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2.5 transition hover:bg-muted/50">
                      <input
                        type="checkbox"
                        checked={draftHeaders.has(header)}
                        onChange={() => setDraftHeaders((prev) => toggleInSet(prev, header))}
                        className="size-4 rounded border-border accent-[var(--ai)]"
                      />
                      <span className="flex-1 font-mono text-sm font-medium">{header}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {filterCounts.headers[header] ?? 0}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <SheetFooter className="flex-row justify-end gap-2 border-t border-border px-6 py-4 sm:space-x-0">
            <button
              type="button"
              onClick={clearDraftFilters}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-muted"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={applyFilters}
              className="rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-ai-foreground shadow-ai transition hover:opacity-95"
            >
              Apply
            </button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <SendForApprovalDialog
        open={pendingDrop !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDrop(null);
        }}
        count={pendingDropCount}
        title={pendingDropTitle}
        description={pendingDropDescription}
        cancelLabel="Cancel"
        onConfirm={confirmPendingDrop}
      />
    </section>
  );
}

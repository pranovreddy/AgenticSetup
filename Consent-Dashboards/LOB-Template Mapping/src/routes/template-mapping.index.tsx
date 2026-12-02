import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppSidebar, AppTopbar } from "@/components/app-sidebar";
import hdfcLogo from "@/assets/hdfc-bank-logo.png";
import {
  Search,
  Filter,
  Shuffle,
  ChevronDown,
  GripVertical,
  Upload,
  Sparkles,
  Info,
  AlertTriangle,
  Unlink,
  X,
  Clock,
  CircleX,
} from "lucide-react";
import { useEffect, useMemo, useState, type DragEvent } from "react";
import { z } from "zod";
import {
  LOB_CATALOG,
  LOB_NAMES,
  Tsp,
  approveTemplates,
  computeSubmissionNextStages,
  groupByAssigned,
  isLobDeactivated,
  isShownInInventory,
  isUnderReview,
  lobIdFromName,
  lobName,
  mappingChangeActionLabel,
  needsMapping,
  normalizeInventoryTab,
  proposeMappingChange,
  submitForRegulatorApproval,
  templateListTab,
  templateTabCounts,
  useMappingStore,
  type SubmissionNextStageBreakdown,
  type TemplateListTab,
  type TemplateMapping,
} from "@/lib/template-mapping-store";
import { NO_MAPPING_KEY } from "@/components/mapping-matcher-view";
import { LobAssignDialog } from "@/components/lob-assign-dialog";
import { SendForApprovalDialog } from "@/components/send-for-approval-dialog";
import { SubmittedForApprovalDialog } from "@/components/submitted-for-approval-dialog";
import {
  previewForcesFilteredEmpty,
  previewForcesInventoryTabEmpty,
  previewDltFailureMode,
  previewDltFailureForIndex,
  previewForcesDltFailureTab,
  previewHidesUnmapped,
  previewInventoryLoadError,
  useMappingPreviewState,
} from "@/lib/mapping-preview-store";
import { MappingEmptyState } from "@/components/mapping-empty-state";
import { MappingSummaryCharts } from "@/components/mapping-summary-charts";
import {
  DEFAULT_PAGE_SIZE,
  TablePagination,
  paginate,
} from "@/components/table-pagination";
import {
  effectiveSearchQuery,
  matchesTemplateSearch,
  sortInventoryTemplates,
  useDebouncedValue,
  type InventorySort,
} from "@/lib/mapping-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

export const Route = createFileRoute("/template-mapping/")({
  validateSearch: z.object({
    tab: z
      .enum([
        "active",
        "pending",
        "rejected",
        "blacklisted",
        "suspended",
        "mapped",
        "unmapped",
      ])
      .optional()
      .catch(undefined),
    q: z.string().optional().catch(undefined),
    sort: z
      .enum(["traffic_desc", "pending_oldest", "rejected_newest", "id_asc", "id_desc"])
      .optional()
      .catch(undefined),
    page: z.coerce.number().int().positive().optional().catch(undefined),
    pageSize: z
      .union([z.literal(10), z.literal(20), z.literal(50), z.literal(100)])
      .optional()
      .catch(undefined),
    preview: z.string().optional().catch(undefined),
    dialog: z
      .enum([
        "send-for-approval",
        "submitted",
        "lob-assign",
        "versioned-remap",
        "ai-prerequisite",
      ])
      .optional()
      .catch(undefined),
  }),
  head: () => ({
    meta: [
      { title: "LOB-Promo Template Mapping · WiselyConsent" },
      {
        name: "description",
        content: "Browse DLT templates by Line of Business.",
      },
    ],
  }),
  component: TemplateMappingPage,
});

const TSP_OPTIONS: Tsp[] = ["Airtel", "Vodafone", "Jio", "BSNL"];
const HEADER_OPTIONS = ["HDFCBK", "HDFCHL", "HDFCCC"] as const;
const STATUS_FILTER_OPTIONS: { key: TemplateListTab; label: string }[] = [
  { key: "unmapped", label: "Unmapped" },
  { key: "mapped", label: "Mapped" },
  { key: "pending", label: "Pending approval" },
  { key: "rejected", label: "Rejected" },
];
const DRAG_MIME = "application/x-template-ids";

function defaultSortForTab(tab: TemplateListTab): InventorySort {
  if (tab === "pending") return "pending_oldest";
  if (tab === "rejected") return "rejected_newest";
  return "traffic_desc";
}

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

function TemplateRowTitle({ title, id }: { title: string; id: string }) {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="min-w-0 truncate text-[14px] font-semibold tracking-tight text-foreground cursor-default">
              {title}
            </span>
          </TooltipTrigger>
          <TooltipContent
            side="bottom"
            align="start"
            className="max-w-xs bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed whitespace-normal"
          >
            {title}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <span className="shrink-0 font-mono text-[12px] text-muted-foreground/65">{id}</span>
    </div>
  );
}

function TemplateDetailsInfo({
  title,
  header,
  tsp,
}: {
  title: string;
  header: string;
  tsp: string;
}) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
            aria-label={`Details for ${title}`}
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
              <dd className="font-mono font-semibold text-foreground">{header}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Registered DLT</dt>
              <dd className="font-medium text-foreground">{tsp}</dd>
            </div>
          </dl>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function SelectionCart({
  count,
  actionLabel,
  onClear,
  onConfirm,
}: {
  count: number;
  actionLabel: string;
  onClear: () => void;
  onConfirm: () => void;
}) {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-6 z-50 left-0 right-0 pointer-events-none lg:left-64">
      <div className="mx-auto max-w-[1200px] px-8 pointer-events-auto">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-brand px-5 py-3.5 shadow-[0_8px_32px_0_color-mix(in_oklab,var(--brand)_25%,transparent),0_0_0_1px_color-mix(in_oklab,var(--brand)_8%,transparent)]">
          <p className="text-sm text-brand-foreground tabular-nums">
            Selected {count.toLocaleString("en-IN")}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center justify-center rounded-md border border-brand-foreground/20 bg-brand-foreground/10 px-3.5 py-1.5 text-xs font-medium text-brand-foreground hover:bg-brand-foreground/15 transition"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex items-center justify-center rounded-md bg-ai px-4 py-1.5 text-xs font-medium text-ai-foreground hover:opacity-95 transition"
            >
              {actionLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function matchesAttributeFilters(
  t: {
    id: string;
    title: string;
    header: string;
    sample: string;
    tsp: Tsp;
    assignedLobId: string | null;
    lastUsed: string;
  },
  selectedTsps: Set<Tsp>,
  selectedHeaders: Set<string>,
  selectedLobs: Set<string>,
) {
  if (selectedLobs.size > 0 && (!t.assignedLobId || !selectedLobs.has(t.assignedLobId))) {
    return false;
  }
  if (selectedTsps.size > 0 && !selectedTsps.has(t.tsp)) return false;
  if (selectedHeaders.size > 0 && !selectedHeaders.has(t.header)) return false;
  return true;
}

function matchesStatusFilters(
  t: TemplateMapping,
  selectedStatuses: Set<TemplateListTab>,
) {
  if (selectedStatuses.size === 0) return true;
  if (selectedStatuses.has(templateListTab(t))) return true;
  // In-flight first maps stay in Unmapped / No Mapping but still match a Pending filter.
  if (selectedStatuses.has("pending") && t.regulatorStatus === "pending") {
    return true;
  }
  return false;
}

function matchesSearchQuery(
  t: {
    id: string;
    title: string;
    header: string;
    sample: string;
    tsp: Tsp;
    assignedLobId: string | null;
    lastUsed: string;
  },
  q: string,
) {
  if (!q) return true;
  return matchesTemplateSearch(t as TemplateMapping, q, lobName(t.assignedLobId));
}

function matchesFilters(
  t: {
    id: string;
    title: string;
    header: string;
    sample: string;
    tsp: Tsp;
    assignedLobId: string | null;
    lastUsed: string;
  },
  q: string,
  selectedTsps: Set<Tsp>,
  selectedHeaders: Set<string>,
  selectedLobs: Set<string>,
  selectedStatuses: Set<TemplateListTab> = new Set(),
) {
  if (!matchesAttributeFilters(t, selectedTsps, selectedHeaders, selectedLobs)) {
    return false;
  }
  if (!matchesStatusFilters(t as TemplateMapping, selectedStatuses)) return false;
  return matchesSearchQuery(t, q);
}

function TemplateMappingPage() {
  const snap = useMappingStore();
  const navigate = useNavigate({ from: Route.fullPath });
  const search = Route.useSearch();
  const { tab: tabFromSearch, q: qFromSearch, sort: sortFromSearch, page: pageFromSearch, pageSize: pageSizeFromSearch } =
    search;
  const preview = useMappingPreviewState();
  const hideUnmapped = previewHidesUnmapped(preview);
  const forceFilteredEmpty = previewForcesFilteredEmpty(preview);
  const inventoryLoadError = previewInventoryLoadError(preview);
  const dltFailurePreview = previewDltFailureMode(preview);
  const [activeTab, setActiveTab] = useState<TemplateListTab>(
    () => normalizeInventoryTab(tabFromSearch) ?? "unmapped",
  );
  const [selectedLobId, setSelectedLobId] = useState<string>("");
  const showingUnmappedList = activeTab === "unmapped";
  const showingNeedsMapping = showingUnmappedList;
  const hideLobRail = showingUnmappedList;
  const forceTabEmpty = previewForcesInventoryTabEmpty(preview, activeTab);
  const [queryInput, setQueryInput] = useState(qFromSearch ?? "");
  const debouncedQuery = useDebouncedValue(queryInput);
  const knownIds = useMemo(() => snap.templates.map((t) => t.id), [snap.templates]);
  const q = effectiveSearchQuery(debouncedQuery, knownIds);
  const sort: InventorySort = sortFromSearch ?? defaultSortForTab(activeTab);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedTsps, setSelectedTsps] = useState<Set<Tsp>>(new Set());
  const [selectedHeaders, setSelectedHeaders] = useState<Set<string>>(new Set());
  const [selectedLobs, setSelectedLobs] = useState<Set<string>>(new Set());
  const [selectedStatuses, setSelectedStatuses] = useState<Set<TemplateListTab>>(new Set());
  const [draftTsps, setDraftTsps] = useState<Set<Tsp>>(new Set());
  const [draftHeaders, setDraftHeaders] = useState<Set<string>>(new Set());
  const [draftLobs, setDraftLobs] = useState<Set<string>>(new Set());
  const [draftStatuses, setDraftStatuses] = useState<Set<TemplateListTab>>(new Set());
  const [lobDraft, setLobDraft] = useState(LOB_NAMES[0] ?? "");
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false);
  const [sendConfirmIds, setSendConfirmIds] = useState<string[]>([]);
  const [pendingDrop, setPendingDrop] = useState<{
    ids: string[];
    targetLobId: string;
  } | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [successCount, setSuccessCount] = useState(0);
  const [nextStages, setNextStages] = useState<SubmissionNextStageBreakdown | null>(null);
  const [pageSize, setPageSize] = useState<10 | 20 | 50 | 100>(
    pageSizeFromSearch ?? DEFAULT_PAGE_SIZE,
  );
  const [lobPage, setLobPage] = useState(pageFromSearch ?? 1);
  const [listPage, setListPage] = useState(pageFromSearch ?? 1);
  const [selectedUnmapped, setSelectedUnmapped] = useState<Set<string>>(new Set());
  const [bulkMapOpen, setBulkMapOpen] = useState(false);
  const [aiMapConfirmOpen, setAiMapConfirmOpen] = useState(false);
  const [matcherKey, setMatcherKey] = useState<string>(NO_MAPPING_KEY);
  const [draggingIds, setDraggingIds] = useState<string[]>([]);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  useEffect(() => {
    const next = normalizeInventoryTab(tabFromSearch) ?? "unmapped";
    setActiveTab(next);
    setListPage(1);
    setLobPage(1);
    setSelectedUnmapped(new Set());
    if (tabFromSearch !== next) {
      void navigate({
        search: (prev) => ({
          ...prev,
          tab: next,
          q: queryInput.trim() || undefined,
          sort: defaultSortForTab(next),
          page: 1,
          pageSize,
        }),
        replace: true,
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep URL query in sync after debounce (§13.1)
  useEffect(() => {
    const nextQ = queryInput.trim() || undefined;
    if ((qFromSearch ?? undefined) === nextQ) return;
    setListPage(1);
    setLobPage(1);
    void navigate({
      search: (prev) => ({
        ...prev,
        tab: activeTab,
        q: nextQ,
        sort,
        page: 1,
        pageSize,
      }),
      replace: true,
    });
  }, [debouncedQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (qFromSearch != null && qFromSearch !== queryInput) {
      setQueryInput(qFromSearch);
    }
  }, [qFromSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const normalized = normalizeInventoryTab(tabFromSearch);
    if (normalized && normalized !== activeTab) {
      setActiveTab(normalized);
      setListPage(1);
      setLobPage(1);
      setSelectedUnmapped(new Set());
    }
  }, [tabFromSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const tabFromPreview =
      preview === "empty-unmapped"
        ? "unmapped"
        : preview === "empty-mapped"
          ? "mapped"
          : preview === "empty-pending" || previewForcesDltFailureTab(preview)
            ? "pending"
            : preview === "empty-rejected"
              ? "rejected"
              : null;
    if (!tabFromPreview) return;
    if (tabFromPreview === activeTab) return;
    setActiveTab(tabFromPreview);
    setListPage(1);
    setLobPage(1);
    setSelectedUnmapped(new Set());
    void navigate({
      search: {
        tab: tabFromPreview,
        q: queryInput.trim() || undefined,
        sort: defaultSortForTab(tabFromPreview),
        page: 1,
        pageSize,
      },
    });
  }, [preview]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (inventoryLoadError) setSelectedUnmapped(new Set());
  }, [inventoryLoadError]);

  function confirmBulkLobDialog() {
    const id = lobIdFromName(lobDraft);
    if (!id || selectedUnmapped.size === 0) return;
    const ids = [...selectedUnmapped];
    const fromUnmapped = ids.every((tid) => {
      const t = snap.templates.find((row) => row.id === tid);
      return t != null && t.assignedLobId == null;
    });
    proposeMappingChange(ids, id);
    setSelectedUnmapped(new Set());
    setBulkMapOpen(false);
    const name = lobName(id);
    toast.success(
      ids.length === 1
        ? `Pending approval · ${fromUnmapped ? "Mapped" : "Remapped"} to ${name}`
        : `${fmt(ids.length)} templates pending approval · ${fromUnmapped ? "Mapped" : "Remapped"} to ${name}`,
    );
  }

  const sendConfirmTemplates = useMemo(
    () => snap.templates.filter((t) => sendConfirmIds.includes(t.id)),
    [snap.templates, sendConfirmIds],
  );

  function handleSendForApprovalConfirm() {
    if (sendConfirmIds.length === 0) return;
    approveTemplates(sendConfirmIds);
    const result = submitForRegulatorApproval("bulk", { onlyIds: sendConfirmIds });
    setSendConfirmOpen(false);
    if (!result.ok) return;
    setSuccessCount(result.count);
    setNextStages(computeSubmissionNextStages(sendConfirmTemplates));
    setSendConfirmIds([]);
    setSuccessOpen(true);
  }

  const inventoryCounts = useMemo(() => {
    if (inventoryLoadError) {
      return { unmapped: 0, mapped: 0, pending: 0, rejected: 0 };
    }
    const counts = { ...templateTabCounts(snap.templates) };
    if (hideUnmapped) counts.unmapped = 0;
    if (previewForcesInventoryTabEmpty(preview, "unmapped")) counts.unmapped = 0;
    if (previewForcesInventoryTabEmpty(preview, "mapped")) counts.mapped = 0;
    if (previewForcesInventoryTabEmpty(preview, "pending")) counts.pending = 0;
    if (previewForcesInventoryTabEmpty(preview, "rejected")) counts.rejected = 0;
    return counts;
  }, [snap.templates, hideUnmapped, preview, inventoryLoadError]);

  const tabCounts = useMemo(() => {
    if (forceFilteredEmpty || inventoryLoadError) {
      return { unmapped: 0, mapped: 0, pending: 0, rejected: 0 };
    }
    const counts: Record<TemplateListTab, number> = {
      unmapped: 0,
      mapped: 0,
      pending: 0,
      rejected: 0,
    };
    for (const t of snap.templates) {
      if (hideUnmapped && needsMapping(t)) continue;
      if (
        !matchesFilters(
          t,
          q,
          selectedTsps,
          selectedHeaders,
          selectedLobs,
          // Tab chips stay independent of status filters.
          new Set(),
        )
      )
        continue;
      const tab = templateListTab(t);
      if (previewForcesInventoryTabEmpty(preview, tab)) continue;
      counts[tab]++;
    }
    return counts;
  }, [
    snap.templates,
    q,
    selectedTsps,
    selectedHeaders,
    selectedLobs,
    hideUnmapped,
    forceFilteredEmpty,
    inventoryLoadError,
    preview,
  ]);

  const groups = useMemo(() => {
    if (forceFilteredEmpty || forceTabEmpty || inventoryLoadError) return [];
    return groupByAssigned(snap.templates).map(({ lob, templates }) => ({
      lob,
      templates: templates.filter((t) => {
        if (
          !matchesFilters(
            t,
            q,
            selectedTsps,
            selectedHeaders,
            selectedLobs,
            selectedStatuses,
          )
        ) {
          return false;
        }
        if (needsMapping(t)) return false;
        return templateListTab(t) === activeTab;
      }),
    }));
  }, [
    snap.templates,
    activeTab,
    q,
    selectedTsps,
    selectedHeaders,
    selectedLobs,
    selectedStatuses,
    forceFilteredEmpty,
    forceTabEmpty,
    inventoryLoadError,
  ]);

  const groupedTemplateCount = useMemo(
    () => groups.reduce((n, g) => n + g.templates.length, 0),
    [groups],
  );

  const selectedLobTemplates = useMemo(() => {
    const rows = groups.find((g) => g.lob.id === selectedLobId)?.templates ?? [];
    return sortInventoryTemplates(rows, sort);
  }, [groups, selectedLobId, sort]);

  const selectedLob = useMemo(() => {
    return (
      groups.find((g) => g.lob.id === selectedLobId)?.lob ??
      LOB_CATALOG.find((l) => l.id === selectedLobId) ??
      null
    );
  }, [groups, selectedLobId]);

  useEffect(() => {
    setLobPage(1);
    setListPage(1);
  }, [
    selectedLobId,
    activeTab,
    q,
    pageSize,
    selectedTsps,
    selectedHeaders,
    selectedLobs,
    selectedStatuses,
    sort,
  ]);

  const needsMappingList = useMemo(() => {
    if (
      hideUnmapped ||
      forceFilteredEmpty ||
      forceTabEmpty ||
      inventoryLoadError
    ) {
      return [];
    }
    const rows = snap.templates.filter(
      (t) =>
        needsMapping(t) &&
        // Unassigned templates never match a LOB filter — ignore LOB filter here.
        matchesFilters(
          t,
          q,
          selectedTsps,
          selectedHeaders,
          new Set(),
          selectedStatuses,
        ),
    );
    return sortInventoryTemplates(rows, sort);
  }, [
    snap.templates,
    q,
    sort,
    selectedTsps,
    selectedHeaders,
    selectedStatuses,
    hideUnmapped,
    forceFilteredEmpty,
    forceTabEmpty,
    inventoryLoadError,
  ]);

  const flatSelectableList = showingUnmappedList ? needsMappingList : [];

  useEffect(() => {
    if (showingUnmappedList) return;

    const current = groups.find((g) => g.lob.id === selectedLobId);
    if (current && current.templates.length > 0) return;

    const firstWith = groups.find((g) => g.templates.length > 0);
    setSelectedLobId(firstWith?.lob.id ?? LOB_CATALOG[0]?.id ?? "");
  }, [activeTab, groups, selectedLobId, showingUnmappedList]);

  const flatSelectablePaged = paginate(flatSelectableList, listPage, pageSize);
  const flatSelectablePageIds = flatSelectablePaged.slice.map((t) => t.id);
  const allFlatSelectablePageSelected =
    flatSelectablePageIds.length > 0 &&
    flatSelectablePageIds.every((id) => selectedUnmapped.has(id));
  const someFlatSelectablePageSelected = flatSelectablePageIds.some((id) =>
    selectedUnmapped.has(id),
  );
  const selectedLobPaged = paginate(selectedLobTemplates, lobPage, pageSize);
  const filterCount =
    selectedTsps.size +
    selectedHeaders.size +
    selectedLobs.size +
    selectedStatuses.size;

  const matcherBuckets = useMemo(() => {
    if (forceFilteredEmpty || inventoryLoadError) {
      return [
        {
          key: NO_MAPPING_KEY,
          name: "No Mapping",
          brand: null as string | null,
          templates: [] as TemplateMapping[],
          isNoMapping: true,
        },
        ...LOB_CATALOG.map((lob) => ({
          key: lob.id,
          name: lob.name,
          brand: lob.brand as string | null,
          templates: [] as TemplateMapping[],
          isNoMapping: false,
        })),
      ];
    }

    const filtered = snap.templates.filter((t) => {
      if (!isShownInInventory(t)) return false;
      if (hideUnmapped && needsMapping(t)) return false;
      if (needsMapping(t)) {
        return matchesFilters(
          t,
          q,
          selectedTsps,
          selectedHeaders,
          new Set(),
          selectedStatuses,
        );
      }
      return matchesFilters(
        t,
        q,
        selectedTsps,
        selectedHeaders,
        selectedLobs,
        selectedStatuses,
      );
    });

    const unmapped = filtered.filter((t) => needsMapping(t));
    const byLob = new Map<string, TemplateMapping[]>();
    for (const lob of LOB_CATALOG) byLob.set(lob.id, []);
    for (const t of filtered) {
      if (!t.assignedLobId) continue;
      const list = byLob.get(t.assignedLobId);
      if (list) list.push(t);
    }

    return [
      {
        key: NO_MAPPING_KEY,
        name: "No Mapping",
        brand: null as string | null,
        templates: sortInventoryTemplates(unmapped, sort),
        isNoMapping: true,
      },
      ...LOB_CATALOG.map((lob) => ({
        key: lob.id,
        name: lob.name,
        brand: lob.brand as string | null,
        templates: sortInventoryTemplates(byLob.get(lob.id) ?? [], sort),
        isNoMapping: false,
      })),
    ];
  }, [
    snap.templates,
    q,
    sort,
    selectedTsps,
    selectedHeaders,
    selectedLobs,
    selectedStatuses,
    hideUnmapped,
    forceFilteredEmpty,
    inventoryLoadError,
  ]);

  const matcherSelectedBucket =
    matcherBuckets.find((b) => b.key === matcherKey) ?? matcherBuckets[0];
  const matcherTemplates = matcherSelectedBucket?.templates ?? [];
  const matcherPaged = paginate(matcherTemplates, listPage, pageSize);
  const matcherSelectablePageIds = matcherPaged.slice
    .filter((t) => canDragTemplate(t))
    .map((t) => t.id);
  const allMatcherPageSelected =
    matcherSelectablePageIds.length > 0 &&
    matcherSelectablePageIds.every((id) => selectedUnmapped.has(id));
  const someMatcherPageSelected = matcherSelectablePageIds.some((id) =>
    selectedUnmapped.has(id),
  );
  const matcherEmpty =
    inventoryLoadError ||
    matcherBuckets.every((b) => b.templates.length === 0);

  useEffect(() => {
    const current = matcherBuckets.find((b) => b.key === matcherKey);
    if (current && current.templates.length > 0) return;
    const firstWith = matcherBuckets.find((b) => b.templates.length > 0);
    setMatcherKey(firstWith?.key ?? NO_MAPPING_KEY);
  }, [matcherBuckets, matcherKey]);

  useEffect(() => {
    setSelectedUnmapped(new Set());
  }, [matcherKey]);

  function currentLobIdOf(templateId: string): string | null {
    const t = snap.templates.find((row) => row.id === templateId);
    return t?.assignedLobId ?? null;
  }

  function canDragTemplate(t: TemplateMapping) {
    return !isUnderReview(t);
  }

  function canDropIdsOn(targetKey: string, ids: string[]) {
    if (ids.length === 0) return false;
    // Inventory matcher: remap between LOBs only — cannot unmap via drag to No Mapping.
    if (targetKey === NO_MAPPING_KEY) return false;
    return ids.some((id) => {
      const t = snap.templates.find((row) => row.id === id);
      return t != null && !isUnderReview(t) && currentLobIdOf(id) !== targetKey;
    });
  }

  function idsToMove(targetKey: string, ids: string[]) {
    if (targetKey === NO_MAPPING_KEY) return [];
    const draggable = ids.filter((id) => {
      const t = snap.templates.find((row) => row.id === id);
      return t != null && !isUnderReview(t);
    });
    return draggable.filter((id) => currentLobIdOf(id) !== targetKey);
  }

  function handleDropOnMatcherLob(targetKey: string, e: DragEvent) {
    e.preventDefault();
    let parsed: string[] = [];
    try {
      const raw = e.dataTransfer.getData(DRAG_MIME);
      parsed = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      parsed = [];
    }
    const ids = parsed.length > 0 ? parsed : draggingIds;
    setDropTargetKey(null);
    setDraggingIds([]);
    if (targetKey === NO_MAPPING_KEY) {
      if (ids.length > 0) {
        toast.error(
          "Templates can’t be moved to No Mapping. Drop them on a LOB instead.",
        );
      }
      return;
    }
    const moveIds = idsToMove(targetKey, ids);
    if (moveIds.length === 0) return;
    setPendingDrop({ ids: moveIds, targetLobId: targetKey });
  }

  function confirmPendingDrop() {
    if (!pendingDrop) return;
    const { ids, targetLobId } = pendingDrop;
    const count = ids.length;
    const fromUnmapped = ids.every((id) => currentLobIdOf(id) == null);
    proposeMappingChange(ids, targetLobId);
    setSelectedUnmapped(new Set());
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

  const filterCounts = useMemo(() => {
    const headers: Record<string, number> = {};
    const tsps: Record<string, number> = {};
    const lobs: Record<string, number> = {};
    const statuses: Record<TemplateListTab, number> = {
      unmapped: 0,
      mapped: 0,
      pending: 0,
      rejected: 0,
    };
    for (const t of snap.templates) {
      headers[t.header] = (headers[t.header] ?? 0) + 1;
      tsps[t.tsp] = (tsps[t.tsp] ?? 0) + 1;
      if (t.assignedLobId) {
        lobs[t.assignedLobId] = (lobs[t.assignedLobId] ?? 0) + 1;
      }
      statuses[templateListTab(t)] += 1;
    }
    return { headers, tsps, lobs, statuses };
  }, [snap.templates]);

  const openFilters = () => {
    setDraftHeaders(new Set(selectedHeaders));
    setDraftTsps(new Set(selectedTsps));
    setDraftLobs(new Set(selectedLobs));
    setDraftStatuses(new Set(selectedStatuses));
    setFiltersOpen(true);
  };

  const applyFilters = () => {
    setSelectedHeaders(new Set(draftHeaders));
    setSelectedTsps(new Set(draftTsps));
    setSelectedLobs(new Set(draftLobs));
    setSelectedStatuses(new Set(draftStatuses));
    setListPage(1);
    setLobPage(1);
    setFiltersOpen(false);
  };

  const clearDraftFilters = () => {
    setDraftHeaders(new Set());
    setDraftTsps(new Set());
    setDraftLobs(new Set());
    setDraftStatuses(new Set());
  };

  const empty =
    inventoryLoadError ||
    forceTabEmpty ||
    (showingUnmappedList
      ? flatSelectableList.length === 0
      : groupedTemplateCount === 0);

  const hasActiveFilters =
    Boolean(q) ||
    filterCount > 0 ||
    forceFilteredEmpty;
  const genuineEmpty =
    inventoryLoadError ||
    forceTabEmpty ||
    inventoryCounts[activeTab] === 0 ||
    (showingNeedsMapping && hideUnmapped);
  const filteredEmpty = empty && !genuineEmpty && hasActiveFilters;

  function selectTab(tab: TemplateListTab) {
    const nextSort = defaultSortForTab(tab);
    setActiveTab(tab);
    setBulkMapOpen(false);
    setSelectedUnmapped(new Set());
    setListPage(1);
    setLobPage(1);
    void navigate({
      search: {
        tab,
        q: queryInput.trim() || undefined,
        sort: nextSort,
        page: 1,
        pageSize,
      },
    });
  }

  const clearAllFilters = () => {
    setQueryInput("");
    setSelectedTsps(new Set());
    setSelectedHeaders(new Set());
    setSelectedLobs(new Set());
    setSelectedStatuses(new Set());
  };

  function updatePage(page: number) {
    if (showingUnmappedList) setListPage(page);
    else setLobPage(page);
    void navigate({
      search: {
        tab: activeTab,
        q: queryInput.trim() || undefined,
        sort,
        page,
        pageSize,
      },
      replace: true,
    });
  }

  function updatePageSize(size: number) {
    const next = size as 10 | 20 | 50 | 100;
    setPageSize(next);
    setListPage(1);
    setLobPage(1);
    void navigate({
      search: {
        tab: activeTab,
        q: queryInput.trim() || undefined,
        sort,
        page: 1,
        pageSize: next,
      },
    });
  }

  const emptyCopy = (() => {
    if (inventoryLoadError) {
      return {
        title: "Couldn't load templates",
        hint: "Something went wrong while loading this inventory. Check your connection and try again.",
        variant: "error" as const,
      };
    }
    if (filteredEmpty) {
      return {
        title: "No templates match your filters",
        hint: "Inventory still has templates in this tab. Clear search or filters to see them.",
        variant: "filtered" as const,
      };
    }
    const genuine: Record<
      TemplateListTab,
      { title: string; hint: string; variant: "empty" }
    > = {
      unmapped: {
        title: "No unmapped templates",
        hint: "Every promotional template already has a line of business, or run AI mapping for new ones.",
        variant: "empty",
      },
      mapped: {
        title: "No mapped templates yet",
        hint: "Assign templates from Unmapped to a line of business, or run AI mapping.",
        variant: "empty",
      },
      pending: {
        title: "No templates pending approval",
        hint: "Nothing is waiting on regulator review right now.",
        variant: "empty",
      },
      rejected: {
        title: "No rejected templates",
        hint: "Regulator rejections will show up here when they come back.",
        variant: "empty",
      },
    };
    return genuine[activeTab];
  })();

  const isActiveLikeTab = activeTab === "mapped";
  const isPendingLikeTab = activeTab === "pending";
  const isRejectedLikeTab = activeTab === "rejected";
  const dashboardTab: TemplateListTab = "mapped";

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <AppSidebar />
      <main className="flex-1 min-w-0 relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-80"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 10% -10%, color-mix(in oklab, var(--ai) 14%, transparent), transparent 70%)",
          }}
        />
        <AppTopbar />
        <div
          className={classNames(
            "relative px-8 pt-6 max-w-[1200px] mx-auto",
            selectedUnmapped.size > 0 ? "pb-28" : "pb-16",
          )}
        >
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold tracking-tight min-w-0 truncate">
              LOB-Promo Template Mapping
            </h1>
            <div className="flex items-center gap-2 shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-xl bg-ai text-ai-foreground px-3.5 py-2 text-sm font-semibold shadow-ai hover:opacity-95 transition"
                  >
                    <Shuffle className="size-4" /> Map Templates
                    <ChevronDown className="size-3.5 opacity-80" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link
                      to="/template-mapping/run"
                      search={{ mode: "bulk" }}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="size-4 text-ai" />
                      Bulk upload
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="flex items-center gap-2 cursor-pointer"
                    onSelect={() => setAiMapConfirmOpen(true)}
                  >
                    <Sparkles className="size-4 text-ai" />
                    AI suggested mapping
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <p
            className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#c7d9fc] bg-[linear-gradient(171deg,#fff_56.76%,#eff4ff_92.27%)] px-4 py-3 text-[12.5px] leading-relaxed text-[#3d4a63] shadow-card"
            role="note"
          >
            <Info className="mt-0.5 size-3.5 shrink-0 text-ai" aria-hidden />
            <span>
              Only templates that are active in DLT are shown here. Blacklisted or
              suspended templates won’t appear in the list below.
            </span>
          </p>

          <MappingSummaryCharts
            onStatusFilter={(status) => {
              if (status === "all") {
                setSelectedStatuses(new Set());
              } else {
                setSelectedStatuses(new Set([status]));
              }
              if (status === "unmapped") {
                setMatcherKey(NO_MAPPING_KEY);
              }
              setListPage(1);
              setLobPage(1);
            }}
          />

          <div className="mt-6 flex flex-nowrap items-center gap-2.5">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search promotional templates"
                className="w-full rounded-xl border border-border bg-card pl-9 pr-3 py-2.5 text-sm placeholder:text-muted-foreground shadow-card focus:outline-none focus:ring-2 focus:ring-ai/25 focus:border-ai/20 transition"
              />
            </div>
            <button
              type="button"
              onClick={openFilters}
              className={classNames(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-semibold transition shrink-0 shadow-card",
                filterCount > 0
                  ? "border-ai/40 bg-ai-soft text-ai"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted",
              )}
            >
              <Filter className="size-3.5" />
              Filters
              {filterCount > 0 && (
                <span className="ml-0.5 rounded-full bg-ai text-ai-foreground size-4 grid place-items-center text-[10px] tabular-nums">
                  {filterCount}
                </span>
              )}
            </button>
          </div>

          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetContent
              side="right"
              className="flex w-full flex-col gap-0 p-0 sm:max-w-[400px]"
            >
              <SheetHeader className="px-6 pt-6 pb-4 border-b border-border text-left space-y-0">
                <SheetTitle className="text-xl font-bold tracking-tight pr-8">Filters</SheetTitle>
              </SheetHeader>

              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
                <section>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-[11px] font-bold tracking-[0.12em] uppercase text-muted-foreground">
                      Status
                    </h3>
                    {draftStatuses.size > 0 && (
                      <button
                        type="button"
                        onClick={() => setDraftStatuses(new Set())}
                        className="text-xs font-semibold text-ai hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1">
                    {STATUS_FILTER_OPTIONS.map(({ key, label }) => (
                      <li key={key}>
                        <label className="flex items-center gap-3 rounded-lg px-1 py-2.5 cursor-pointer hover:bg-muted/50 transition">
                          <input
                            type="checkbox"
                            checked={draftStatuses.has(key)}
                            onChange={() =>
                              setDraftStatuses((prev) => toggleInSet(prev, key))
                            }
                            className="size-4 rounded border-border accent-[var(--ai)]"
                          />
                          <span className="flex-1 text-sm font-medium">{label}</span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {filterCounts.statuses[key] ?? 0}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-[11px] font-bold tracking-[0.12em] uppercase text-muted-foreground">
                      LOB
                    </h3>
                    {draftLobs.size > 0 && (
                      <button
                        type="button"
                        onClick={() => setDraftLobs(new Set())}
                        className="text-xs font-semibold text-ai hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1">
                    {LOB_CATALOG.map((lob) => (
                      <li key={lob.id}>
                        <label className="flex items-center gap-3 rounded-lg px-1 py-2.5 cursor-pointer hover:bg-muted/50 transition">
                          <input
                            type="checkbox"
                            checked={draftLobs.has(lob.id)}
                            onChange={() => setDraftLobs((prev) => toggleInSet(prev, lob.id))}
                            className="size-4 rounded border-border accent-[var(--ai)]"
                          />
                          <span className="flex-1 text-sm font-medium">{lob.name}</span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {filterCounts.lobs[lob.id] ?? 0}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-[11px] font-bold tracking-[0.12em] uppercase text-muted-foreground">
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
                        <label className="flex items-center gap-3 rounded-lg px-1 py-2.5 cursor-pointer hover:bg-muted/50 transition">
                          <input
                            type="checkbox"
                            checked={draftHeaders.has(header)}
                            onChange={() => setDraftHeaders((prev) => toggleInSet(prev, header))}
                            className="size-4 rounded border-border accent-[var(--ai)]"
                          />
                          <span className="flex-1 text-sm font-medium font-mono">{header}</span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {filterCounts.headers[header] ?? 0}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-[11px] font-bold tracking-[0.12em] uppercase text-muted-foreground">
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
                        <label className="flex items-center gap-3 rounded-lg px-1 py-2.5 cursor-pointer hover:bg-muted/50 transition">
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
              </div>

              <SheetFooter className="flex-row justify-end gap-2 border-t border-border px-6 py-4 sm:space-x-0">
                <button
                  type="button"
                  onClick={clearDraftFilters}
                  className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted transition"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={applyFilters}
                  className="rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-ai-foreground shadow-ai hover:opacity-95 transition"
                >
                  Apply
                </button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

            <section className="mt-5 space-y-3" aria-label="Template matcher">
              {matcherEmpty ? (
                <MappingEmptyState
                  variant={
                    inventoryLoadError
                      ? "error"
                      : hasActiveFilters
                        ? "filtered"
                        : "empty"
                  }
                  title={
                    inventoryLoadError
                      ? "Couldn’t load templates"
                      : hasActiveFilters
                        ? "No templates match your filters"
                        : "No templates to map"
                  }
                  description={
                    inventoryLoadError
                      ? "Something went wrong while loading this inventory. Check your connection and try again."
                      : hasActiveFilters
                        ? "Try clearing search or filters to see more templates."
                        : "When templates are available, drag them between No Mapping and lines of business."
                  }
                  action={
                    inventoryLoadError ? (
                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="text-sm font-semibold text-ai hover:underline"
                      >
                        Try again
                      </button>
                    ) : hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="text-sm font-semibold text-ai hover:underline"
                      >
                        Clear filters
                      </button>
                    ) : null
                  }
                />
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
                  <aside className="flex flex-col self-start overflow-hidden rounded-xl border border-border bg-card shadow-card lg:sticky lg:top-10">
                    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-transparent px-4 py-2.5">
                      <h2 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                        Lines of business
                      </h2>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {fmt(LOB_CATALOG.length)}
                      </span>
                    </div>
                    <ul
                      className="divide-y divide-border p-0"
                      role="listbox"
                      aria-label="Lines of business"
                    >
                      {matcherBuckets.map(
                        ({ key, name, brand, templates, isNoMapping }) => {
                          const active = matcherKey === key;
                          const isDropTarget = dropTargetKey === key;
                          const lob = LOB_CATALOG.find((l) => l.id === key);
                          const deactivated = lob ? isLobDeactivated(lob) : false;
                          return (
                            <li key={key}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => {
                                  setMatcherKey(key);
                                  setListPage(1);
                                }}
                                onDragOver={(e) => {
                                  const types = Array.from(e.dataTransfer.types);
                                  const isTemplateDrag =
                                    draggingIds.length > 0 ||
                                    types.includes(DRAG_MIME);
                                  if (!isTemplateDrag) return;
                                  if (isNoMapping) {
                                    // Allow drop so we can show an error toast.
                                    e.preventDefault();
                                    e.dataTransfer.dropEffect = "none";
                                    setDropTargetKey(key);
                                    return;
                                  }
                                  if (
                                    draggingIds.length > 0 &&
                                    !canDropIdsOn(key, draggingIds)
                                  ) {
                                    return;
                                  }
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = "move";
                                  setDropTargetKey(key);
                                }}
                                onDragLeave={() => {
                                  setDropTargetKey((prev) =>
                                    prev === key ? null : prev,
                                  );
                                }}
                                onDrop={(e) => handleDropOnMatcherLob(key, e)}
                                className={classNames(
                                  "flex w-full items-center gap-3 border-l-[3px] px-4 py-3 text-left transition",
                                  active
                                    ? "border-l-ai bg-ai-soft text-foreground"
                                    : "border-l-transparent hover:bg-muted/50",
                                  isDropTarget &&
                                    !isNoMapping &&
                                    "bg-ai-soft ring-inset ring-2 ring-ai/40",
                                  isDropTarget &&
                                    isNoMapping &&
                                    "bg-destructive/5 ring-inset ring-2 ring-destructive/40",
                                  deactivated && !active && "opacity-80",
                                )}
                              >
                                <div
                                  className={classNames(
                                    "grid size-8 shrink-0 place-items-center overflow-hidden rounded-md border border-border",
                                    isNoMapping
                                      ? "bg-muted text-muted-foreground"
                                      : "bg-white",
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
                                    {deactivated && (
                                      <span className="ml-1.5 inline-flex rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground align-middle">
                                        Deactivated
                                      </span>
                                    )}
                                    {brand && (
                                      <span className="font-medium text-muted-foreground">
                                        {" "}
                                        · {brand}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                    {fmt(templates.length)} templates
                                  </div>
                                </div>
                              </button>
                            </li>
                          );
                        },
                      )}
                    </ul>
                    <p className="border-t border-border bg-ai-soft px-3 py-3 text-[12.5px] leading-relaxed text-foreground">
                      Drag a template onto a LOB to propose a mapping. It stays in
                      this list with a pending chip until approval finishes.
                    </p>
                  </aside>

                  <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_4%,transparent)]">
                    <div className="shrink-0 border-b border-border bg-surface/50 px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        {matcherSelectablePageIds.length > 0 ? (
                          <Checkbox
                            checked={
                              allMatcherPageSelected
                                ? true
                                : someMatcherPageSelected
                                  ? "indeterminate"
                                  : false
                            }
                            onCheckedChange={() => {
                              setSelectedUnmapped((prev) => {
                                const next = new Set(prev);
                                if (allMatcherPageSelected) {
                                  for (const id of matcherSelectablePageIds) {
                                    next.delete(id);
                                  }
                                } else {
                                  for (const id of matcherSelectablePageIds) {
                                    next.add(id);
                                  }
                                }
                                return next;
                              });
                            }}
                            aria-label="Select all templates on this page"
                            className="border-muted-foreground/40 data-[state=checked]:bg-ai data-[state=checked]:border-ai"
                          />
                        ) : null}
                        <h2 className="min-w-0 truncate text-[12px] font-semibold tracking-tight text-foreground">
                          {matcherSelectedBucket?.name ?? "Templates"}
                          {matcherSelectedBucket?.brand && (
                            <span className="font-medium text-muted-foreground">
                              {" "}
                              · {matcherSelectedBucket.brand}
                            </span>
                          )}
                        </h2>
                      </div>
                    </div>
                    {matcherTemplates.length === 0 ? (
                      <div className="px-4 py-10">
                        <MappingEmptyState
                          variant="empty"
                          title="No templates in this list"
                          description="Select another LOB, or drag templates here from No Mapping."
                        />
                      </div>
                    ) : (
                      <>
                        <ul className="divide-y divide-border/60 p-0">
                          {matcherPaged.slice.map((t) => {
                            const tab = templateListTab(t);
                            const locked = isUnderReview(t);
                            const canDrag = canDragTemplate(t);
                            const isChecked = selectedUnmapped.has(t.id);
                            const changeAction = mappingChangeActionLabel(t);
                            return (
                              <li key={t.id}>
                                <div
                                  draggable={canDrag}
                                  onDragStart={(e) => {
                                    if (!canDrag) {
                                      e.preventDefault();
                                      return;
                                    }
                                    const ids =
                                      selectedUnmapped.has(t.id) &&
                                      selectedUnmapped.size > 0
                                        ? [...selectedUnmapped].filter((id) => {
                                            const row = snap.templates.find(
                                              (x) => x.id === id,
                                            );
                                            return row != null && canDragTemplate(row);
                                          })
                                        : [t.id];
                                    if (!selectedUnmapped.has(t.id)) {
                                      setSelectedUnmapped(new Set([t.id]));
                                    }
                                    setDraggingIds(ids);
                                    e.dataTransfer.setData(
                                      DRAG_MIME,
                                      JSON.stringify(ids),
                                    );
                                    e.dataTransfer.effectAllowed = "move";
                                  }}
                                  onDragEnd={() => {
                                    setDraggingIds([]);
                                    setDropTargetKey(null);
                                  }}
                                  className={classNames(
                                    "group flex items-center gap-2.5 px-4 py-4 transition",
                                    isChecked
                                      ? "bg-ai-soft/25 hover:bg-ai-soft/30"
                                      : "bg-card hover:bg-muted/25",
                                    canDrag && "cursor-grab active:cursor-grabbing",
                                    locked && "opacity-90",
                                  )}
                                >
                                  {canDrag ? (
                                    <Checkbox
                                      checked={isChecked}
                                      onCheckedChange={() =>
                                        setSelectedUnmapped((prev) =>
                                          toggleInSet(prev, t.id),
                                        )
                                      }
                                      aria-label={`Select ${t.title}`}
                                      className="shrink-0 border-muted-foreground/40 data-[state=checked]:bg-ai data-[state=checked]:border-ai"
                                    />
                                  ) : (
                                    <span className="size-4 shrink-0" aria-hidden />
                                  )}
                                  <span
                                    className={classNames(
                                      "shrink-0 text-muted-foreground",
                                      canDrag
                                        ? "opacity-60 group-hover:opacity-100"
                                        : "opacity-30",
                                    )}
                                    aria-hidden
                                  >
                                    <GripVertical className="size-3.5" />
                                  </span>
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-center gap-2">
                                      <TemplateRowTitle title={t.title} id={t.id} />
                                      {draggingIds.includes(t.id) &&
                                        draggingIds.length > 1 &&
                                        isChecked && (
                                          <span className="inline-flex rounded-full bg-ai px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-ai-foreground">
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
                                  <div className="flex shrink-0 items-center gap-2">
                                    {locked && (
                                      <TooltipProvider delayDuration={150}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <span
                                              className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-warning-soft text-[oklch(0.45_0.14_75)]"
                                              aria-label={
                                                changeAction
                                                  ? `Pending approval · ${changeAction}`
                                                  : "Pending approval"
                                              }
                                            >
                                              <Clock className="size-3" aria-hidden />
                                            </span>
                                          </TooltipTrigger>
                                          <TooltipContent
                                            side="top"
                                            className="max-w-[260px] bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed"
                                          >
                                            <p className="font-semibold">Pending approval</p>
                                            {changeAction ? (
                                              <p className="mt-0.5 text-muted-foreground">
                                                {changeAction}
                                              </p>
                                            ) : null}
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    )}
                                    {tab === "rejected" && (
                                      <TooltipProvider delayDuration={150}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <span
                                              className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive"
                                              aria-label={
                                                changeAction
                                                  ? `Rejected · ${changeAction}`
                                                  : "Rejected"
                                              }
                                            >
                                              <CircleX className="size-3" aria-hidden />
                                            </span>
                                          </TooltipTrigger>
                                          <TooltipContent
                                            side="top"
                                            className="max-w-[260px] bg-popover text-popover-foreground border border-border shadow-pop px-3 py-2 text-xs leading-relaxed"
                                          >
                                            <p className="font-semibold">Rejected</p>
                                            {changeAction ? (
                                              <p className="mt-0.5 text-muted-foreground">
                                                {changeAction}
                                              </p>
                                            ) : null}
                                            {t.rejectionReason ? (
                                              <div className="mt-1.5">
                                                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                                                  Reason
                                                </p>
                                                <p className="mt-0.5 text-muted-foreground">
                                                  {t.rejectionReason}
                                                </p>
                                              </div>
                                            ) : null}
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    )}
                                    <TemplateDetailsInfo
                                      title={t.title}
                                      header={t.header}
                                      tsp={t.tsp}
                                    />
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                        <div className="shrink-0 border-t border-border p-3 bg-surface/50">
                          <TablePagination
                            page={matcherPaged.page}
                            pageSize={pageSize}
                            total={matcherTemplates.length}
                            noun="templates"
                            onPageChange={updatePage}
                            onPageSizeChange={updatePageSize}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>

          <LobAssignDialog
            open={bulkMapOpen}
            template={null}
            bulkCount={selectedUnmapped.size}
            bulkTemplateNames={snap.templates
              .filter((t) => selectedUnmapped.has(t.id))
              .map((t) => t.title)}
            selectedLobName={lobDraft}
            mode={activeTab === "unmapped" ? "map" : "edit"}
            confirmLabel="Send for Approval"
            onOpenChange={(open) => {
              if (!open) setBulkMapOpen(false);
            }}
            onSelectLob={setLobDraft}
            onConfirm={confirmBulkLobDialog}
          />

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

          <SendForApprovalDialog
            open={sendConfirmOpen}
            onOpenChange={(open) => {
              setSendConfirmOpen(open);
              if (!open) setSendConfirmIds([]);
            }}
            count={sendConfirmIds.length}
            onConfirm={handleSendForApprovalConfirm}
          />

          <SubmittedForApprovalDialog
            open={successOpen}
            onOpenChange={setSuccessOpen}
            count={successCount}
            nextStages={nextStages}
            onViewPending={() => selectTab("pending")}
            onBackToDashboard={() => selectTab(dashboardTab)}
          />

          <AlertDialog open={aiMapConfirmOpen} onOpenChange={setAiMapConfirmOpen}>
            <AlertDialogContent className="max-w-[440px] gap-0 overflow-hidden rounded-[14px] border-border bg-card p-0 shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_2px_8px_color-mix(in_oklab,var(--foreground)_6%,transparent)] sm:rounded-[14px]">
              <AlertDialogCancel
                className="absolute right-2.5 top-2.5 mt-0 size-8 rounded-md border border-border bg-muted p-0 text-muted-foreground shadow-none hover:bg-muted hover:text-foreground"
                aria-label="Close"
              >
                <X className="size-4" />
              </AlertDialogCancel>
              <div className="flex flex-col items-center px-8 pb-7 pt-10">
                <div className="grid size-12 place-items-center rounded-full bg-warning/15 text-[oklch(0.45_0.14_75)]">
                  <AlertTriangle className="size-5" />
                </div>
                <AlertDialogHeader className="mt-5 space-y-2 text-center sm:text-center">
                  <AlertDialogTitle className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
                    We recommend adding all LOBs first
                  </AlertDialogTitle>
                  <AlertDialogDescription className="mx-auto max-w-[320px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
                    AI mapping works best when every line of business is already set up. You can
                    still proceed if you’re ready.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="mt-6 flex w-full flex-row items-center justify-center gap-2 space-x-0 sm:justify-center sm:space-x-0">
                  <AlertDialogCancel className="mt-0 h-[38px] rounded-md border-border bg-card px-[19px] text-[13px] font-medium text-foreground shadow-none hover:bg-muted">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="h-[38px] rounded-md bg-ai px-[19px] text-[13px] font-medium text-ai-foreground shadow-none hover:opacity-95"
                    onClick={() =>
                      navigate({ to: "/template-mapping/run", search: { mode: "ai" } })
                    }
                  >
                    Proceed
                  </AlertDialogAction>
                </AlertDialogFooter>
              </div>
            </AlertDialogContent>
          </AlertDialog>

          <SelectionCart
            count={selectedUnmapped.size}
            actionLabel={activeTab === "unmapped" ? "Map Selected" : "Change mapping"}
            onClear={() => setSelectedUnmapped(new Set())}
            onConfirm={() => {
              setLobDraft(LOB_NAMES[0] ?? "");
              setBulkMapOpen(true);
            }}
          />
        </div>
      </main>
    </div>
  );
}

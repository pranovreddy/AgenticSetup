import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppSidebar, AppTopbar } from "@/components/app-sidebar";
import { BulkMappingFlow } from "@/components/bulk-mapping-flow";
import { LobAssignDialog } from "@/components/lob-assign-dialog";
import { MappingMatcherView, NO_MAPPING_KEY } from "@/components/mapping-matcher-view";
import { SendForApprovalDialog } from "@/components/send-for-approval-dialog";
import { DltTechnicalFailureDialog } from "@/components/dlt-technical-failure-dialog";
import { SubmissionPreflightFailureDialog } from "@/components/submission-preflight-failure-dialog";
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
  KNOWN_LOB_IDS,
  LOB_CATALOG,
  LOB_NAMES,
  CONFIDENCE_THRESHOLD,
  applyBulkMappings,
  approveTemplates,
  computeSubmissionNextStages,
  downloadCsv,
  getMappingSnapshot,
  knownTemplateIds,
  lobIdFromName,
  lobName,
  remapTemplates,
  runAgentMapping,
  useMappingStore,
  type SubmissionNextStageBreakdown,
  type TemplateMapping,
} from "@/lib/template-mapping-store";
import {
  clearReviewSelection,
  useReviewSelection,
} from "@/lib/review-selection-store";
import {
  previewDltFailureMode,
  previewPreflightFailureMode,
  previewSplitDltFailures,
  previewSplitPreflightFailures,
  getMappingPreviewState,
  setMappingPreviewState,
  useMappingPreviewState,
  type DltFailurePreviewMode,
  type DltFailureResultItem,
  type MappingPreviewState,
  type PreflightFailureResultItem,
} from "@/lib/mapping-preview-store";
import { SubmittedForApprovalDialog } from "@/components/submitted-for-approval-dialog";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Database,
  Download,
  Info,
  Layers,
  Wand2,
  X,
} from "lucide-react";
import { z } from "zod";

function classNames(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const runSearchSchema = z.object({
  mode: z.enum(["ai", "bulk"]).optional().catch(undefined),
  hold: z.coerce.boolean().optional().catch(undefined),
  /** Skip the agent loading scene and land on review (for captures). */
  ready: z.coerce.boolean().optional().catch(undefined),
  preview: z.string().optional().catch(undefined),
  dialog: z
    .enum([
      "mapping-complete",
      "send-for-approval",
      "submitted",
      "change-mapping",
      "leave-confirm",
      "preflight",
      "dlt",
    ])
    .optional()
    .catch(undefined),
  q: z.string().optional().catch(undefined),
  sort: z
    .enum(["review_default", "confidence_desc", "traffic_desc"])
    .optional()
    .catch(undefined),
  page: z.coerce.number().int().positive().optional().catch(undefined),
  pageSize: z
    .union([z.literal(10), z.literal(20), z.literal(50), z.literal(100)])
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/template-mapping/run")({
  validateSearch: runSearchSchema,
  head: () => ({
    meta: [
      { title: "AI Template Mapping · WiselyConsent" },
      {
        name: "description",
        content:
          "Run the mapping agent, resolve the review queue, or bulk upload template → LOB assignments.",
      },
    ],
  }),
  component: RunPage,
});

function fmt(n: number) {
  return Math.round(n).toLocaleString("en-IN");
}

type OverviewDrill = "suggestions" | "unsuggested" | null;

const AI_RUN_MATCHER_TOOLBAR_ID = "ai-run-matcher-toolbar";

function isOpenSuggestion(t: TemplateMapping) {
  return Boolean(t.agentLobId) && !t.approved && t.regulatorStatus !== "pending";
}

function isUnsuggested(t: TemplateMapping) {
  return (
    !t.agentLobId &&
    !t.assignedLobId &&
    !t.approved &&
    t.regulatorStatus !== "pending"
  );
}

function needsSuggestionReview(t: TemplateMapping) {
  return t.confidence < CONFIDENCE_THRESHOLD || Boolean(t.conflictLobName);
}

function computeOverviewStats(templates: TemplateMapping[]) {
  const scanned = templates.length;
  let suggested = 0;
  let highConfidence = 0;
  let lowConfidence = 0;
  let unsuggested = 0;
  for (const t of templates) {
    if (isUnsuggested(t)) {
      unsuggested += 1;
      continue;
    }
    if (!isOpenSuggestion(t)) continue;
    suggested += 1;
    if (needsSuggestionReview(t)) lowConfidence += 1;
    else highConfidence += 1;
  }
  return { scanned, suggested, highConfidence, lowConfidence, unsuggested };
}

function ScanDonut({
  suggested,
  unsuggested,
  size = 84,
}: {
  suggested: number;
  unsuggested: number;
  size?: number;
}) {
  const total = suggested + unsuggested;
  const suggestedPct = total > 0 ? Math.round((suggested / total) * 100) : 0;
  const r = 30;
  const stroke = 10;
  const c = 2 * Math.PI * r;
  const suggestedLen = total > 0 ? (suggested / total) * c : 0;
  const unsuggestedLen = total > 0 ? (unsuggested / total) * c : 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        aria-hidden
        className="-rotate-90 absolute inset-0"
      >
        <circle cx="36" cy="36" r={r} fill="none" stroke="#e8eef8" strokeWidth={stroke} />
        {suggested > 0 && (
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#2563EB"
            strokeWidth={stroke}
            strokeDasharray={`${suggestedLen} ${c - suggestedLen}`}
            strokeDashoffset={0}
            strokeLinecap="butt"
          />
        )}
        {unsuggested > 0 && (
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#DBEAFE"
            strokeWidth={stroke}
            strokeDasharray={`${unsuggestedLen} ${c - unsuggestedLen}`}
            strokeDashoffset={-suggestedLen}
            strokeLinecap="butt"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center leading-none">
        <span className="text-[17px] font-bold tabular-nums tracking-tight text-foreground">
          {suggestedPct}%
        </span>
        <span className="mt-1 max-w-full truncate text-[8px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Suggested
        </span>
      </div>
    </div>
  );
}

function RunPage() {
  const { mode, hold, ready, preview: previewParam, dialog, q, sort, page, pageSize } =
    Route.useSearch();
  const navigate = useNavigate();
  const isBulk = mode === "bulk";
  const skipToReview = Boolean(ready) && !hold && !isBulk;
  const [loading, setLoading] = useState(!isBulk && !skipToReview);
  const snap = useMappingStore();
  const metrics = useMemo(() => {
    let unmapped = 0;
    let mapped = 0;
    for (const t of snap.templates) {
      if (!t.agentLobId) continue;
      if (t.approved || t.regulatorStatus === "pending") {
        mapped += 1;
        continue;
      }
      unmapped += 1;
    }
    return {
      unmapped,
      mapped,
      total: unmapped + mapped,
    };
  }, [snap.templates]);
  const selectedList = useReviewSelection();
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);
  const preview = useMappingPreviewState();
  const preflightPreview = previewPreflightFailureMode(preview);
  const dltFailurePreview = previewDltFailureMode(preview);
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [successCount, setSuccessCount] = useState(0);
  const [nextStages, setNextStages] = useState<SubmissionNextStageBreakdown | null>(null);
  const [dltFailureOpen, setDltFailureOpen] = useState(false);
  const [dltFailureMode, setDltFailureMode] = useState<DltFailurePreviewMode>("bulk-all");
  const [dltFailed, setDltFailed] = useState<DltFailureResultItem[]>([]);
  const [dltSucceededCount, setDltSucceededCount] = useState(0);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [preflightFailed, setPreflightFailed] = useState<PreflightFailureResultItem[]>([]);
  const [preflightSucceededCount, setPreflightSucceededCount] = useState(0);
  const [mapOpen, setMapOpen] = useState(false);
  const [lobDraft, setLobDraft] = useState(LOB_NAMES[0] ?? "");
  const [showAiInsightStrip, setShowAiInsightStrip] = useState(false);
  const [aiSuggestionCount, setAiSuggestionCount] = useState(0);
  const [aiLobCount, setAiLobCount] = useState(0);
  const [baselineMetrics, setBaselineMetrics] = useState<{ unmapped: number; mapped: number } | null>(
    null,
  );
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [overviewDrill, setOverviewDrill] = useState<OverviewDrill>(null);
  const [matcherSelectedKey, setMatcherSelectedKey] = useState(
    LOB_CATALOG[0]?.id ?? "",
  );
  const captureBooted = useRef(false);

  const overview = useMemo(() => computeOverviewStats(snap.templates), [snap.templates]);

  const selectedTitles = useMemo(
    () => snap.templates.filter((t) => selectedSet.has(t.id)).map((t) => t.title),
    [snap.templates, selectedSet],
  );

  const selectedTemplates = useMemo(
    () => snap.templates.filter((t) => selectedSet.has(t.id)),
    [snap.templates, selectedSet],
  );
  const selectedCanApprove = useMemo(
    () =>
      selectedList.length > 0 &&
      selectedList.every((id) => {
        const t = snap.templates.find((row) => row.id === id);
        return Boolean(t?.assignedLobId);
      }),
    [selectedList, snap.templates],
  );

  const applyAiSummary = (templates: ReturnType<typeof getMappingSnapshot>["templates"]) => {
    const suggestions = templates.filter(
      (t) => t.agentLobId && !t.approved && t.regulatorStatus !== "pending",
    );
    setAiSuggestionCount(suggestions.length);
    setAiLobCount(new Set(suggestions.map((t) => t.agentLobId).filter(Boolean)).size);
    const mapped = templates.filter((t) => t.agentLobId && (t.approved || t.regulatorStatus === "pending")).length;
    const unmapped = templates.filter(
      (t) => t.agentLobId && !t.approved && t.regulatorStatus !== "pending",
    ).length;
    setBaselineMetrics({ mapped, unmapped });
    setShowAiInsightStrip(true);
  };

  const finishAgentRun = () => {
    if (hold) return;
    runAgentMapping();
    const templates = getMappingSnapshot().templates;
    applyAiSummary(templates);
    setOverviewDrill(null);
    setLoading(false);
  };

  const openOverviewDrill = (next: OverviewDrill) => {
    setOverviewDrill((prev) => {
      const resolved = prev === next ? null : next;
      if (resolved === "suggestions") {
        setMatcherSelectedKey(LOB_CATALOG[0]?.id ?? "");
        clearReviewSelection();
      } else if (resolved === "unsuggested") {
        setMatcherSelectedKey(NO_MAPPING_KEY);
        clearReviewSelection();
      }
      return resolved;
    });
  };

  const activateOverviewDrill = (next: "suggestions" | "unsuggested") => {
    setOverviewDrill(next);
    setMatcherSelectedKey(
      next === "unsuggested" ? NO_MAPPING_KEY : (LOB_CATALOG[0]?.id ?? ""),
    );
    clearReviewSelection();
  };

  const closeOverviewDrill = () => {
    setOverviewDrill(null);
  };

  useEffect(() => {
    if (previewParam) {
      setMappingPreviewState(previewParam as MappingPreviewState);
    }
  }, [previewParam]);

  useEffect(() => {
    if (captureBooted.current) return;
    if (isBulk) return;
    if (!skipToReview && !dialog) return;
    captureBooted.current = true;

    runAgentMapping();
    const templates = getMappingSnapshot().templates;
    applyAiSummary(templates);
    setLoading(false);

    const sampleItems = templates
      .filter((t) => t.agentLobId && !t.approved && t.regulatorStatus !== "pending")
      .slice(0, 4)
      .map((t) => ({ id: t.id, title: t.title }));

    if (dialog === "mapping-complete") {
      setShowAiInsightStrip(true);
    } else if (dialog === "send-for-approval") {
      setApproveConfirmOpen(true);
      setSuccessCount(Math.max(sampleItems.length, 1));
    } else if (dialog === "submitted") {
      setSuccessCount(Math.max(sampleItems.length, 3));
      setNextStages(
        computeSubmissionNextStages(
          templates
            .filter((t) => t.agentLobId && !t.approved && t.regulatorStatus !== "pending")
            .slice(0, 4),
        ),
      );
      setSuccessOpen(true);
    } else if (dialog === "change-mapping") {
      setMapOpen(true);
    } else if (dialog === "leave-confirm") {
      setLeaveConfirmOpen(true);
    } else if (dialog === "preflight") {
      const mode = previewPreflightFailureMode(getMappingPreviewState()) ?? "partial";
      const split = previewSplitPreflightFailures(mode, sampleItems);
      setPreflightFailed(split.failed);
      setPreflightSucceededCount(split.succeeded.length);
      setPreflightOpen(true);
    } else if (dialog === "dlt") {
      const mode = previewDltFailureMode(getMappingPreviewState()) ?? "bulk-all";
      const split = previewSplitDltFailures(mode, sampleItems);
      setDltFailureMode(mode);
      setDltFailed(split.failed);
      setDltSucceededCount(split.succeeded.length);
      setDltFailureOpen(true);
    }
  }, [dialog, isBulk, skipToReview]);

  useEffect(() => {
    if (isBulk) {
      document.title = "Bulk upload mapping · WiselyConsent";
      setLoading(false);
      return;
    }
    if (!loading) {
      document.title =
        overviewDrill === "suggestions"
          ? "Review mappings · WiselyConsent"
          : overviewDrill === "unsuggested"
            ? "Unsuggested templates · WiselyConsent"
            : "Mapping overview · WiselyConsent";
    } else {
      document.title = "Running mapping agent · WiselyConsent";
    }
  }, [loading, isBulk, overviewDrill]);

  if (isBulk) {
    return (
      <div className="flex min-h-screen bg-surface text-foreground">
        <AppSidebar />
        <main className="flex-1 min-w-0 relative bg-surface">
          <AppTopbar />
          <div className="relative px-10 pt-6 pb-16 max-w-[960px]">
            <BulkMappingFlow
              knownTemplates={knownTemplateIds()}
              knownLobs={KNOWN_LOB_IDS}
              lobNames={Object.fromEntries(LOB_CATALOG.map((l) => [l.id, l.name]))}
              onClose={() => navigate({ to: "/template-mapping" })}
              onApplied={(rows) => applyBulkMappings(rows)}
              holdValidating={Boolean(hold)}
            />
          </div>
        </main>
      </div>
    );
  }

  if (loading) {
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
          <div className="relative px-8 pt-6 pb-16 max-w-[1500px] mx-auto">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
              >
                <ArrowLeft className="size-3.5" /> Back to Template Mapping
              </button>
              <button
                type="button"
                onClick={finishAgentRun}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/80 px-3.5 py-2 text-xs font-semibold shadow-card hover:bg-muted transition"
              >
                Skip to results <ArrowRight className="size-3.5" />
              </button>
            </div>
            <MappingScene onDone={finishAgentRun} />
          </div>

          <AlertDialog open={leaveConfirmOpen} onOpenChange={setLeaveConfirmOpen}>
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
                    Drop this mapping run?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="mx-auto max-w-[320px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
                    Mapping is still in progress. If you leave now, this run will be dropped and
                    any suggestions from it will not be saved.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="mt-6 flex w-full flex-row items-center justify-center gap-2 space-x-0 sm:justify-center sm:space-x-0">
                  <AlertDialogCancel className="mt-0 h-[38px] rounded-md border-border bg-card px-[19px] text-[13px] font-medium text-foreground shadow-none hover:bg-muted">
                    Keep mapping
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="h-[38px] rounded-md bg-destructive px-[19px] text-[13px] font-medium text-destructive-foreground shadow-none hover:bg-destructive/90"
                    onClick={() => navigate({ to: "/template-mapping" })}
                  >
                    Drop and leave
                  </AlertDialogAction>
                </AlertDialogFooter>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </main>
      </div>
    );
  }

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
        <div className="relative px-8 pt-6 pb-16 max-w-[1500px] mx-auto">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              {overviewDrill ? (
                <button
                  type="button"
                  onClick={closeOverviewDrill}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground shadow-card transition hover:bg-muted hover:text-foreground whitespace-nowrap"
                >
                  <ArrowLeft className="size-3.5" aria-hidden />
                  Back to preview
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLeaveConfirmOpen(true)}
                    aria-label="Back to Template Mapping"
                    className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <h1 className="text-xl font-semibold tracking-tight">AI Template Mapping</h1>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {overviewDrill && (
                <div
                  id={AI_RUN_MATCHER_TOOLBAR_ID}
                  className="flex flex-nowrap items-center gap-2.5"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  downloadCsv("template-mapping-all-preview.csv", snap.templates);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition shadow-card shrink-0 whitespace-nowrap"
              >
                <Download className="size-3.5" />
                Download suggestions
              </button>
            </div>
          </div>

          <p
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#c7d9fc] bg-[linear-gradient(171deg,#fff_56.76%,#eff4ff_92.27%)] px-4 py-3 text-[12.5px] leading-relaxed text-[#3d4a63] shadow-card"
            role="note"
          >
            <Info className="mt-0.5 size-3.5 shrink-0 text-ai" aria-hidden />
            <span>
              Drag and drop or multi-select templates to change a suggested mapping. Only
              templates you send for approval are saved.
            </span>
          </p>

          {!(showAiInsightStrip && overviewDrill) && (
          <section
            className={classNames(
              "mt-5 rounded-2xl shadow-card",
              showAiInsightStrip
                ? "border border-[#c7d9fc] bg-[linear-gradient(171deg,#fff_56.76%,#eff4ff_92.27%)] px-5 py-4"
                : "border border-border bg-card px-5 py-4",
            )}
            aria-label="Review progress"
          >
            {showAiInsightStrip ? (
              <div className="flex items-start gap-3">
                <div className="grid size-[34px] shrink-0 place-items-center rounded-[17px] bg-[linear-gradient(135deg,#2f6bf0_0%,#1d4ed8_100%)] shadow-[0_6px_9px_rgba(37,99,235,0.45)]">
                  <WiselyMark className="size-4" spin={false} fill="white" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] leading-[21px] text-[#3d4a63]">
                    Scanned{" "}
                    <span className="font-semibold text-[#1e3a5f] tabular-nums">
                      {fmt(overview.scanned)}
                    </span>{" "}
                    templates across{" "}
                    <span className="font-semibold text-[#1e3a5f] tabular-nums">
                      {fmt(aiLobCount)}
                    </span>{" "}
                    LOBs. Suggested{" "}
                    <span className="font-semibold text-[#1e3a5f] tabular-nums">
                      {fmt(overview.suggested)}
                    </span>
                    .{" "}
                    <span className="font-semibold text-[#1e3a5f] tabular-nums">
                      {fmt(overview.unsuggested)}
                    </span>{" "}
                    still need a manual LOB assignment.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-[14px] font-semibold tracking-tight text-foreground">
                    <span className="tabular-nums">{fmt(metrics.total)}</span> templates
                  </p>
                </div>
                <div
                  className="mt-3 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={`${fmt(metrics.unmapped)} unmapped, ${fmt(metrics.mapped)} sent for approval`}
                >
                  {metrics.unmapped > 0 && (
                    <div
                      className="h-full min-w-0 rounded-full bg-ai transition-[flex-grow] duration-300"
                      style={{ flex: metrics.unmapped }}
                    />
                  )}
                  {metrics.mapped > 0 && (
                    <div
                      className="h-full min-w-0 rounded-full bg-success transition-[flex-grow] duration-300"
                      style={{ flex: metrics.mapped }}
                    />
                  )}
                  {metrics.total === 0 && (
                    <div className="h-full w-full rounded-full bg-muted" />
                  )}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="flex gap-2.5 min-w-0">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ai" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-foreground">
                        <span className="tabular-nums">{fmt(metrics.unmapped)}</span> Unmapped
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                        Still needs mapping review
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2.5 min-w-0 sm:justify-end sm:text-right">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-success" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-foreground">
                        <span className="tabular-nums">{fmt(metrics.mapped)}</span> Sent for
                        approval
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
                        Mapped &amp; submitted for review
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
          )}

          {overviewDrill ? null : (
          <section className="mt-5 flex flex-col gap-3.5" aria-label="Mapping overview">
            <div className="flex flex-col items-stretch gap-8 rounded-2xl border border-[#e6eaf2] bg-white px-7 py-3 shadow-[0_1px_2px_rgba(11,26,51,0.05)] md:flex-row md:items-center">
              <div className="relative mx-auto size-[126px] shrink-0 md:mx-0">
                <ScanDonut
                  suggested={overview.suggested}
                  unsuggested={overview.unsuggested}
                  size={126}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 sm:w-[140px]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8590a8]">
                    Total scanned
                  </p>
                  <p className="mt-1 text-[24px] font-bold tracking-tight tabular-nums text-[#0b1a33] leading-9">
                    {fmt(overview.scanned)}
                  </p>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-[#8590a8]">
                    Templates
                  </p>
                </div>

                <div className="hidden h-12 w-px shrink-0 bg-[#e6eaf2] sm:block" aria-hidden />

                <div className="flex min-w-0 flex-1 gap-3 sm:max-w-[220px] sm:pl-4">
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8590a8]">
                      <span className="size-2 rounded-full bg-[#2563EB]" aria-hidden />
                      Suggested
                    </p>
                    <p className="mt-1 text-[24px] font-bold tracking-tight tabular-nums text-[#0b1a33] leading-9">
                      {fmt(overview.suggested)}{" "}
                      <span className="text-[12px] font-semibold text-[#5c6781]">
                        {overview.scanned > 0
                          ? Math.round((overview.suggested / overview.scanned) * 100)
                          : 0}
                        %
                      </span>
                    </p>
                    <div
                      className="mt-2 space-y-1.5"
                      role="img"
                      aria-label={`${fmt(overview.highConfidence)} high confidence, ${fmt(overview.lowConfidence)} need review`}
                    >
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#e7edf7]">
                        {overview.highConfidence > 0 && (
                          <div
                            className="h-full bg-[#60A5FA]"
                            style={{
                              flex: overview.highConfidence,
                              minWidth: overview.suggested > 0 ? 4 : undefined,
                            }}
                          />
                        )}
                        {overview.highConfidence > 0 && overview.lowConfidence > 0 && (
                          <div className="w-px shrink-0 self-stretch bg-white" aria-hidden />
                        )}
                        {overview.lowConfidence > 0 && (
                          <div
                            className="h-full bg-[#BFDBFE]"
                            style={{
                              flex: overview.lowConfidence,
                              minWidth: overview.suggested > 0 ? 4 : undefined,
                            }}
                          />
                        )}
                        {overview.suggested === 0 && (
                          <div className="h-full w-full rounded-full bg-[#e7edf7]" />
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px] text-[#5c6781]">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className="size-1.5 shrink-0 rounded-full bg-[#60A5FA]" aria-hidden />
                          <span className="tabular-nums font-semibold text-[#0b1a33]">
                            {fmt(overview.highConfidence)}
                          </span>{" "}
                          high conf.
                        </span>
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className="size-1.5 shrink-0 rounded-full bg-[#BFDBFE]" aria-hidden />
                          <span className="tabular-nums font-semibold text-[#0b1a33]">
                            {fmt(overview.lowConfidence)}
                          </span>{" "}
                          need review
                        </span>
                      </div>
                    </div>
                  </div>
                  <Wand2 className="size-5 shrink-0 text-ai" aria-hidden />
                </div>

                <div className="hidden h-12 w-px shrink-0 bg-[#e6eaf2] sm:block" aria-hidden />

                <div className="flex min-w-0 gap-3 sm:w-[160px] sm:pl-4">
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8590a8]">
                      <span className="size-2 rounded-full bg-[#DBEAFE]" aria-hidden />
                      Unsuggested
                    </p>
                    <p className="mt-1 text-[24px] font-bold tracking-tight tabular-nums text-[#0b1a33] leading-9">
                      {fmt(overview.unsuggested)}{" "}
                      <span className="text-[12px] font-semibold text-[#5c6781]">
                        {overview.scanned > 0
                          ? Math.round((overview.unsuggested / overview.scanned) * 100)
                          : 0}
                        %
                      </span>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#5c6781]">
                      Manual mapping
                      <Info className="size-2.5" aria-hidden />
                    </p>
                  </div>
                  <Ban className="size-5 shrink-0 text-ai" aria-hidden />
                </div>
              </div>
            </div>

            <div
              className="relative overflow-hidden rounded-2xl border border-[#bfdbfe] shadow-[0_1px_2px_rgba(11,26,51,0.05)]"
              style={{
                backgroundImage:
                  "linear-gradient(134deg, rgb(255,255,255) 55%, rgb(239,246,255) 100%)",
              }}
            >
              <div className="flex flex-col divide-y divide-[#dbe7fb]">
                <div className="flex flex-col gap-4 px-[23px] py-[19px] sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-ai-soft">
                      <Wand2 className="size-[19px] text-ai" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold tracking-tight text-[#0b1a33]">
                        <span className="tabular-nums">{fmt(overview.suggested)}</span> Suggested
                      </p>
                      <p className="mt-1 max-w-xl text-[12px] leading-[18px] text-[#5c6781]">
                        AI mapped these templates to LOBs. Review suggestions, then send approved
                        mappings for regulator review.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => activateOverviewDrill("suggestions")}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[11px] bg-gradient-to-b from-[#2f6bf0] to-[#1d4ed8] px-[18px] text-[13px] text-white shadow-[0_1px_2px_rgba(29,78,216,0.4)] transition hover:opacity-95"
                  >
                    Review suggestions
                    <ArrowRight className="size-3.5" aria-hidden />
                  </button>
                </div>

                <div className="flex flex-col gap-4 px-[23px] py-[19px] sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-ai-soft">
                      <Ban className="size-[19px] text-ai" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold tracking-tight text-[#0b1a33]">
                        <span className="tabular-nums">{fmt(overview.unsuggested)}</span> Unsuggested
                      </p>
                      <p className="mt-1 max-w-xl text-[12px] leading-[18px] text-[#5c6781]">
                        No LOB suggestion for these templates. Assign a line of business manually
                        before sending for approval.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => activateOverviewDrill("unsuggested")}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[11px] border border-[#e6eaf2] bg-white px-5 text-[13px] text-[#3d4a63] shadow-[0_1px_2px_rgba(11,26,51,0.05)] transition hover:bg-[#f8fbff]"
                  >
                    View unsuggested list
                    <ArrowRight className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          </section>
          )}

          {overviewDrill && (
            <div className="mt-4 scroll-mt-6" role="tabpanel">
              <MappingMatcherView
                density="lean"
                initialQuery={q}
                initialSort={sort}
                initialPage={page}
                initialPageSize={pageSize}
                selectedKey={matcherSelectedKey}
                onSelectedKeyChange={setMatcherSelectedKey}
                toolbarPortalId={AI_RUN_MATCHER_TOOLBAR_ID}
              />
            </div>
          )}

          <SendForApprovalDialog
            open={approveConfirmOpen}
            onOpenChange={setApproveConfirmOpen}
            count={selectedList.length}
            onConfirm={() => {
              const items = selectedList.map((id) => {
                const t = snap.templates.find((row) => row.id === id);
                return { id, title: t?.title ?? id };
              });
              const batch = [...selectedTemplates];
              setApproveConfirmOpen(false);

              if (preflightPreview) {
                const split = previewSplitPreflightFailures(preflightPreview, items);
                if (split.succeeded.length > 0) {
                  approveTemplates(split.succeeded.map((r) => r.id));
                }
                clearReviewSelection();
                setPreflightSucceededCount(split.succeeded.length);
                setPreflightFailed(split.failed);
                setPreflightOpen(true);
                return;
              }

              approveTemplates(selectedList);
              clearReviewSelection();

              if (dltFailurePreview) {
                const split = previewSplitDltFailures(dltFailurePreview, items);
                const uiMode: DltFailurePreviewMode =
                  split.succeeded.length > 0
                    ? "bulk-partial"
                    : split.failed.length === 1
                      ? "single"
                      : "bulk-all";
                setDltFailureMode(uiMode);
                setDltFailed(split.failed);
                setDltSucceededCount(split.succeeded.length);
                setDltFailureOpen(true);
                return;
              }

              setSuccessCount(batch.length);
              setNextStages(computeSubmissionNextStages(batch));
              setSuccessOpen(true);
            }}
          />

          <SubmittedForApprovalDialog
            open={successOpen}
            onOpenChange={setSuccessOpen}
            count={successCount}
            nextStages={nextStages}
            onViewPending={() => {
              void navigate({ to: "/template-mapping", search: { tab: "pending" } });
            }}
            onBackToDashboard={() => {
              // Stay on AI mapping review
            }}
          />

          <SubmissionPreflightFailureDialog
            open={preflightOpen}
            onOpenChange={setPreflightOpen}
            succeededCount={preflightSucceededCount}
            failed={preflightFailed}
          />

          <DltTechnicalFailureDialog
            open={dltFailureOpen}
            onOpenChange={setDltFailureOpen}
            mode={dltFailureMode}
            failed={dltFailed}
            succeededCount={dltSucceededCount}
          />

          <LobAssignDialog
            open={mapOpen}
            template={null}
            bulkCount={selectedList.length}
            bulkTemplateNames={selectedTitles}
            selectedLobName={lobDraft}
            mode={overviewDrill === "unsuggested" ? "map" : "edit"}
            confirmLabel={overviewDrill === "unsuggested" ? "Map LOB" : "Send for Approval"}
            onOpenChange={setMapOpen}
            onSelectLob={setLobDraft}
            onConfirm={() => {
              const lobId = lobIdFromName(lobDraft);
              if (!lobId || selectedList.length === 0) return;
              remapTemplates(selectedList, lobId, "manual");
              if (overviewDrill !== "unsuggested") {
                approveTemplates(selectedList);
              }
              clearReviewSelection();
              setMapOpen(false);
            }}
          />

          <AlertDialog open={leaveConfirmOpen} onOpenChange={setLeaveConfirmOpen}>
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
                    Leave without sending for approval?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="mx-auto max-w-[320px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
                    Mapped templates that aren’t sent for approval won’t be saved. Send them for
                    approval first, or discard them to leave.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="mt-6 flex w-full flex-row items-center justify-center gap-2 space-x-0 sm:justify-center sm:space-x-0">
                  <AlertDialogCancel className="mt-0 h-[38px] rounded-md border-border bg-card px-[19px] text-[13px] font-medium text-foreground shadow-none hover:bg-muted">
                    Go back
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="h-[38px] rounded-md bg-destructive px-[19px] text-[13px] font-medium text-destructive-foreground shadow-none hover:bg-destructive/90"
                    onClick={() => navigate({ to: "/template-mapping" })}
                  >
                    Discard and exit
                  </AlertDialogAction>
                </AlertDialogFooter>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {overviewDrill && selectedList.length > 0 && (
          <div className="fixed bottom-6 z-50 left-0 right-0 pointer-events-none lg:left-64">
            <div className="mx-auto max-w-[1500px] px-8 pointer-events-auto">
              <div className="flex items-center justify-between gap-4 rounded-xl bg-brand px-5 py-3.5 shadow-[0_8px_32px_0_color-mix(in_oklab,var(--brand)_25%,transparent),0_0_0_1px_color-mix(in_oklab,var(--brand)_8%,transparent)]">
                <p className="text-sm text-brand-foreground tabular-nums">
                  Selected {fmt(selectedList.length)}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => clearReviewSelection()}
                    className="inline-flex items-center justify-center rounded-md border border-brand-foreground/20 bg-brand-foreground/10 px-3.5 py-1.5 text-xs font-medium text-brand-foreground hover:bg-brand-foreground/15 transition"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const first = snap.templates.find((t) => selectedSet.has(t.id));
                      const current = lobName(first?.assignedLobId);
                      setLobDraft(current === "Unmapped" ? (LOB_NAMES[0] ?? "") : current);
                      setMapOpen(true);
                    }}
                    className={classNames(
                      "inline-flex items-center justify-center rounded-md px-3.5 py-1.5 text-xs font-medium transition",
                      overviewDrill === "unsuggested"
                        ? "bg-ai text-ai-foreground hover:opacity-95"
                        : "border border-brand-foreground/20 bg-brand-foreground/10 text-brand-foreground hover:bg-brand-foreground/15",
                    )}
                  >
                    {overviewDrill === "unsuggested" ? (
                      <>Map LOB · {fmt(selectedList.length)}</>
                    ) : (
                      "Change mapping"
                    )}
                  </button>
                  {overviewDrill === "suggestions" && selectedCanApprove && (
                    <button
                      type="button"
                      onClick={() => setApproveConfirmOpen(true)}
                      className="inline-flex items-center justify-center rounded-md bg-ai px-4 py-1.5 text-xs font-medium text-ai-foreground hover:opacity-95 transition"
                    >
                      Send {fmt(selectedList.length)} for approval
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const SCENE_DURATION_MS = 4_000;

function MappingScene({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState<"ingest" | "match" | "assign">("ingest");
  const [progress, setProgress] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const lobs = LOB_CATALOG.slice(0, 3);

  useEffect(() => {
    const t1 = setTimeout(() => setStage("match"), 1_000);
    const t2 = setTimeout(() => setStage("assign"), 2_200);
    const tDone = setTimeout(() => onDoneRef.current(), SCENE_DURATION_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(tDone);
    };
  }, []);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / SCENE_DURATION_MS);
      setProgress(next);
      if (next < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stageLabel =
    stage === "ingest"
      ? "Reading DLT templates"
      : stage === "match"
        ? "Matching against LOBs"
        : "Assigning mappings";

  return (
    <div
      className="mt-6 rounded-3xl border border-ai/20 bg-card overflow-hidden shadow-card relative"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Mapping DLT templates to lines of business"
    >
      <style>{`
        @keyframes map-spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        @keyframes map-spin-rev { from { transform: rotate(0deg) } to { transform: rotate(-360deg) } }
        @keyframes map-pulse { 0%,100% { opacity:.5; transform: scale(1) } 50% { opacity:1; transform: scale(1.08) } }
        @keyframes map-scan { 0% { transform: translateY(-120%) } 100% { transform: translateY(120%) } }
        @keyframes map-glow { 0%,100% { opacity:.3 } 50% { opacity:.65 } }
        @keyframes map-sweep { 0% { transform: translateX(-120%) } 100% { transform: translateX(220%) } }
        @keyframes map-rise { 0% { opacity:0; transform: translateY(6px) } 100% { opacity:1; transform: translateY(0) } }
        @keyframes map-orbit { to { stroke-dashoffset: -140 } }
        @keyframes map-bar { 0%,100% { transform: scaleX(.45) } 50% { transform: scaleX(1) } }
        @keyframes map-lob-pulse { 0%,100% { opacity:.55 } 50% { opacity:1 } }
      `}</style>

      <div className="px-6 md:px-10 pt-7 pb-5 relative z-10 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] uppercase text-ai">
            <span className="relative flex size-2">
              <span className="absolute inset-0 rounded-full bg-ai animate-ping opacity-60" />
              <span className="relative size-2 rounded-full bg-ai" />
            </span>
            Mapping in progress
          </div>
          <p className="mt-2 text-sm text-muted-foreground max-w-md">
            Taking templates from DLT and mapping them to lines of business.
          </p>
        </div>
        <div className="text-[11px] font-medium text-muted-foreground shrink-0 pt-0.5">
          {stageLabel}
        </div>
      </div>

      <div className="relative h-[420px] mx-4 md:mx-6 rounded-2xl bg-[linear-gradient(180deg,color-mix(in_oklab,var(--ai)_4%,white)_0%,color-mix(in_oklab,var(--ai)_8%,white)_100%)] border border-border overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(var(--ai) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[400px] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(closest-side, color-mix(in oklab, var(--ai) 14%, transparent), transparent)",
            animation: "map-glow 3s ease-in-out infinite",
          }}
        />

        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 1000 420"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[130, 185, 235, 290].map((y, i) => {
            const d = `M 210 ${y} C 320 ${y}, 390 210, 500 210`;
            return (
              <g key={`in-${i}`}>
                <path
                  d={d}
                  stroke="var(--ai)"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  fill="none"
                  strokeDasharray="5 7"
                  style={{ animation: "map-orbit 2.2s linear infinite" }}
                />
                <circle r="3.5" fill="var(--ai)">
                  <animateMotion dur={`${1.2 + i * 0.12}s`} repeatCount="indefinite" path={d} />
                </circle>
                <circle r="2" fill="var(--ai)" opacity=".55">
                  <animateMotion
                    dur={`${1.2 + i * 0.12}s`}
                    begin={`${0.35 + i * 0.08}s`}
                    repeatCount="indefinite"
                    path={d}
                  />
                </circle>
              </g>
            );
          })}

          {lobs.map((lob, i) => {
            const y = [95, 210, 325][i] ?? 210;
            const d = `M 500 210 C 620 210, 680 ${y}, 790 ${y}`;
            return (
              <g key={`out-${lob.id}`}>
                <path
                  d={d}
                  stroke={lob.brandColor}
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  fill="none"
                  strokeDasharray="5 7"
                  style={{ animation: "map-orbit 2.6s linear infinite" }}
                />
                <circle r="4" fill={lob.brandColor}>
                  <animateMotion dur={`${1.55 + i * 0.15}s`} repeatCount="indefinite" path={d} />
                </circle>
                <circle r="2.5" fill={lob.brandColor} opacity=".55">
                  <animateMotion
                    dur={`${1.55 + i * 0.15}s`}
                    begin={`${0.45 + i * 0.1}s`}
                    repeatCount="indefinite"
                    path={d}
                  />
                </circle>
              </g>
            );
          })}
        </svg>

        {/* DLT source */}
        <div className="absolute left-5 top-1/2 -translate-y-1/2 w-52 z-10">
          <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-sm shadow-card p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="size-10 rounded-xl bg-ai-soft text-ai grid place-items-center">
                <Database className="size-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">
                  Source
                </div>
                <div className="text-sm font-bold text-foreground">DLT templates</div>
              </div>
            </div>
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-2.5 rounded-full bg-muted overflow-hidden"
                  style={{ animation: "map-rise .35s ease-out", animationDelay: `${i * 80}ms` }}
                >
                  <div
                    className="h-full rounded-full bg-ai/70 origin-left"
                    style={{
                      width: "100%",
                      animation: `map-bar ${1.6 + i * 0.25}s ease-in-out infinite`,
                      animationDelay: `${i * 120}ms`,
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 h-1 rounded-full bg-muted overflow-hidden relative">
              <div
                className="absolute inset-y-0 w-1/3 bg-ai/70 rounded-full"
                style={{ animation: "map-sweep 1.4s linear infinite" }}
              />
            </div>
            <p className="mt-2.5 text-[11px] text-muted-foreground">Streaming template inventory</p>
          </div>
        </div>

        {/* Engine */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="relative grid place-items-center">
            <div
              className="absolute size-[280px] rounded-full border border-ai/15"
              style={{ animation: "map-spin 22s linear infinite" }}
            >
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 size-2 rounded-full bg-ai/50" />
            </div>
            <div
              className="absolute size-[200px] rounded-full border border-dashed border-ai/25"
              style={{ animation: "map-spin-rev 16s linear infinite" }}
            />
            <div
              className="absolute size-[140px] rounded-full"
              style={{
                background:
                  "radial-gradient(closest-side, color-mix(in oklab, var(--ai) 22%, transparent), transparent)",
                animation: "map-pulse 2.4s ease-in-out infinite",
              }}
            />
            <div className="relative size-28 rounded-full bg-card border border-ai/30 grid place-items-center overflow-hidden shadow-[0_0_50px_-10px_color-mix(in_oklab,var(--ai)_50%,transparent)]">
              <div className="absolute inset-0 bg-gradient-to-br from-ai/10 to-transparent" />
              <div
                className="absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-ai/30 to-transparent"
                style={{ animation: "map-scan 2s ease-in-out infinite" }}
              />
              <WiselyMark className="relative size-12" />
            </div>
            <div className="mt-3 text-center">
              <div className="text-[10px] font-bold tracking-[0.18em] uppercase text-ai">
                Mapping engine
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">{stageLabel}</div>
            </div>
          </div>
        </div>

        {/* LOB destinations */}
        <div className="absolute right-5 top-1/2 -translate-y-1/2 w-56 space-y-2.5 z-10">
          <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-muted-foreground px-0.5">
            Lines of business
          </div>
          {lobs.map((lob, i) => (
            <div
              key={lob.id}
              className="rounded-xl border border-border bg-card/95 backdrop-blur-sm p-3 shadow-sm"
              style={{
                animation: `map-lob-pulse ${2.2 + i * 0.35}s ease-in-out infinite`,
                animationDelay: `${i * 180}ms`,
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="size-9 rounded-lg grid place-items-center"
                  style={{
                    background: `color-mix(in oklab, ${lob.brandColor} 14%, transparent)`,
                    color: lob.brandColor,
                  }}
                >
                  <Layers className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-bold text-foreground">LOB</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Receiving matches</div>
                </div>
              </div>
              <div className="mt-2.5 h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full origin-left"
                  style={{
                    width: "100%",
                    background: lob.brandColor,
                    animation: `map-bar ${1.8 + i * 0.3}s ease-in-out infinite`,
                    animationDelay: `${i * 200}ms`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 md:px-10 py-5 mt-4 border-t border-border bg-surface/50">
        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden relative">
          <div
            className="absolute inset-y-0 left-0 bg-ai rounded-full transition-none"
            style={{ width: `${Math.max(progress * 100, 1.5)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function WiselyMark({
  className,
  spin = true,
  fill = "var(--ai)",
}: {
  className?: string;
  spin?: boolean;
  fill?: string;
}) {
  return (
    <svg viewBox="0 0 28 32" fill="none" className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden>
      {spin ? (
        <style>{`
          @keyframes ws-rotor { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
          .ws-rotor { transform-origin: 14px 16px; animation: ws-rotor 7s linear infinite; }
        `}</style>
      ) : null}
      <g className={spin ? "ws-rotor" : undefined} fill={fill}>
        <path opacity="0.95" d="M14 0L22 6L14 12V0Z" />
        <path opacity="0.85" d="M28 8V18L20 15L28 8Z" />
        <path opacity="0.75" d="M28 24L20 29V20L28 24Z" />
        <path opacity="0.95" d="M14 32L6 26L14 20V32Z" />
        <path opacity="0.85" d="M0 24V14L8 17L0 24Z" />
        <path opacity="0.75" d="M0 8L8 3V12L0 8Z" />
      </g>
    </svg>
  );
}


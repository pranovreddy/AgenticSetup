import { createFileRoute, Link } from "@tanstack/react-router";
import { AppSidebar, AppTopbar } from "@/components/app-sidebar";
import { MappingEmptyState } from "@/components/mapping-empty-state";
import { DialogStaticFrame } from "@/components/dialog-static-frame";
import {
  ConfirmWarningPanel,
  DltTechnicalFailurePanel,
  MappingCompletePanel,
  SendForApprovalPanel,
  SubmissionPreflightFailurePanel,
  SubmittedForApprovalPanel,
} from "@/components/catalog-dialog-panels";
import { ConcurrencyConflictPanel } from "@/components/concurrency-conflict-dialog";
import { PartialSubmitSummaryPanel } from "@/components/partial-submit-summary-panel";
import {
  CATALOG_COUNTS,
  CATALOG_DLT_FAILED,
  CATALOG_DLT_SINGLE,
  CATALOG_ERROR_TYPES,
  CATALOG_PREFLIGHT_FAILED,
  CATALOG_PREFLIGHT_SINGLE,
  CATALOG_VALID_TEMPLATE_IDS,
} from "@/lib/state-catalog-demos";
import { CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

export const Route = createFileRoute("/template-mapping/state-catalog")({
  head: () => ({
    meta: [
      { title: "State catalog · WiselyConsent" },
      {
        name: "description",
        content:
          "Scrollable catalog of empty states, errors, and dialogs for LOB–Promo Template Mapping.",
      },
    ],
  }),
  component: StateCatalogPage,
});

type CatalogGroup = "homepage" | "ai" | "bulk" | "history" | "shared";
type CatalogKind = "Empty" | "Error" | "Dialog" | "Inline message";
type FilterId = "all" | CatalogGroup;

type CatalogEntry = {
  id: string;
  group: CatalogGroup;
  kind: CatalogKind;
  title: string;
  hint: string;
  body: ReactNode;
};

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "homepage", label: "Homepage" },
  { id: "ai", label: "AI mapping" },
  { id: "bulk", label: "Bulk upload" },
  { id: "history", label: "History" },
  { id: "shared", label: "Shared dialogs" },
];

const GROUP_LABEL: Record<CatalogGroup, string> = {
  homepage: "Homepage",
  ai: "AI mapping",
  bulk: "Bulk upload",
  history: "History",
  shared: "Shared dialogs",
};

function KindBadge({ kind }: { kind: CatalogKind }) {
  const tone =
    kind === "Error"
      ? "bg-destructive/10 text-destructive"
      : kind === "Dialog"
        ? "bg-ai/10 text-ai"
        : kind === "Inline message"
          ? "bg-warning-soft text-[oklch(0.45_0.14_75)]"
          : "bg-muted text-muted-foreground";
  return (
    <span
      className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${tone}`}
    >
      {kind}
    </span>
  );
}

function CatalogCard({ entry }: { entry: CatalogEntry }) {
  return (
    <article
      id={entry.id}
      className="scroll-mt-28 rounded-[12px] border border-border bg-card p-5 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
              {entry.title}
            </h3>
            <KindBadge kind={entry.kind} />
          </div>
          <p className="text-[12px] leading-relaxed text-muted-foreground">{entry.hint}</p>
        </div>
      </div>
      <div className="mt-4 flex justify-center bg-surface/40 p-4 sm:p-6">{entry.body}</div>
    </article>
  );
}

function BulkUploadErrorBanner({ message }: { message: string }) {
  return (
    <div className="w-full max-w-xl rounded-lg border border-destructive/20 bg-destructive/[0.06] px-3.5 py-3 text-[13px] text-destructive">
      {message}
    </div>
  );
}

function BulkValidationSnapshot({
  mode,
}: {
  mode: "all-valid" | "all-errors" | "mixed";
}) {
  const valid =
    mode === "all-errors" ? [] : mode === "mixed" ? CATALOG_VALID_TEMPLATE_IDS.slice(0, 3) : CATALOG_VALID_TEMPLATE_IDS;
  const errors = mode === "all-valid" ? [] : CATALOG_ERROR_TYPES;
  const validCount = mode === "all-valid" ? 42 : mode === "mixed" ? 18 : 0;
  const errorCount = mode === "all-valid" ? 0 : mode === "mixed" ? 6 : 12;

  return (
    <div className="w-full max-w-[720px] space-y-4">
      <div className="rounded-[10px] border border-[#dfe5ed] bg-white p-4">
        <div className="flex h-2 overflow-hidden rounded-full bg-muted">
          {validCount > 0 && (
            <div className="h-full bg-[#108846]" style={{ flex: validCount }} />
          )}
          {errorCount > 0 && (
            <div className="h-full bg-[#df2225]" style={{ flex: errorCount }} />
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-[11.5px] text-[#596475]">
          <span>
            <span className="font-bold tabular-nums text-[#061027]">{validCount}</span> Valid &
            ready
          </span>
          <span>
            <span className="font-bold tabular-nums text-[#061027]">{errorCount}</span> Errors to
            resolve
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-[10px] border border-[#dfe5ed] bg-white p-4">
          <div className="text-sm font-semibold text-[#061027]">Errors by type</div>
          {errors.length === 0 ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-[#108846]">
              <CheckCircle2 className="size-4" /> No errors — all rows are ready.
            </div>
          ) : (
            <ul className="mt-3">
              {errors.map((e) => (
                <li
                  key={e.type}
                  className="flex h-10 items-center gap-3 border-b border-[#eef1f6] last:border-b-0"
                >
                  <div className="grid size-7 shrink-0 place-items-center rounded-md bg-destructive/10 text-destructive">
                    <XCircle className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[#0b1a33]">
                    {e.label}
                  </div>
                  <div className="font-mono text-[13px] font-medium tabular-nums">{e.count}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-[10px] border border-[#dfe5ed] bg-white p-4">
          <div className="text-sm font-semibold text-[#061027]">Valid rows</div>
          {valid.length === 0 ? (
            <div className="mt-4 text-sm text-muted-foreground">
              Fix errors and re-upload to continue.
            </div>
          ) : (
            <ul className="mt-3">
              {valid.map((id) => (
                <li
                  key={id}
                  className="flex h-10 items-center gap-3 border-b border-[#eef1f6] last:border-b-0"
                >
                  <div className="grid size-7 shrink-0 place-items-center rounded-md bg-[rgba(16,136,70,0.1)] text-[#108846]">
                    <CheckCircle2 className="size-3.5" />
                  </div>
                  <div className="font-mono text-[12.5px] font-medium text-[#0b1a33]">{id}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function buildEntries(): CatalogEntry[] {
  const sharedDialogs: CatalogEntry[] = [
    {
      id: "shared-send-confirm",
      group: "shared",
      kind: "Dialog",
      title: "Send for approval · confirm",
      hint: `${CATALOG_COUNTS.sendConfirm} mapping requests`,
      body: (
        <DialogStaticFrame>
          <SendForApprovalPanel count={CATALOG_COUNTS.sendConfirm} />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-submitted-1",
      group: "shared",
      kind: "Dialog",
      title: "Submitted for approval · 1",
      hint: "Single template success",
      body: (
        <DialogStaticFrame>
          <SubmittedForApprovalPanel count={CATALOG_COUNTS.submittedSingle} />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-submitted-n",
      group: "shared",
      kind: "Dialog",
      title: "Submitted for approval · N",
      hint: `${CATALOG_COUNTS.submittedBulk} templates sent`,
      body: (
        <DialogStaticFrame>
          <SubmittedForApprovalPanel count={CATALOG_COUNTS.submittedBulk} />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-concurrency-partial",
      group: "shared",
      kind: "Dialog",
      title: "Concurrency · some already sent",
      hint: `${CATALOG_COUNTS.concurrencyAlreadySent} of ${CATALOG_COUNTS.concurrencyTotal} already sent by someone else`,
      body: (
        <DialogStaticFrame>
          <ConcurrencyConflictPanel
            totalAttempted={CATALOG_COUNTS.concurrencyTotal}
            alreadySentCount={CATALOG_COUNTS.concurrencyAlreadySent}
            remainingCount={CATALOG_COUNTS.concurrencyRemaining}
            staticActions
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-concurrency-all",
      group: "shared",
      kind: "Dialog",
      title: "Concurrency · all already sent",
      hint: "Nothing left to submit",
      body: (
        <DialogStaticFrame>
          <ConcurrencyConflictPanel
            totalAttempted={CATALOG_COUNTS.concurrencyTotal}
            alreadySentCount={CATALOG_COUNTS.concurrencyTotal}
            remainingCount={0}
            staticActions
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-partial-summary",
      group: "shared",
      kind: "Dialog",
      title: "Partial submission summary",
      hint: "Submitted + already pending + failed",
      body: (
        <DialogStaticFrame>
          <PartialSubmitSummaryPanel
            submittedCount={CATALOG_COUNTS.partialSubmitted}
            alreadyPendingCount={CATALOG_COUNTS.partialAlreadyPending}
            failedCount={CATALOG_COUNTS.partialFailed}
            staticActions
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-dlt-all",
      group: "shared",
      kind: "Dialog",
      title: "DLT failure · bulk all",
      hint: "Every mapping fails DLT write",
      body: (
        <DialogStaticFrame>
          <DltTechnicalFailurePanel
            mode="bulk-all"
            failed={CATALOG_DLT_FAILED}
            succeededCount={0}
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-dlt-partial",
      group: "shared",
      kind: "Dialog",
      title: "DLT failure · bulk partial",
      hint: "Some succeed, some fail DLT write",
      body: (
        <DialogStaticFrame>
          <DltTechnicalFailurePanel
            mode="bulk-partial"
            failed={CATALOG_DLT_FAILED}
            succeededCount={CATALOG_COUNTS.dltSucceeded}
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-dlt-single",
      group: "shared",
      kind: "Dialog",
      title: "DLT failure · single",
      hint: "One template fails DLT write",
      body: (
        <DialogStaticFrame>
          <DltTechnicalFailurePanel
            mode="single"
            failed={CATALOG_DLT_SINGLE}
            succeededCount={0}
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-preflight-all",
      group: "shared",
      kind: "Dialog",
      title: "Preflight · all failed",
      hint: "None submitted",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[520px]">
          <SubmissionPreflightFailurePanel
            succeededCount={0}
            failed={CATALOG_PREFLIGHT_FAILED}
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-preflight-partial",
      group: "shared",
      kind: "Dialog",
      title: "Preflight · partial",
      hint: "Some submitted, some blocked",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[520px]">
          <SubmissionPreflightFailurePanel
            succeededCount={CATALOG_COUNTS.preflightSucceeded}
            failed={CATALOG_PREFLIGHT_FAILED}
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "shared-preflight-single",
      group: "shared",
      kind: "Dialog",
      title: "Preflight · single failed",
      hint: "One draft fails eligibility",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[520px]">
          <SubmissionPreflightFailurePanel
            succeededCount={0}
            failed={CATALOG_PREFLIGHT_SINGLE}
          />
        </DialogStaticFrame>
      ),
    },
  ];

  const homepage: CatalogEntry[] = [
    {
      id: "home-empty-unmapped",
      group: "homepage",
      kind: "Empty",
      title: "Empty · Unmapped",
      hint: "Unmapped tab has nothing to show",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No unmapped templates"
            description="Every promotional template already has a line of business, or run AI mapping for new ones."
          />
        </div>
      ),
    },
    {
      id: "home-empty-mapped",
      group: "homepage",
      kind: "Empty",
      title: "Empty · Mapped",
      hint: "Mapped tab is empty",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No mapped templates yet"
            description="Assign templates from Unmapped to a line of business, or run AI mapping."
          />
        </div>
      ),
    },
    {
      id: "home-empty-pending",
      group: "homepage",
      kind: "Empty",
      title: "Empty · Pending approval",
      hint: "Nothing waiting on regulator review",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No templates pending approval"
            description="Nothing is waiting on regulator review right now."
          />
        </div>
      ),
    },
    {
      id: "home-empty-rejected",
      group: "homepage",
      kind: "Empty",
      title: "Empty · Rejected",
      hint: "No regulator rejections yet",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No rejected templates"
            description="Regulator rejections will show up here when they come back."
          />
        </div>
      ),
    },
    {
      id: "home-filtered",
      group: "homepage",
      kind: "Empty",
      title: "Filtered to zero",
      hint: "Inventory exists but filters hide everything",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            variant="filtered"
            title="No templates match your filters"
            description="Inventory still has templates in this tab. Clear search or filters to see them."
            action={
              <span className="text-sm font-semibold text-ai">Clear filters</span>
            }
          />
        </div>
      ),
    },
    {
      id: "home-load-error",
      group: "homepage",
      kind: "Error",
      title: "Inventory load error",
      hint: "Couldn’t load the template inventory",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            variant="error"
            title="Couldn't load templates"
            description="Something went wrong while loading this inventory. Check your connection and try again."
            action={<span className="text-sm font-semibold text-ai">Try again</span>}
          />
        </div>
      ),
    },
    {
      id: "home-ai-lob-warning",
      group: "homepage",
      kind: "Dialog",
      title: "AI mapping · add LOBs first",
      hint: "Shown before starting AI mapping when LOBs are incomplete",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[440px]">
          <ConfirmWarningPanel
            title="We recommend adding all LOBs first"
            description="AI mapping works best when every line of business is already set up. You can still proceed if you’re ready."
            cancelLabel="Cancel"
            confirmLabel="Proceed"
          />
        </DialogStaticFrame>
      ),
    },
  ];

  const ai: CatalogEntry[] = [
    {
      id: "ai-empty-suggestions",
      group: "ai",
      kind: "Empty",
      title: "Empty · Suggestions",
      hint: "No open AI mapping suggestions",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No unmapped templates pending review"
            description="When AI finishes, open suggestions appear here for review."
          />
        </div>
      ),
    },
    {
      id: "ai-empty-no-mapping",
      group: "ai",
      kind: "Empty",
      title: "Empty · No Mapping",
      hint: "No Mapping bucket has no templates",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No unmapped templates"
            description="Every template in this run already has a suggested or assigned LOB."
          />
        </div>
      ),
    },
    {
      id: "ai-empty-high",
      group: "ai",
      kind: "Empty",
      title: "Empty · High confidence",
      hint: "No high-confidence suggestions in this LOB",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No high-confidence suggestions here"
            description="Try Needs review, or pick another line of business."
          />
        </div>
      ),
    },
    {
      id: "ai-empty-needs",
      group: "ai",
      kind: "Empty",
      title: "Empty · Needs review",
      hint: "Nothing needs review in this LOB",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="Nothing needs review here"
            description="Lower-confidence suggestions will show up when AI is less sure."
          />
        </div>
      ),
    },
    {
      id: "ai-filtered",
      group: "ai",
      kind: "Empty",
      title: "Filtered to zero",
      hint: "Search or filters hide every template",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            variant="filtered"
            title="No templates match your filters"
            description="Try another search or clear filters to see templates in this LOB again."
          />
        </div>
      ),
    },
    {
      id: "ai-all-sent",
      group: "ai",
      kind: "Empty",
      title: "All sent for approval",
      hint: "Every suggestion was already submitted",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="All suggestions are cleared"
            description="Templates you sent for approval left Suggestions. Check Pending on LOB-Promo Template Mapping."
          />
        </div>
      ),
    },
    {
      id: "ai-load-error",
      group: "ai",
      kind: "Error",
      title: "Review load error",
      hint: "Couldn’t load mapping suggestions",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            variant="error"
            title="Couldn’t load mapping suggestions"
            description="Something went wrong while loading AI suggestions. Check your connection and try again."
            action={<span className="text-sm font-semibold text-ai">Try again</span>}
          />
        </div>
      ),
    },
    {
      id: "ai-complete",
      group: "ai",
      kind: "Dialog",
      title: "AI suggestions ready",
      hint: "Post-agent-run summary",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[440px]">
          <MappingCompletePanel suggestionCount={CATALOG_COUNTS.mappingComplete} />
        </DialogStaticFrame>
      ),
    },
    {
      id: "ai-leave-review",
      group: "ai",
      kind: "Dialog",
      title: "Leave without sending",
      hint: "Exit review with unsaved mappings",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[440px]">
          <ConfirmWarningPanel
            title="Leave without sending for approval?"
            description="Mapped templates that aren’t sent for approval won’t be saved. Send them for approval first, or discard them to leave."
            cancelLabel="Go back"
            confirmLabel="Discard and exit"
            destructive
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "ai-drop-run",
      group: "ai",
      kind: "Dialog",
      title: "Drop mapping run",
      hint: "Leave while agent run is in progress",
      body: (
        <DialogStaticFrame maxWidthClass="max-w-[440px]">
          <ConfirmWarningPanel
            title="Drop this mapping run?"
            description="Mapping is still in progress. If you leave now, this run will be dropped and any suggestions from it will not be saved."
            cancelLabel="Keep mapping"
            confirmLabel="Drop and leave"
            destructive
          />
        </DialogStaticFrame>
      ),
    },
  ];

  const bulk: CatalogEntry[] = [
    {
      id: "bulk-error-format",
      group: "bulk",
      kind: "Inline message",
      title: "Upload error · Format",
      hint: "Non-CSV file rejected",
      body: (
        <BulkUploadErrorBanner message="CSV format only. Download eligible templates and try again." />
      ),
    },
    {
      id: "bulk-error-size",
      group: "bulk",
      kind: "Inline message",
      title: "Upload error · Size",
      hint: "File larger than limit",
      body: (
        <BulkUploadErrorBanner message="File is larger than 2 MB. Compress or split the CSV and try again." />
      ),
    },
    {
      id: "bulk-error-parse",
      group: "bulk",
      kind: "Inline message",
      title: "Upload error · Parse",
      hint: "CSV couldn’t be read or is missing columns",
      body: (
        <BulkUploadErrorBanner message="We couldn’t read this CSV. Check the header row and required columns, then try again." />
      ),
    },
    {
      id: "bulk-result-valid",
      group: "bulk",
      kind: "Empty",
      title: "Validation · all valid",
      hint: "No row errors",
      body: <BulkValidationSnapshot mode="all-valid" />,
    },
    {
      id: "bulk-result-errors",
      group: "bulk",
      kind: "Error",
      title: "Validation · all errors",
      hint: "Every row failed validation",
      body: <BulkValidationSnapshot mode="all-errors" />,
    },
    {
      id: "bulk-result-mixed",
      group: "bulk",
      kind: "Error",
      title: "Validation · mixed",
      hint: "Some valid rows and some errors",
      body: <BulkValidationSnapshot mode="mixed" />,
    },
    {
      id: "bulk-send-confirm",
      group: "bulk",
      kind: "Dialog",
      title: "Bulk · send for approval confirm",
      hint: "After validation, before submit",
      body: (
        <DialogStaticFrame>
          <SendForApprovalPanel
            count={CATALOG_COUNTS.sendConfirm}
            description="Valid mappings from this upload will be sent for approval. Check their status on the LOB-Promo Template Mapping page."
          />
        </DialogStaticFrame>
      ),
    },
    {
      id: "bulk-submitted",
      group: "bulk",
      kind: "Dialog",
      title: "Bulk · submitted for approval",
      hint: "Success after bulk submit",
      body: (
        <DialogStaticFrame>
          <SubmittedForApprovalPanel count={CATALOG_COUNTS.submittedBulk} />
        </DialogStaticFrame>
      ),
    },
  ];

  const history: CatalogEntry[] = [
    {
      id: "history-empty",
      group: "history",
      kind: "Empty",
      title: "Empty history",
      hint: "No bulk uploads yet",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            title="No bulk uploads yet"
            description="Completed and failed bulk mapping runs will show up here after you upload a CSV."
            action={
              <span className="text-sm font-semibold text-ai">Go to Bulk upload</span>
            }
          />
        </div>
      ),
    },
    {
      id: "history-load-error",
      group: "history",
      kind: "Error",
      title: "History load error",
      hint: "Couldn’t load upload history",
      body: (
        <div className="w-full max-w-lg">
          <MappingEmptyState
            variant="error"
            title="Couldn’t load upload history"
            description="Something went wrong while loading past bulk uploads. Check your connection and try again."
            action={<span className="text-sm font-semibold text-ai">Try again</span>}
          />
        </div>
      ),
    },
  ];

  return [...homepage, ...ai, ...bulk, ...history, ...sharedDialogs];
}

function StateCatalogPage() {
  const [filter, setFilter] = useState<FilterId>("all");
  const entries = useMemo(() => buildEntries(), []);
  const visible = useMemo(() => {
    if (filter === "all") return entries;
    if (filter === "homepage" || filter === "ai") {
      return entries.filter((e) => e.group === filter || e.group === "shared");
    }
    return entries.filter((e) => e.group === filter);
  }, [entries, filter]);

  const sections = useMemo(() => {
    const order: CatalogGroup[] = ["homepage", "ai", "bulk", "history", "shared"];
    return order
      .map((group) => ({
        group,
        items: visible.filter((e) => e.group === group),
      }))
      .filter((s) => s.items.length > 0);
  }, [visible]);

  return (
    <div className="flex min-h-screen bg-surface text-foreground">
      <AppSidebar />
      <main className="flex-1 min-w-0 relative bg-surface">
        <AppTopbar />
        <div className="relative px-8 pt-6 pb-20 max-w-[960px] mx-auto">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  to="/template-mapping"
                  aria-label="Back to Template Mapping"
                  className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
                >
                  <ArrowLeft className="size-4" />
                </Link>
                <h1 className="text-[28px] font-semibold tracking-tight text-foreground leading-tight">
                  State catalog
                </h1>
              </div>
              <p className="mt-1 pl-10 text-[13px] text-muted-foreground max-w-2xl">
                Empty states, inline errors, and dialogs for Homepage, AI mapping, Bulk upload,
                and History — scroll to review each one.
              </p>
            </div>
          </div>

          <div className="sticky top-[57px] z-10 -mx-2 mt-6 flex flex-wrap gap-1.5 bg-surface/95 px-2 py-3 backdrop-blur">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={
                  filter === f.id
                    ? "rounded-full bg-foreground px-3 py-1.5 text-[12px] font-semibold text-background"
                    : "rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
                }
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-10">
            {sections.map((section) => (
              <section key={section.group} aria-labelledby={`sec-${section.group}`}>
                <h2
                  id={`sec-${section.group}`}
                  className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
                >
                  {GROUP_LABEL[section.group]}
                  <span className="ml-2 font-semibold normal-case tracking-normal text-foreground/50">
                    {section.items.length}
                  </span>
                </h2>
                <div className="mt-3 space-y-5">
                  {section.items.map((entry) => (
                    <CatalogCard key={entry.id} entry={entry} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

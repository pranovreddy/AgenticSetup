import { createFileRoute } from "@tanstack/react-router";
import type { EChartsOption } from "echarts";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  IndianRupee,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AppSidebar, AppTopbar } from "@/components/app-sidebar";

export const Route = createFileRoute("/migration-approvals")({
  head: () => ({
    meta: [
      { title: "Migration Approvals · WiselyConsent" },
      {
        name: "description",
        content:
          "Review and approve proforma invoices before finalizing consent migration batches.",
      },
    ],
  }),
  component: MigrationApprovalsPage,
});

type ApprovalStatus = "approved" | "pending" | "rejected";
type StatusFilter = ApprovalStatus | "all";
type Confirmation = "approve" | "reject" | null;
type Completion = {
  type: Exclude<Confirmation, null>;
  files: InvoiceFile[];
  failedFiles?: InvoiceFile[];
} | null;
type PreviewState = "normal" | "empty" | "status-error" | "partial-status-error" | "fetch-error";
type StatusUpdateError = {
  type: Exclude<Confirmation, null>;
} | null;
type LobChartMode = "cost" | "consents";
type InvoiceFile = {
  id: string;
  file: string;
  lob: string;
  brand: string;
  consents: string;
  amount: string;
};
type LobCostRow = {
  lob: string;
  approved: number;
  pending: number;
  rejected: number;
  amount: string;
  files: InvoiceFile[];
  totalConsents: number;
  totalCost: number;
  statusTotals: Record<ApprovalStatus, number>;
  statusCosts: Record<ApprovalStatus, number>;
};

const lobSummary = [
  {
    lob: "Credit Cards",
    approved: 72_400,
    pending: 8_600,
    rejected: 1_100,
    amount: "₹4,364.87",
  },
  {
    lob: "Debit Cards",
    approved: 31_900,
    pending: 12_800,
    rejected: 6_500,
    amount: "₹2,577.43",
  },
  {
    lob: "Personal Loans",
    approved: 24_800,
    pending: 15_900,
    rejected: 4_700,
    amount: "₹3,758.44",
  },
  {
    lob: "Home Loans",
    approved: 12_665,
    pending: 6_320,
    rejected: 20_415,
    amount: "₹3,699.02",
  },
];

const invoiceFiles = [
  {
    id: "pl_may19.csv",
    file: "pl_may19.csv",
    lob: "Personal Loans",
    brand: "HDFC Bank",
    consents: "70,000",
    amount: "₹3,758.44",
  },
  {
    id: "cc_wave2.csv",
    file: "cc_wave2.csv",
    lob: "Credit Cards",
    brand: "HDFC Bank",
    consents: "82,100",
    amount: "₹4,364.87",
  },
  {
    id: "cc_rewards_may.csv",
    file: "cc_rewards_may.csv",
    lob: "Credit Cards",
    brand: "HDFC Bank",
    consents: "38,450",
    amount: "₹2,044.12",
  },
  {
    id: "hl_run3.csv",
    file: "hl_run3.csv",
    lob: "Home Loans",
    brand: "HDFC Bank",
    consents: "66,000",
    amount: "₹3,699.02",
  },
  {
    id: "dc_june1.csv",
    file: "dc_june1.csv",
    lob: "Debit Cards",
    brand: "HDFC Bank",
    consents: "51,200",
    amount: "₹2,577.43",
  },
  {
    id: "dc_activation_june.csv",
    file: "dc_activation_june.csv",
    lob: "Debit Cards",
    brand: "HDFC Bank",
    consents: "24,900",
    amount: "₹1,253.96",
  },
];

const gtmSplits = [
  {
    partner: "Karrix",
    allocation: 0.6,
  },
  {
    partner: "Value First",
    allocation: 0.3,
  },
  {
    partner: "MobileNetwork",
    allocation: 0.1,
  },
];

const statusSegments: {
  status: ApprovalStatus;
  label: string;
  className: string;
  chartColor: string;
}[] = [
  { status: "pending", label: "Pending", className: "bg-[#2563eb]", chartColor: "#2563eb" },
  { status: "approved", label: "Approved", className: "bg-[#93c5fd]", chartColor: "#93c5fd" },
  { status: "rejected", label: "Rejected", className: "bg-[#bfdbfe]", chartColor: "#bfdbfe" },
];

const lobChartModes: { value: LobChartMode; label: string; subtitle: string }[] = [
  { value: "cost", label: "Cost", subtitle: "Status cost breakdown by business line" },
  {
    value: "consents",
    label: "Consents",
    subtitle: "Status consent breakdown by business line",
  },
];

const previewStates: { value: PreviewState; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "empty", label: "Empty state" },
  { value: "status-error", label: "Status update error" },
  { value: "partial-status-error", label: "Partial status update error" },
  { value: "fetch-error", label: "Invoice fetch error" },
];

function classNames(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function parseCount(value: string) {
  return Number(value.replace(/,/g, ""));
}

function parseCurrency(value: string) {
  return Number(value.replace(/[^\d.]/g, ""));
}

function formatCurrency(value: number) {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatUnitPrice(value: number) {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })}`;
}

function MigrationApprovalsPage() {
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [completion, setCompletion] = useState<Completion>(null);
  const [previewState, setPreviewState] = useState<PreviewState>("normal");
  const [statusUpdateError, setStatusUpdateError] = useState<StatusUpdateError>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[] | null>(null);
  const [expandedLobs, setExpandedLobs] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [fileSearchQuery, setFileSearchQuery] = useState("");
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, ApprovalStatus>>({
    "pl_may19.csv": "pending",
    "cc_wave2.csv": "approved",
    "cc_rewards_may.csv": "pending",
    "hl_run3.csv": "rejected",
    "dc_june1.csv": "pending",
    "dc_activation_june.csv": "approved",
  });

  const activeInvoiceFiles = previewState === "empty" ? [] : invoiceFiles;
  const selectedFiles = activeInvoiceFiles.filter((file) => selectedIds.includes(file.id));
  const selectedLobCount = new Set(selectedFiles.map((file) => file.lob)).size;
  const selectedConsentCount = selectedFiles.reduce(
    (total, file) => total + parseCount(file.consents),
    0,
  );
  const selectedPayable = selectedFiles.reduce(
    (total, file) => total + parseCurrency(file.amount),
    0,
  );
  const reviewFiles = reviewIds
    ? activeInvoiceFiles.filter((file) => reviewIds.includes(file.id))
    : [];
  const reviewStatus = reviewFiles.length === 1 ? statuses[reviewFiles[0].id] : "pending";
  const lobRows = lobSummary.map((lob) => {
    const files = activeInvoiceFiles.filter((file) => file.lob === lob.lob);
    const totalConsents = files.reduce((sum, file) => sum + parseCount(file.consents), 0);
    const totalCost = files.reduce((sum, file) => sum + parseCurrency(file.amount), 0);
    const statusTotals = files.reduce(
      (totals, file) => {
        totals[statuses[file.id] ?? "pending"] += parseCount(file.consents);
        return totals;
      },
      { approved: 0, pending: 0, rejected: 0 },
    );
    const statusCosts = files.reduce(
      (totals, file) => {
        totals[statuses[file.id] ?? "pending"] += parseCurrency(file.amount);
        return totals;
      },
      { approved: 0, pending: 0, rejected: 0 },
    );

    return {
      ...lob,
      files,
      totalConsents,
      totalCost,
      statusTotals,
      statusCosts,
    };
  });

  const openReview = (ids: string[]) => {
    if (previewState === "fetch-error") {
      setReviewIds(ids);
      return;
    }
    setReviewIds(ids);
  };

  const toggleSelection = (id: string) => {
    if ((statuses[id] ?? "pending") === "approved") return;
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id],
    );
  };
  const toggleLobSelection = (ids: string[]) => {
    setSelectedIds((current) => {
      const allSelected = ids.every((id) => current.includes(id));

      if (allSelected) {
        return current.filter((selectedId) => !ids.includes(selectedId));
      }

      return Array.from(new Set([...current, ...ids]));
    });
  };
  const rejectSelected = () => {
    setReviewIds(selectedIds);
    setConfirmation("reject");
  };
  const toggleLobExpansion = (lob: string) => {
    setExpandedLobs((current) => ({ ...current, [lob]: !current[lob] }));
  };
  const removeFromCurrentReview = (id: string) => {
    setReviewIds((current) => {
      if (!current) return current;
      const next = current.filter((reviewId) => reviewId !== id);
      return next.length ? next : null;
    });
    setSelectedIds((current) => current.filter((selectedId) => selectedId !== id));
  };
  const rejectFileFromCurrentReview = (id: string) => {
    setStatusUpdateError(null);
    setReviewIds([id]);
    setConfirmation("reject");
  };
  const changePreviewState = (state: PreviewState) => {
    setPreviewState(state);
    setConfirmation(null);
    setCompletion(null);
    setStatusUpdateError(null);
    setReviewIds(null);
    setSelectedIds([]);
    setFileSearchQuery("");
  };

  const confirmDecision = () => {
    if (!confirmation) return;
    if (previewState === "status-error") {
      setStatusUpdateError({ type: confirmation });
      return;
    }
    if (previewState === "partial-status-error") {
      const completedAction = confirmation;
      const nextStatus = confirmation === "approve" ? "approved" : "rejected";
      const successfulFiles = reviewFiles.slice(0, 2);
      const failedFiles = reviewFiles.slice(2, 3);

      setStatuses((current) => {
        const next = { ...current };
        for (const file of successfulFiles) {
          next[file.id] = nextStatus;
        }
        return next;
      });
      setConfirmation(null);
      setCompletion({ type: completedAction, files: successfulFiles, failedFiles });
      return;
    }
    const completedAction = confirmation;
    const completedFiles = reviewFiles;
    const nextStatus = confirmation === "approve" ? "approved" : "rejected";
    setStatuses((current) => {
      const next = { ...current };
      for (const file of completedFiles) {
        next[file.id] = nextStatus;
      }
      return next;
    });
    setConfirmation(null);
    setCompletion({ type: completedAction, files: completedFiles });
  };

  const isReviewing = reviewFiles.length > 0;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <AppSidebar />
      <main className="min-w-0 flex-1">
        <AppTopbar />
        <div className="mx-auto max-w-[944px] px-8 pb-16 pt-6">
          {!isReviewing && (
            <>
              <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-4xl font-semibold tracking-[-0.04em] text-foreground">
                    Migration Approvals
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Review and approve or reject each proforma invoice to finalize consents for
                    migration.
                  </p>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowDownloadMenu((current) => !current)}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground shadow-card transition hover:bg-muted"
                    aria-haspopup="menu"
                    aria-expanded={showDownloadMenu}
                  >
                    <Download className="size-4 text-muted-foreground" />
                    Download
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </button>
                  {showDownloadMenu && (
                    <div
                      role="menu"
                      className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-pop"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setShowDownloadMenu(false)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium transition hover:bg-muted"
                      >
                        <FileText className="size-4 text-muted-foreground" />
                        Download PDF
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setShowDownloadMenu(false)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium transition hover:bg-muted"
                      >
                        <Download className="size-4 text-muted-foreground" />
                        Download CSV
                      </button>
                    </div>
                  )}
                </div>
              </header>

              <PreviewStateSwitcher value={previewState} onChange={changePreviewState} />
            </>
          )}

          {isReviewing ? (
            <section className="mt-6">
              <button
                type="button"
                onClick={() => setReviewIds(null)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/75 transition hover:bg-muted hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                Back to Migration Approvals
              </button>
              {previewState === "fetch-error" ? (
                <InvoiceFetchError onRetry={() => changePreviewState("normal")} />
              ) : (
                <InvoiceReview
                  files={reviewFiles}
                  status={reviewStatus}
                  onDecision={(decision) => {
                    setStatusUpdateError(null);
                    setConfirmation(decision);
                  }}
                  onRemoveFile={removeFromCurrentReview}
                  onRejectFile={rejectFileFromCurrentReview}
                />
              )}
            </section>
          ) : (
            <>
              {previewState === "empty" ? (
                <EmptyApprovalsState />
              ) : (
                <>
                  <section className="mt-8" aria-label="Migration approval summary">
                    <OverallCostSummary lobRows={lobRows} onStatusFilterChange={setStatusFilter} />
                  </section>

                  <section className="mt-4" aria-label="LOB cost summary">
                    <LobCostReview
                      lobRows={lobRows}
                      expandedLobs={expandedLobs}
                      selectedIds={selectedIds}
                      statuses={statuses}
                      onToggleLob={toggleLobExpansion}
                      onToggleSelection={toggleSelection}
                      onToggleLobSelection={toggleLobSelection}
                      statusFilter={statusFilter}
                      fileSearchQuery={fileSearchQuery}
                      onStatusFilterChange={setStatusFilter}
                      onFileSearchChange={setFileSearchQuery}
                      onOpenReview={openReview}
                    />
                  </section>
                </>
              )}

              {selectedFiles.length > 0 && (
                <div className="sticky bottom-4 z-10 mt-4 rounded-xl bg-[#0b1a33] px-5 py-3 text-white shadow-[0px_8px_32px_rgba(11,26,51,0.1),0px_0px_0px_1px_rgba(11,26,51,0.04)]">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="border-r border-white/70 pr-5 text-sm">
                      Selected {selectedLobCount} LOB{selectedLobCount === 1 ? "" : "s"} ·{" "}
                      {selectedFiles.length} file{selectedFiles.length === 1 ? "" : "s"}
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      Bulk approve{" "}
                      <span className="font-bold">{formatCurrency(selectedPayable)}</span>{" "}
                      <span>({selectedConsentCount.toLocaleString("en-IN")} consents)</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="px-2 py-1 text-xs font-medium transition hover:text-white/75"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={rejectSelected}
                        className="rounded-md border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium transition hover:bg-white/15"
                      >
                        Reject Selected
                      </button>
                      <button
                        type="button"
                        onClick={() => openReview(selectedIds)}
                        className="rounded-md bg-[#2563eb] px-5 py-2 text-xs font-medium transition hover:bg-[#1d4ed8]"
                      >
                        Review Selection
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {confirmation && (
        <ConfirmationDialog
          type={confirmation}
          files={reviewFiles}
          errorType={statusUpdateError}
          onCancel={() => {
            setConfirmation(null);
            setStatusUpdateError(null);
          }}
          onConfirm={confirmDecision}
        />
      )}

      {completion && (
        <CompletionDialog
          type={completion.type}
          files={completion.files}
          failedFiles={completion.failedFiles}
          onBack={() => {
            setCompletion(null);
            setReviewIds(null);
            setSelectedIds([]);
          }}
          onRetryFailed={() => {
            const failedIds = completion.failedFiles?.map((file) => file.id) ?? [];
            if (!failedIds.length) return;

            setCompletion(null);
            setStatusUpdateError(null);
            setReviewIds(failedIds);
            setSelectedIds(failedIds);
            setConfirmation(completion.type);
          }}
        />
      )}
    </div>
  );
}

function PreviewStateSwitcher({
  value,
  onChange,
}: {
  value: PreviewState;
  onChange: (state: PreviewState) => void;
}) {
  return (
    <section className="mt-5 rounded-2xl border border-border bg-card p-3 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Preview state
        </span>
        {previewStates.map((state) => (
          <button
            key={state.value}
            type="button"
            onClick={() => onChange(state.value)}
            className={classNames(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              value === state.value
                ? "border-ai bg-ai-soft text-ai"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {state.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function EmptyApprovalsState() {
  return (
    <section className="mt-8 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center shadow-card">
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <FileText className="size-5" />
      </div>
      <h2 className="mt-5 text-xl font-semibold tracking-[-0.03em]">No invoices pending review</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Proforma invoices will appear here once consent batches are ready for migration approval.
      </p>
    </section>
  );
}

function InvoiceFetchError({ onRetry }: { onRetry: () => void }) {
  return (
    <article className="mt-4 rounded-2xl border border-danger/25 bg-danger-soft px-6 py-8 text-center shadow-card">
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-card text-danger">
        <AlertTriangle className="size-6" />
      </div>
      <h2 className="mt-5 text-xl font-semibold tracking-[-0.03em]">
        Error fetching invoice for review
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        We could not load the selected proforma invoice details. Please retry or return to the
        approvals list.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-ai-foreground transition hover:bg-ai/90"
      >
        Retry
      </button>
    </article>
  );
}

function OverallCostSummary({
  lobRows,
  onStatusFilterChange,
}: {
  lobRows: LobCostRow[];
  onStatusFilterChange: (status: StatusFilter) => void;
}) {
  const totalCost = lobRows.reduce((sum, lob) => sum + lob.totalCost, 0);
  const totalConsents = lobRows.reduce((sum, lob) => sum + lob.totalConsents, 0);
  const approvedConsents = lobRows.reduce((sum, lob) => sum + lob.statusTotals.approved, 0);
  const pendingConsents = lobRows.reduce((sum, lob) => sum + lob.statusTotals.pending, 0);
  const rejectedConsents = lobRows.reduce((sum, lob) => sum + lob.statusTotals.rejected, 0);
  const approvedCost = lobRows.reduce((sum, lob) => sum + lob.statusCosts.approved, 0);
  const pendingCost = lobRows.reduce((sum, lob) => sum + lob.statusCosts.pending, 0);
  const rejectedCost = lobRows.reduce((sum, lob) => sum + lob.statusCosts.rejected, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <article className="px-4 pb-4 pt-3">
          <StatusStorageLine
            totalCost={totalCost}
            totalConsents={totalConsents}
            summaryLabel="Overall"
            onStatusFilterChange={onStatusFilterChange}
            segments={[
              { status: "pending", value: pendingCost, consents: pendingConsents },
              { status: "approved", value: approvedCost, consents: approvedConsents },
            ]}
          />
        </article>
        <button
          type="button"
          onClick={() => onStatusFilterChange("rejected")}
          className="block w-full border-t border-[#dbeafe] bg-[#f8fbff] px-4 py-3 text-left transition hover:bg-[#eff6ff] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2563eb]"
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#3b82f6]">
              <span className="size-2 rounded-full bg-[#bfdbfe]" />
              Rejected
            </div>
            <div className="text-right">
              <div className="font-semibold text-[#0b1a33]">{formatCurrency(rejectedCost)}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {rejectedConsents.toLocaleString("en-IN")} consents
              </div>
            </div>
          </div>
        </button>
      </div>

      <LobSplitChart lobRows={lobRows} />
    </div>
  );
}

function StatusStorageLine({
  segments,
  summaryLabel,
  totalCost,
  totalConsents,
  onStatusFilterChange,
}: {
  segments: { status: ApprovalStatus; value: number; consents: number }[];
  summaryLabel: string;
  totalCost: number;
  totalConsents: number;
  onStatusFilterChange: (status: StatusFilter) => void;
}) {
  const approvedSegment = segments.find((segment) => segment.status === "approved");
  const pendingSegment = segments.find((segment) => segment.status === "pending");
  const pendingCost = pendingSegment?.value ?? 0;
  const pendingConsents = pendingSegment?.consents ?? 0;
  const chartItems = [
    approvedSegment && {
      key: "approved",
      label: "Approved",
      value: approvedSegment.value,
      consents: approvedSegment.consents,
      filter: "approved",
      accentClassName: "bg-[#93c5fd]",
      cardClassName: "border-[#dbeafe] bg-[#f8fbff]",
    },
    pendingSegment && {
      key: "pending",
      label: "Pending",
      value: pendingSegment.value,
      consents: pendingSegment.consents,
      filter: "pending",
      accentClassName: "bg-[#2563eb]",
      cardClassName: "border-[#bfdbfe] bg-[#eff6ff]",
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: number;
    consents: number;
    filter: StatusFilter;
    accentClassName: string;
    cardClassName: string;
  }[];
  const chartTotal = chartItems.reduce((sum, item) => sum + item.value, 0);
  const summaryItems: {
    key: string;
    label: string;
    value: number;
    consents: number;
    filter: StatusFilter;
    accentClassName: string;
    cardClassName: string;
  }[] = [
    {
      key: "total",
      label: "Total",
      value: totalCost,
      consents: totalConsents,
      filter: "all",
      accentClassName: "bg-[#60a5fa]",
      cardClassName: "border-[#dbeafe] bg-white",
    },
    ...chartItems,
  ];

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => onStatusFilterChange("pending")}
        className="block w-full rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#1e3a8a] p-4 text-left text-white shadow-ai transition hover:shadow-[0px_12px_30px_rgba(37,99,235,0.28)] focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/70">
              {summaryLabel}
            </div>
            <div className="mt-1 text-xs font-medium text-white/75">Pending</div>
            <div className="mt-2 text-3xl font-semibold tracking-[-0.05em]">
              {formatCurrency(pendingCost)}
            </div>
          </div>
          <div className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
            {pendingConsents.toLocaleString("en-IN")} consents
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/20">
          {chartItems.map((item) => (
            <div
              key={item.key}
              className={classNames("inline-block h-full align-top", item.accentClassName)}
              style={{ width: `${chartTotal > 0 ? (item.value / chartTotal) * 100 : 0}%` }}
              title={`${item.label}: ${formatCurrency(item.value)} (${item.consents.toLocaleString("en-IN")} consents)`}
            />
          ))}
        </div>
      </button>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {summaryItems.map((item) => (
          <button
            type="button"
            key={item.key}
            onClick={() => onStatusFilterChange(item.filter)}
            className={classNames(
              "rounded-xl border px-3 py-3 text-left transition hover:border-[#93c5fd] hover:bg-[#eff6ff] focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2",
              item.cardClassName,
            )}
          >
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              <span className={classNames("size-2 rounded-full", item.accentClassName)} />
              {item.label}
            </div>
            <div className="mt-2 text-sm font-semibold text-[#0b1a33]">
              {formatCurrency(item.value)}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {item.consents.toLocaleString("en-IN")} consents
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function LobSplitChart({ lobRows }: { lobRows: LobCostRow[] }) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [chartMode, setChartMode] = useState<LobChartMode>("cost");
  const activeMode = lobChartModes.find((mode) => mode.value === chartMode) ?? lobChartModes[0];

  useEffect(() => {
    if (!chartRef.current) {
      return;
    }

    let chart: import("echarts").ECharts | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let cancelled = false;
    const chartColors = statusSegments.map((segment) => segment.chartColor);
    const isCostMode = chartMode === "cost";
    const valueFormatter = (value: number) =>
      isCostMode ? formatCurrency(value) : `${value.toLocaleString("en-IN")} consents`;

    const option: EChartsOption = {
      animationDuration: 500,
      color: chartColors,
      grid: { top: 18, right: 8, bottom: 34, left: 48, containLabel: false },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params) => {
          const items = Array.isArray(params) ? params : [params];
          const title = String(items[0]?.name ?? "");
          const rows = items
            .filter((item) => Number(item.value) > 0)
            .map(
              (item) => `${item.marker} ${item.seriesName}: ${valueFormatter(Number(item.value))}`,
            );

          return [title, ...rows].join("<br/>");
        },
      },
      xAxis: {
        type: "category",
        data: lobRows.map((lob) => lob.lob),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#cbd5e1" } },
        axisLabel: { color: "#64748b", fontSize: 10, interval: 0 },
      },
      yAxis: {
        type: "value",
        axisLabel: {
          color: "#64748b",
          fontSize: 10,
          formatter: (value: number) =>
            isCostMode ? `₹${(value / 1000).toFixed(0)}k` : value.toLocaleString("en-IN"),
        },
        axisLine: { show: false },
        splitLine: { lineStyle: { color: "#e2e8f0", type: "dashed" } },
      },
      series: statusSegments.map((segment) => ({
        name: segment.label,
        type: "bar",
        stack: "total",
        barWidth: 34,
        data: lobRows.map((lob) =>
          isCostMode ? lob.statusCosts[segment.status] : lob.statusTotals[segment.status],
        ),
        emphasis: { focus: "series" },
      })),
    };

    void import("echarts").then((echarts) => {
      if (cancelled || !chartRef.current) {
        return;
      }

      chart = echarts.init(chartRef.current);
      chart.setOption(option);

      resizeObserver = new ResizeObserver(() => chart?.resize());
      resizeObserver.observe(chartRef.current);
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      chart?.dispose();
    };
  }, [chartMode, lobRows]);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card px-4 py-3 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            LOB wise split
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {statusSegments.map((segment) => (
            <div
              key={segment.status}
              className="flex items-center gap-2 text-xs text-muted-foreground"
            >
              <span className={classNames("size-2.5 rounded-full", segment.className)} />
              {segment.label}
            </div>
          ))}
        </div>
      </div>

      <div ref={chartRef} className="mt-3 min-h-0 flex-1" />
    </article>
  );
}

function LobCostReview({
  lobRows,
  expandedLobs,
  selectedIds,
  statuses,
  onToggleLob,
  onToggleSelection,
  onToggleLobSelection,
  statusFilter,
  fileSearchQuery,
  onStatusFilterChange,
  onFileSearchChange,
  onOpenReview,
}: {
  lobRows: LobCostRow[];
  expandedLobs: Record<string, boolean>;
  selectedIds: string[];
  statuses: Record<string, ApprovalStatus>;
  onToggleLob: (lob: string) => void;
  onToggleSelection: (id: string) => void;
  onToggleLobSelection: (ids: string[]) => void;
  statusFilter: StatusFilter;
  fileSearchQuery: string;
  onStatusFilterChange: (status: StatusFilter) => void;
  onFileSearchChange: (query: string) => void;
  onOpenReview: (ids: string[]) => void;
}) {
  const normalizedFileSearch = fileSearchQuery.trim().toLowerCase();
  const statusFilters: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];
  const visibleRows = lobRows
    .map((lob) => {
      const files = lob.files.filter((file) => {
        const fileStatus = statuses[file.id] ?? "pending";
        const matchesStatus = statusFilter === "all" || fileStatus === statusFilter;
        const matchesFileSearch =
          !normalizedFileSearch || file.file.toLowerCase().includes(normalizedFileSearch);

        return matchesStatus && matchesFileSearch;
      });
      const totalConsents = files.reduce((sum, file) => sum + parseCount(file.consents), 0);
      const totalCost = files.reduce((sum, file) => sum + parseCurrency(file.amount), 0);
      const statusTotals = files.reduce(
        (totals, file) => {
          totals[statuses[file.id] ?? "pending"] += parseCount(file.consents);
          return totals;
        },
        { approved: 0, pending: 0, rejected: 0 },
      );
      const statusCosts = files.reduce(
        (totals, file) => {
          totals[statuses[file.id] ?? "pending"] += parseCurrency(file.amount);
          return totals;
        },
        { approved: 0, pending: 0, rejected: 0 },
      );

      return { ...lob, files, totalConsents, totalCost, statusTotals, statusCosts };
    })
    .filter((lob) => lob.files.length > 0);
  const pendingFileIds = lobRows.flatMap((lob) =>
    lob.files
      .filter((file) => (statuses[file.id] ?? "pending") === "pending")
      .map((file) => file.id),
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => onStatusFilterChange(filter.value)}
              className={classNames(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                statusFilter === filter.value
                  ? "border-ai bg-ai-soft text-ai"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={fileSearchQuery}
          onChange={(event) => onFileSearchChange(event.target.value)}
          placeholder="Search file name"
          className="min-w-[220px] flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground focus:border-ai"
        />
        <button
          type="button"
          onClick={() => onOpenReview(pendingFileIds)}
          disabled={pendingFileIds.length === 0}
          className="ml-auto rounded-lg bg-ai px-3 py-2 text-xs font-semibold text-ai-foreground transition hover:bg-ai/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Review all pending
        </button>
      </div>

      <div className="divide-y divide-border">
        {visibleRows.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            No files match the current file search and status filter.
          </div>
        ) : (
          visibleRows.map((lob) => {
            const expanded = !!expandedLobs[lob.lob];
            const selectableFileIds = lob.files
              .filter((file) => (statuses[file.id] ?? "pending") !== "approved")
              .map((file) => file.id);
            const brandNames = Array.from(new Set(lob.files.map((file) => file.brand)));
            const brandLabel =
              brandNames.length === 1 ? brandNames[0] : `${brandNames.length} brands`;
            const pendingReviewCount = lob.files.filter(
              (file) => (statuses[file.id] ?? "pending") === "pending",
            ).length;

            return (
              <div key={lob.lob} className="bg-card">
                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[32px_minmax(0,1fr)_120px_120px_120px_120px]">
                  <div className="flex items-start pt-1">
                    <input
                      type="checkbox"
                      checked={
                        selectableFileIds.length > 0 &&
                        selectableFileIds.every((id) => selectedIds.includes(id))
                      }
                      disabled={selectableFileIds.length === 0}
                      onChange={() => onToggleLobSelection(selectableFileIds)}
                      aria-label={`Select all ${lob.lob} files`}
                      className="size-4 rounded border-border accent-[var(--ai)] disabled:cursor-not-allowed disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">
                        {lob.lob} · {brandLabel}
                      </h3>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                        {lob.files.length} file{lob.files.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {formatCurrency(lob.totalCost)} · {lob.totalConsents.toLocaleString("en-IN")}{" "}
                      consents
                    </div>
                  </div>
                  <CostColumn
                    label="Pending"
                    value={formatCurrency(lob.statusCosts.pending)}
                    consents={lob.statusTotals.pending}
                    strong
                    tone="warning"
                  />
                  <CostColumn
                    label="Approved"
                    value={formatCurrency(lob.statusCosts.approved)}
                    consents={lob.statusTotals.approved}
                  />
                  <CostColumn
                    label="Rejected"
                    value={formatCurrency(lob.statusCosts.rejected)}
                    consents={lob.statusTotals.rejected}
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReview(lob.files.map((file) => file.id))}
                      className="whitespace-nowrap rounded-lg bg-ai px-3 py-2 text-xs font-semibold text-ai-foreground transition hover:bg-ai/90"
                    >
                      Review LOB
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLob(lob.lob)}
                      className="grid h-9 w-9 min-w-9 shrink-0 place-items-center rounded-lg border border-border bg-card transition hover:bg-muted"
                      aria-label={`${expanded ? "Hide" : "Show"} ${lob.lob} files`}
                    >
                      {expanded ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-border bg-muted/20 pb-3 pl-8 pr-5 pt-[13px]">
                    <div className="relative border-l border-dashed border-[#bfdbfe] pl-5">
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span>
                          Files in {lob.lob} · {brandLabel}
                        </span>
                        <span>
                          {pendingReviewCount} pending review
                          {pendingReviewCount === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="grid gap-2">
                        {lob.files.map((file) => {
                          const fileStatus = statuses[file.id] ?? "pending";
                          const selectable = fileStatus !== "approved";

                          return (
                            <div
                              key={file.id}
                              className="relative before:absolute before:-left-5 before:top-1/2 before:w-5 before:border-t before:border-dashed before:border-[#bfdbfe]"
                            >
                              <div className="grid items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 text-sm md:grid-cols-[28px_minmax(0,1fr)_110px_110px_110px]">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(file.id)}
                                  disabled={!selectable}
                                  onChange={() => onToggleSelection(file.id)}
                                  aria-label={
                                    selectable
                                      ? `Select ${file.file}`
                                      : `${file.file} is approved and cannot be selected`
                                  }
                                  className="size-4 rounded border-border accent-[var(--ai)] disabled:cursor-not-allowed disabled:opacity-40"
                                />
                                <div>
                                  <div className="inline-flex items-center gap-1.5 font-semibold">
                                    {file.file}
                                    <Download className="size-3.5 text-muted-foreground" />
                                  </div>
                                  <div className="mt-0.5 text-xs text-muted-foreground">
                                    {file.lob} · {file.brand}
                                  </div>
                                </div>
                                <StatusBadge status={fileStatus} />
                                <div className="text-right">
                                  <div className="font-semibold">{file.amount}</div>
                                  <div className="mt-0.5 text-xs text-muted-foreground">
                                    {file.consents} consents
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onOpenReview([file.id])}
                                  className="justify-self-end rounded-lg border border-border px-3 py-1.5 text-xs font-semibold transition hover:bg-muted"
                                >
                                  {fileStatus === "approved" ? "View" : "Review file"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

function CostColumn({
  label,
  value,
  consents,
  strong,
  tone,
}: {
  label: string;
  value: string;
  consents: number;
  strong?: boolean;
  tone?: "warning";
}) {
  return (
    <div className="self-center rounded-lg px-3 py-2 lg:text-right">
      <div
        className={classNames(
          "text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground",
          tone === "warning" && "text-[oklch(0.45_0.15_75)]",
        )}
      >
        {label}
      </div>
      <div
        className={classNames(
          "mt-1 text-sm",
          strong && "text-lg font-semibold",
          tone === "warning" ? "text-[oklch(0.45_0.15_75)]" : strong && "text-ai",
        )}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-muted-foreground">
        {consents.toLocaleString("en-IN")} consents
      </div>
    </div>
  );
}

function InvoiceReview({
  files,
  status,
  onDecision,
  onRemoveFile,
  onRejectFile,
}: {
  files: InvoiceFile[];
  status: ApprovalStatus;
  onDecision: (decision: Exclude<Confirmation, null>) => void;
  onRemoveFile: (id: string) => void;
  onRejectFile: (id: string) => void;
}) {
  const isLobReview = files.length > 1;
  const [showGtmSplit, setShowGtmSplit] = useState(false);
  const [showFileBreakdown, setShowFileBreakdown] = useState(false);
  const [showInvoiceDownloadMenu, setShowInvoiceDownloadMenu] = useState(false);
  const isApprovedView = status === "approved";
  const fileLabel = files.length === 1 ? files[0].file : `${files.length} files selected`;
  const lobNames = Array.from(new Set(files.map((file) => file.lob)));
  const lobLabel = lobNames.length === 1 ? lobNames[0] : `${lobNames.length} LOBs`;
  const totalConsentCount = files.reduce((total, file) => total + parseCount(file.consents), 0);
  const totalPayableValue = files.reduce((total, file) => total + parseCurrency(file.amount), 0);
  let allocatedConsents = 0;
  let allocatedAmount = 0;
  const gtmRows = gtmSplits.map((split, index) => {
    const isLast = index === gtmSplits.length - 1;
    const consents = isLast
      ? totalConsentCount - allocatedConsents
      : Math.round(totalConsentCount * split.allocation);
    const amount = isLast
      ? totalPayableValue - allocatedAmount
      : totalPayableValue * split.allocation;

    allocatedConsents += consents;
    allocatedAmount += amount;

    return {
      partner: split.partner,
      allocation: `${Math.round(split.allocation * 100)}%`,
      consents: consents.toLocaleString("en-IN"),
      unitPrice: formatUnitPrice(consents > 0 ? amount / consents : 0),
      amount: formatCurrency(amount),
    };
  });
  const totalConsents = totalConsentCount.toLocaleString("en-IN");
  const totalPayable = formatCurrency(totalPayableValue);
  const blendedUnitPrice = formatUnitPrice(
    totalConsentCount > 0 ? totalPayableValue / totalConsentCount : 0,
  );

  return (
    <article className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <header className="border-b border-border px-5 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.03em]">Proforma Invoice Review</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <MetaPill icon={ShieldCheck} label={lobLabel} />
              <MetaPill
                icon={FileText}
                label={fileLabel}
                tooltipLines={files.map((file) => file.file)}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <StatusBadge status={status} />
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowInvoiceDownloadMenu((current) => !current)}
                className="inline-flex items-center gap-2 rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-ai-foreground shadow-ai transition hover:bg-ai/90"
                aria-haspopup="menu"
                aria-expanded={showInvoiceDownloadMenu}
              >
                <Download className="size-4" />
                Download
                <ChevronDown className="size-4" />
              </button>
              {showInvoiceDownloadMenu && (
                <div
                  role="menu"
                  className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-card py-1 text-foreground shadow-pop"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setShowInvoiceDownloadMenu(false)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium transition hover:bg-muted"
                  >
                    <FileText className="size-4 text-muted-foreground" />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setShowInvoiceDownloadMenu(false)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium transition hover:bg-muted"
                  >
                    <Download className="size-4 text-muted-foreground" />
                    Download CSV
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-4 p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <SnapshotCard
            icon={ShieldCheck}
            label="Consents in this invoice"
            value={totalConsents}
            note={
              files.length === 1
                ? "Distributed across 3 GTM partners"
                : "Combined across selected invoices"
            }
          />
          <SnapshotCard
            icon={IndianRupee}
            label="Total payable"
            value={totalPayable}
            note="Tax as applicable"
            accent
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-border shadow-card">
          <button
            type="button"
            onClick={() => setShowGtmSplit((current) => !current)}
            className="flex w-full items-center justify-between gap-3 bg-muted/50 px-5 py-3 text-left transition hover:bg-muted"
            aria-expanded={showGtmSplit}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                GTM wise split
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Partner allocation{isLobReview ? " across selected files." : " for this invoice."}
              </div>
            </div>
            {showGtmSplit ? (
              <ChevronDown className="size-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="size-4 text-muted-foreground" />
            )}
          </button>
          {showGtmSplit && (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)_120px_120px_120px_140px] border-t border-border bg-muted/30 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                <span>GTM</span>
                <span className="text-right">Allocation</span>
                <span className="text-right">Consents</span>
                <span className="text-right">Unit Price</span>
                <span className="text-right">Amount</span>
              </div>
              {gtmRows.map((split, index) => (
                <div
                  key={split.partner}
                  className={classNames(
                    "grid grid-cols-[minmax(0,1fr)_120px_120px_120px_140px] border-t border-border px-5 py-4 text-sm",
                    index === 1 && "bg-muted/25",
                  )}
                >
                  <span className="font-semibold">{split.partner}</span>
                  <span className="text-right">{split.allocation}</span>
                  <span className="text-right">{split.consents}</span>
                  <span className="text-right font-semibold text-ai">{split.unitPrice}</span>
                  <span className="text-right font-semibold">{split.amount}</span>
                </div>
              ))}
              <div className="grid grid-cols-[minmax(0,1fr)_120px_120px_120px_140px] border-t border-border bg-ai-soft/40 px-5 py-4 text-sm font-semibold">
                <span>Total</span>
                <span className="text-right">100%</span>
                <span className="text-right">{totalConsents}</span>
                <span className="text-right text-ai">{blendedUnitPrice}</span>
                <span className="text-right">{totalPayable}</span>
              </div>
            </>
          )}
        </div>

        {isLobReview && (
          <div className="overflow-hidden rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setShowFileBreakdown((current) => !current)}
              className="flex w-full items-center justify-between gap-3 bg-muted/50 px-5 py-3 text-left transition hover:bg-muted"
              aria-expanded={showFileBreakdown}
            >
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  File breakdown
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Expand to see selected invoice files.
                </div>
              </div>
              {showFileBreakdown ? (
                <ChevronDown className="size-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="size-4 text-muted-foreground" />
              )}
            </button>
            {showFileBreakdown && (
              <>
                <div className="grid grid-cols-[minmax(0,1fr)_130px_160px_180px] border-t border-border bg-muted/30 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  <span>File</span>
                  <span className="text-right">Consents</span>
                  <span className="text-right">Amount</span>
                  <span className="text-right">Action</span>
                </div>
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="grid grid-cols-[minmax(0,1fr)_130px_160px_180px] border-t border-border px-5 py-3 text-sm"
                  >
                    <span>
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {file.file}
                        <Download className="size-3.5 text-muted-foreground" />
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {file.lob} · {file.brand}
                      </span>
                    </span>
                    <span className="self-center text-right">{file.consents}</span>
                    <span className="self-center text-right font-semibold">{file.amount}</span>
                    <span className="flex items-center justify-end gap-2 self-center">
                      <button
                        type="button"
                        onClick={() => onRemoveFile(file.id)}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        Skip
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectFile(file.id)}
                        className="rounded-lg border border-danger/25 bg-danger-soft px-3 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger-soft/80"
                      >
                        Reject
                      </button>
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        <aside className="rounded-xl border border-ai/20 bg-ai-soft/50 px-5 py-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-ai">
            What happens after confirmation
          </div>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm leading-5 text-foreground/75">
            <li>Approved consents will be finalized for Migration.</li>
            <li>
              Excluded records won&apos;t be migrated. You can re-upload reject consents before
              migration end date.
            </li>
            <li>Payment terms as per GTM Partner signed agreement.</li>
          </ul>
        </aside>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="max-w-xl text-sm text-muted-foreground">
            {isApprovedView
              ? "This invoice has already been approved. Download the approved proforma invoice for your records."
              : "Approve to finalise these consents for migration. Reject to stop migrating these consents"}
          </p>
          {!isApprovedView && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onDecision("reject")}
                className="inline-flex items-center gap-2 rounded-lg border border-danger/25 bg-danger-soft px-4 py-2 text-sm font-semibold text-danger transition hover:bg-danger-soft/80"
              >
                <XCircle className="size-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => onDecision("approve")}
                className="inline-flex items-center gap-2 rounded-lg bg-ai px-4 py-2 text-sm font-semibold text-ai-foreground shadow-ai transition hover:bg-ai/90"
              >
                <CheckCircle2 className="size-4" />
                Approve
              </button>
            </div>
          )}
        </footer>
      </div>
    </article>
  );
}

function MetaPill({
  icon: Icon,
  label,
  tooltipLines,
}: {
  icon: typeof FileText;
  label: string;
  tooltipLines?: string[];
}) {
  return (
    <span className="group relative inline-flex items-center gap-2 rounded-lg border border-border bg-muted px-3 py-1.5 font-mono text-xs font-medium text-muted-foreground">
      <Icon className="size-3.5" />
      {label}
      {tooltipLines && tooltipLines.length > 0 ? (
        <span className="pointer-events-none absolute left-0 top-full z-30 mt-2 hidden min-w-48 rounded-lg border border-border bg-card px-3 py-2 text-left font-sans text-xs font-medium text-foreground shadow-pop group-hover:block">
          {tooltipLines.map((line) => (
            <span key={line} className="block whitespace-nowrap leading-5">
              {line}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

function StatusBadge({ status }: { status: ApprovalStatus }) {
  const styles = {
    approved: "bg-success-soft text-success",
    pending: "bg-warning-soft text-[oklch(0.45_0.15_75)]",
    rejected: "bg-danger-soft text-danger",
  };

  return (
    <span
      className={classNames(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize",
        styles[status],
      )}
    >
      {status === "pending" ? (
        <AlertTriangle className="size-3.5" />
      ) : (
        <CheckCircle2 className="size-3.5" />
      )}
      {status}
    </span>
  );
}

function SnapshotCard({
  icon: Icon,
  label,
  value,
  note,
  accent,
}: {
  icon: typeof FileText;
  label: string;
  value: string;
  note: string;
  accent?: boolean;
}) {
  return (
    <div
      className={classNames(
        "rounded-xl border border-border bg-muted/30 p-4",
        accent && "border-ai/20 bg-ai-soft/40",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </div>
        <span
          className={classNames(
            "grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground shadow-sm",
            accent && "border-ai bg-ai text-ai-foreground shadow-ai",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <div
        className={classNames(
          "mt-2 text-2xl font-semibold tracking-[-0.03em]",
          accent && "text-ai",
        )}
      >
        {value}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{note}</div>
    </div>
  );
}

function ConfirmationDialog({
  type,
  files,
  errorType,
  onCancel,
  onConfirm,
}: {
  type: Exclude<Confirmation, null>;
  files: InvoiceFile[];
  errorType: StatusUpdateError;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const isApproval = type === "approve";
  const [rejectionReason, setRejectionReason] = useState("");
  const totalConsents = files
    .reduce((total, file) => total + parseCount(file.consents), 0)
    .toLocaleString("en-IN");
  const totalPayable = formatCurrency(
    files.reduce((total, file) => total + parseCurrency(file.amount), 0),
  );
  const subject = files.length === 1 ? "this invoice" : `${files.length} selected invoices`;
  const statusAction = errorType?.type === "approve" ? "approving" : "rejecting";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/35 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="approval-dialog-title"
        className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 text-center shadow-pop"
      >
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-ai-soft text-ai">
          {isApproval ? (
            <CheckCircle2 className="size-6" />
          ) : (
            <XCircle className="size-6 text-danger" />
          )}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <SnapshotCard
            icon={ShieldCheck}
            label="Consents in this invoice"
            value={totalConsents}
            note={files.length === 1 ? "Distributed across 3 GTM partners" : "Combined selection"}
          />
          <SnapshotCard
            icon={IndianRupee}
            label="Total payable"
            value={totalPayable}
            note="Tax as applicable"
            accent
          />
        </div>
        <h2 id="approval-dialog-title" className="mt-7 text-2xl font-semibold tracking-[-0.04em]">
          {isApproval ? `Approve ${subject}?` : `Reject ${subject}?`}
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          {isApproval
            ? `Once approved, ${subject} will be accepted and this cannot be undone.`
            : "Rejecting this invoice will drop all consents in this batch from migration. You won't be able to send promotional communication to these subscribers."}
        </p>
        {errorType && (
          <div className="mx-auto mt-5 flex max-w-sm items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-left text-sm text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>Error in {statusAction} invoice status. Please try again.</span>
          </div>
        )}
        {!isApproval && (
          <div className="mx-auto mt-5 max-w-sm text-left">
            <label htmlFor="rejection-reason" className="text-xs font-bold text-muted-foreground">
              Reason for rejection <span className="text-danger">*</span>
            </label>
            <textarea
              id="rejection-reason"
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="e.g. Incorrect record count, billing dispute, or requires re-upload"
              className="mt-2 min-h-[76px] w-full resize-none rounded-[10px] border border-border bg-card px-3 py-2.5 text-sm outline-none transition placeholder:text-muted-foreground focus:border-ai"
            />
          </div>
        )}
        <div className="mt-7 flex justify-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold transition hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!isApproval && rejectionReason.trim().length === 0}
            className={classNames(
              "inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50",
              isApproval ? "bg-ai hover:bg-ai/90" : "bg-danger hover:bg-danger/90",
            )}
          >
            {isApproval ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {isApproval ? "Approve" : "Confirm rejection"}
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function CompletionDialog({
  type,
  files,
  failedFiles,
  onBack,
  onRetryFailed,
}: {
  type: Exclude<Confirmation, null>;
  files: InvoiceFile[];
  failedFiles?: InvoiceFile[];
  onBack: () => void;
  onRetryFailed: () => void;
}) {
  const isApproval = type === "approve";
  const failedCount = failedFiles?.length ?? 0;
  const hasFailures = failedCount > 0;
  const successCount = files.length;
  const successInvoiceLabel = successCount === 1 ? "invoice" : "invoices";
  const failedInvoiceLabel = failedCount === 1 ? "invoice" : "invoices";
  const statusPastTense = isApproval ? "approved" : "rejected";
  const totalConsents = files
    .reduce((total, file) => total + parseCount(file.consents), 0)
    .toLocaleString("en-IN");

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/35 px-4">
      <div className="w-full max-w-[538px] rounded-[14px] border border-border bg-card px-9 pt-12 pb-11 text-center shadow-pop">
        <div
          className={classNames(
            "mx-auto grid size-[68px] place-items-center rounded-full",
            isApproval ? "bg-ai-soft text-ai" : "bg-danger-soft text-danger",
          )}
        >
          {isApproval ? <CheckCircle2 className="size-7" /> : <XCircle className="size-7" />}
        </div>
        <h2 className="mt-5 text-xl font-bold tracking-[-0.02em] text-[#0b1a33]">
          {hasFailures
            ? `${successCount} ${successInvoiceLabel} ${statusPastTense}, ${failedCount} failed`
            : isApproval
              ? "Proforma invoice approved"
              : "Proforma invoice rejected"}
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
          {totalConsents} consent records have been{" "}
          {isApproval ? "approved for Migration." : "rejected from Migration."}
        </p>
        {hasFailures && (
          <div className="mx-auto mt-5 flex max-w-sm items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-left text-sm text-danger">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              {failedCount} {failedInvoiceLabel} could not be updated. Try again for the failed{" "}
              {failedInvoiceLabel}.
            </span>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={classNames(
              "rounded-md px-[18px] py-2.5 text-sm font-medium transition",
              hasFailures
                ? "border border-border bg-card text-foreground hover:bg-muted"
                : "bg-ai text-ai-foreground hover:bg-ai/90",
            )}
          >
            Back to Approvals
          </button>
          {hasFailures && (
            <button
              type="button"
              onClick={onRetryFailed}
              className="rounded-md bg-ai px-[18px] py-2.5 text-sm font-medium text-ai-foreground transition hover:bg-ai/90"
            >
              Retry failed {failedInvoiceLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

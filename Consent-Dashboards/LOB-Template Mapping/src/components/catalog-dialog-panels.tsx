import type {
  DltFailurePreviewMode,
  DltFailureResultItem,
  PreflightFailureResultItem,
} from "@/lib/mapping-preview-store";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Wrench,
  X,
} from "lucide-react";

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

function StaticClose() {
  return (
    <span
      aria-hidden
      className="absolute right-2.5 top-2.5 z-10 grid size-8 place-items-center rounded-md border border-border bg-muted text-muted-foreground"
    >
      <X className="size-4" />
    </span>
  );
}

export function SendForApprovalPanel({
  count,
  title,
  description,
  cancelLabel = "Go back",
  busy = false,
}: {
  count: number;
  title?: string;
  description?: string;
  cancelLabel?: string;
  busy?: boolean;
}) {
  const resolvedTitle =
    title ??
    (count === 1
      ? "Send 1 mapping request for approval?"
      : `Send ${fmt(count)} mapping requests for approval?`);
  const resolvedDescription =
    description ??
    "Templates you send for approval are removed from Suggestions. Check their status on the LOB-Promo Template Mapping page.";

  return (
    <>
      <StaticClose />
      <div className="flex flex-col px-7 pb-7 pt-11">
        <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-warning">
          <AlertTriangle className="size-[30px]" strokeWidth={1.75} />
        </div>
        <div className="mt-5 space-y-2 text-center">
          <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
            {resolvedTitle}
          </h2>
          <p className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
            {resolvedDescription}
          </p>
        </div>
        <div className="mt-6 flex w-full flex-row items-center justify-center gap-2">
          <span className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-card px-[19px] text-[13px] font-medium text-foreground">
            {cancelLabel}
          </span>
          <span className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground">
            {busy ? (
              <>
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                Sending for approval
              </>
            ) : (
              "Send for approval"
            )}
          </span>
        </div>
      </div>
    </>
  );
}

export function SubmittedForApprovalPanel({ count }: { count: number }) {
  const body =
    count === 1
      ? "This template is removed from Suggestions. Check its status on the LOB-Promo Template Mapping page."
      : `${fmt(count)} templates are removed from Suggestions. Check their status on the LOB-Promo Template Mapping page.`;

  return (
    <>
      <StaticClose />
      <div className="flex flex-col px-7 pb-7 pt-11">
        <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="size-[30px]" strokeWidth={1.75} />
        </div>
        <div className="mt-5 space-y-2 text-center">
          <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
            Submitted for approval
          </h2>
          <p className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
            {body}
          </p>
        </div>
        <div className="mt-6 flex w-full flex-row items-center justify-end gap-2">
          <span className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-background px-[18px] text-[13px] font-medium text-foreground">
            Back to AI mapping
          </span>
          <span className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground">
            View pending approvals
          </span>
        </div>
      </div>
    </>
  );
}

export function MappingCompletePanel({ suggestionCount }: { suggestionCount: number }) {
  return (
    <div className="flex flex-col items-center px-[38px] pb-[46px] pt-[54px] text-center">
      <div className="grid size-[68px] place-items-center rounded-full bg-success-soft text-success">
        <CheckCircle2 className="size-[30px]" strokeWidth={1.75} />
      </div>
      <div className="mt-5 space-y-2">
        <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
          AI suggestions ready
        </h2>
        <p className="mx-auto max-w-[320px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
          AI reviewed your templates and suggested LOB mappings for{" "}
          <span className="font-semibold text-foreground">{fmt(suggestionCount)}</span>{" "}
          {suggestionCount === 1 ? "template" : "templates"}.
        </p>
      </div>
      <div className="mt-6">
        <span className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground">
          Review mappings
        </span>
      </div>
    </div>
  );
}

export function ConfirmWarningPanel({
  title,
  description,
  cancelLabel,
  confirmLabel,
  destructive = false,
}: {
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  destructive?: boolean;
}) {
  return (
    <>
      <StaticClose />
      <div className="flex flex-col items-center px-8 pb-7 pt-10">
        <div className="grid size-12 place-items-center rounded-full bg-warning/15 text-[oklch(0.45_0.14_75)]">
          <AlertTriangle className="size-5" />
        </div>
        <div className="mt-5 space-y-2 text-center">
          <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mx-auto max-w-[320px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
            {description}
          </p>
        </div>
        <div className="mt-6 flex w-full flex-row items-center justify-center gap-2">
          <span className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-card px-[19px] text-[13px] font-medium text-foreground">
            {cancelLabel}
          </span>
          <span
            className={
              destructive
                ? "inline-flex h-[38px] items-center justify-center rounded-md bg-destructive px-[19px] text-[13px] font-medium text-destructive-foreground"
                : "inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[19px] text-[13px] font-medium text-ai-foreground"
            }
          >
            {confirmLabel}
          </span>
        </div>
      </div>
    </>
  );
}

export function DltTechnicalFailurePanel({
  mode,
  failed,
  succeededCount,
  nextRetryLabel = "in ~15 min",
}: {
  mode: DltFailurePreviewMode;
  failed: DltFailureResultItem[];
  succeededCount: number;
  nextRetryLabel?: string;
}) {
  const failedCount = failed.length;
  const primary = failed[0];
  const dltLabel = primary?.dlt ?? "DLT";

  const title =
    mode === "bulk-partial"
      ? "Partial DLT write failure"
      : mode === "single" || failedCount === 1
        ? "DLT write failed"
        : "DLT write failed for all mappings";

  const description =
    mode === "bulk-partial"
      ? `${fmt(succeededCount)} mapping${succeededCount === 1 ? "" : "s"} reached DLT. ${fmt(failedCount)} could not be written and will retry automatically.`
      : mode === "single" || failedCount === 1
        ? `The registrar-approved mapping could not be written to ${dltLabel}. We will retry automatically.`
        : `None of the ${fmt(failedCount)} registrar-approved mappings could be written to DLT. We will retry automatically.`;

  return (
    <>
      <StaticClose />
      <div className="flex flex-col px-8 pb-8 pt-12">
        <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-[oklch(0.45_0.14_75)]">
          <AlertTriangle className="size-[28px]" strokeWidth={1.75} />
        </div>
        <div className="mt-5 space-y-2 text-center">
          <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mx-auto max-w-[360px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
            {description}
          </p>
        </div>
        <div className="mt-5 space-y-2 rounded-xl border border-border bg-surface/60 px-4 py-3 text-left">
          {mode === "bulk-partial" && (
            <div className="flex items-baseline justify-between gap-3 text-[12px]">
              <span className="text-muted-foreground">Succeeded</span>
              <span className="font-semibold tabular-nums text-success">
                {fmt(succeededCount)}
              </span>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="text-muted-foreground">Failed</span>
            <span className="font-semibold tabular-nums text-[oklch(0.45_0.14_75)]">
              {fmt(failedCount)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="text-muted-foreground">Next automatic retry</span>
            <span className="font-medium text-foreground">{nextRetryLabel}</span>
          </div>
          {primary && (
            <>
              <div className="flex items-baseline justify-between gap-3 text-[12px]">
                <span className="text-muted-foreground">Last technical code</span>
                <span className="font-mono text-[11px] font-semibold text-foreground">
                  {primary.code}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-3 text-[12px]">
                <span className="text-muted-foreground">Correlation ID</span>
                <span className="font-mono text-[11px] text-foreground">
                  {primary.correlationId}
                </span>
              </div>
            </>
          )}
        </div>
        {failedCount > 1 && (
          <ul className="mt-3 max-h-36 space-y-2 overflow-y-auto rounded-xl border border-border px-3 py-2">
            {failed.map((row) => (
              <li
                key={row.id}
                className="flex items-start justify-between gap-3 border-b border-border/60 py-2 last:border-0 last:pb-0 first:pt-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-foreground">
                    {row.title}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    {row.id} · {row.dlt}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[10px] font-semibold text-[oklch(0.45_0.14_75)]">
                  {row.code}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex w-full flex-row items-center justify-center gap-2">
          <span className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-background px-[18px] text-[13px] font-medium text-foreground">
            Close
          </span>
          <span className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground">
            <RefreshCw className="size-3.5" />
            {mode === "bulk-partial" ? "Retry failed" : "Retry now"}
          </span>
        </div>
      </div>
    </>
  );
}

export function SubmissionPreflightFailurePanel({
  succeededCount,
  failed,
  correlationId = "corr-preflight-01",
}: {
  succeededCount: number;
  failed: PreflightFailureResultItem[];
  correlationId?: string;
}) {
  const failedCount = failed.length;
  const allFailed = succeededCount === 0 && failedCount > 0;

  const title =
    failedCount === 1 && succeededCount === 0
      ? "Mapping not submitted"
      : allFailed
        ? "Mappings not submitted"
        : "Some mappings weren’t submitted";

  const description = `${fmt(succeededCount)} submitted · ${fmt(failedCount)} not submitted. Fix the failed items, then send again. Successfully submitted mappings stay in Pending.`;

  return (
    <>
      <StaticClose />
      <div className="flex flex-col px-7 pb-7 pt-11">
        <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-[oklch(0.45_0.14_75)]">
          <AlertTriangle className="size-[28px]" strokeWidth={1.75} />
        </div>
        <div className="mt-5 space-y-2 text-center">
          <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
            {description}
          </p>
        </div>
        <div className="mt-5 space-y-2 rounded-xl border border-border bg-surface/60 px-4 py-3 text-left">
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="text-muted-foreground">Submitted</span>
            <span className="font-semibold tabular-nums text-success">{fmt(succeededCount)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="text-muted-foreground">Not submitted</span>
            <span className="font-semibold tabular-nums text-[oklch(0.45_0.14_75)]">
              {fmt(failedCount)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <span className="text-muted-foreground">Correlation ID</span>
            <span className="font-mono text-[11px] text-foreground">{correlationId}</span>
          </div>
        </div>
        <ul className="mt-3 max-h-52 space-y-0 overflow-y-auto rounded-xl border border-border">
          {failed.map((row) => (
            <li key={row.id} className="border-b border-border/60 px-3.5 py-3 last:border-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-foreground">{row.title}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{row.id}</p>
                </div>
                <span className="shrink-0 rounded-md bg-warning-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[oklch(0.45_0.14_75)]">
                  {row.code}
                </span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-foreground">{row.message}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground/80">What to do: </span>
                {row.remediation}
              </p>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex w-full flex-col gap-2">
          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <span className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md border border-border bg-background px-[16px] text-[13px] font-medium text-foreground">
              <Download className="size-3.5" />
              Download failures
            </span>
            <span className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md border border-border bg-background px-[16px] text-[13px] font-medium text-foreground">
              <Wrench className="size-3.5" />
              Fix failed mappings
            </span>
          </div>
          <span className="mx-auto inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground">
            Done
          </span>
        </div>
      </div>
    </>
  );
}

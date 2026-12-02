import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  DltFailurePreviewMode,
  DltFailureResultItem,
} from "@/lib/mapping-preview-store";
import { AlertTriangle, RefreshCw, X } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: DltFailurePreviewMode;
  failed: DltFailureResultItem[];
  succeededCount: number;
  nextRetryLabel?: string;
  onRetry?: () => void;
};

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

/**
 * SCR-028 — DLT technical failure result after send-for-approval.
 * Covers bulk-all, bulk-partial, and single-submit failure previews.
 */
export function DltTechnicalFailureDialog({
  open,
  onOpenChange,
  mode,
  failed,
  succeededCount,
  nextRetryLabel = "in ~15 min",
  onRetry,
}: Props) {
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="max-w-[480px] gap-0 overflow-hidden rounded-[14px] border-border bg-card p-0 shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_2px_8px_color-mix(in_oklab,var(--foreground)_6%,transparent)] sm:rounded-[14px]"
      >
        <DialogClose
          className="absolute right-2.5 top-2.5 z-10 grid size-8 place-items-center rounded-md border border-border bg-muted text-muted-foreground transition hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Close"
        >
          <X className="size-4" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <div className="flex flex-col px-8 pb-8 pt-12">
          <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-[oklch(0.45_0.14_75)]">
            <AlertTriangle className="size-[28px]" strokeWidth={1.75} />
          </div>

          <DialogHeader className="mt-5 space-y-2 text-center sm:text-center">
            <DialogTitle className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
              {title}
            </DialogTitle>
            <DialogDescription className="mx-auto max-w-[360px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
              {description}
            </DialogDescription>
          </DialogHeader>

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

          <DialogFooter className="mt-6 flex w-full flex-row items-center justify-center gap-2 sm:justify-center">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-background px-[18px] text-[13px] font-medium text-foreground hover:bg-muted transition"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onRetry?.();
                onOpenChange(false);
              }}
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground hover:opacity-95 transition"
            >
              <RefreshCw className="size-3.5" />
              {mode === "bulk-partial" ? "Retry failed" : "Retry now"}
            </button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PreflightFailureResultItem } from "@/lib/mapping-preview-store";
import { AlertTriangle, Download, Wrench, X } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  succeededCount: number;
  failed: PreflightFailureResultItem[];
  correlationId?: string;
  onDownloadFailures?: () => void;
  onFixFailed?: () => void;
  onDone?: () => void;
};

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

function downloadFailuresCsv(failed: PreflightFailureResultItem[]) {
  const header = [
    "template_id",
    "title",
    "code",
    "message",
    "remediation",
    "retryable",
  ];
  const lines = failed.map((row) =>
    [
      row.id,
      `"${row.title.replace(/"/g, '""')}"`,
      row.code,
      `"${row.message.replace(/"/g, '""')}"`,
      `"${row.remediation.replace(/"/g, '""')}"`,
      row.retryable ? "yes" : "no",
    ].join(","),
  );
  const blob = new Blob([[header.join(","), ...lines].join("\n") + "\n"], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `preflight-failures-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * SCR-020 — Submission preflight failure result.
 * Valid items stay submitted; failures show §18 code, message, and remediation.
 */
export function SubmissionPreflightFailureDialog({
  open,
  onOpenChange,
  succeededCount,
  failed,
  correlationId = "corr-preflight-01",
  onDownloadFailures,
  onFixFailed,
  onDone,
}: Props) {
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="max-w-[520px] gap-0 overflow-hidden rounded-[14px] border-border bg-card p-0 shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_2px_8px_color-mix(in_oklab,var(--foreground)_6%,transparent)] sm:rounded-[14px]"
      >
        <DialogClose
          className="absolute right-2.5 top-2.5 z-10 grid size-8 place-items-center rounded-md border border-border bg-muted text-muted-foreground transition hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Close"
        >
          <X className="size-4" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <div className="flex flex-col px-7 pb-7 pt-11">
          <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-[oklch(0.45_0.14_75)]">
            <AlertTriangle className="size-[28px]" strokeWidth={1.75} />
          </div>

          <DialogHeader className="mt-5 space-y-2 text-center sm:text-center">
            <DialogTitle className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
              {title}
            </DialogTitle>
            <DialogDescription className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
              {description}
            </DialogDescription>
          </DialogHeader>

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
              <li
                key={row.id}
                className="border-b border-border/60 px-3.5 py-3 last:border-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {row.title}
                    </p>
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

          <DialogFooter className="mt-6 flex w-full flex-col gap-2 sm:flex-col sm:space-x-0">
            <div className="flex w-full flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (onDownloadFailures) onDownloadFailures();
                  else downloadFailuresCsv(failed);
                }}
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md border border-border bg-background px-[16px] text-[13px] font-medium text-foreground transition hover:bg-muted"
              >
                <Download className="size-3.5" />
                Download failures
              </button>
              <button
                type="button"
                onClick={() => {
                  onFixFailed?.();
                  onOpenChange(false);
                }}
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-md border border-border bg-background px-[16px] text-[13px] font-medium text-foreground transition hover:bg-muted"
              >
                <Wrench className="size-3.5" />
                Fix failed mappings
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onDone?.();
                onOpenChange(false);
              }}
              className="mx-auto inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground transition hover:opacity-95"
            >
              Done
            </button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

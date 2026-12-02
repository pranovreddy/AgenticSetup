import { CheckCircle2 } from "lucide-react";

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

type Props = {
  submittedCount: number;
  alreadyPendingCount: number;
  failedCount: number;
  staticActions?: boolean;
};

/**
 * Mixed outcome after send: some submitted, some skipped (already pending), some failed.
 */
export function PartialSubmitSummaryPanel({
  submittedCount,
  alreadyPendingCount,
  failedCount,
  staticActions = false,
}: Props) {
  return (
    <div className="flex flex-col px-7 pb-7 pt-11">
      <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-success-soft text-success">
        <CheckCircle2 className="size-[30px]" strokeWidth={1.75} />
      </div>

      <div className="mt-5 space-y-2 text-center">
        <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
          Partial submission complete
        </h2>
        <p className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
          {fmt(submittedCount)} submitted · {fmt(alreadyPendingCount)} already pending ·{" "}
          {fmt(failedCount)} failed. Skipped templates were already sent for approval by someone
          else.
        </p>
      </div>

      <div className="mt-5 space-y-2 rounded-xl border border-border bg-surface/60 px-4 py-3 text-left">
        <div className="flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-muted-foreground">Submitted now</span>
          <span className="font-semibold tabular-nums text-success">{fmt(submittedCount)}</span>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-muted-foreground">Already pending (skipped)</span>
          <span className="font-semibold tabular-nums text-[oklch(0.45_0.14_75)]">
            {fmt(alreadyPendingCount)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-muted-foreground">Failed</span>
          <span className="font-semibold tabular-nums text-destructive">{fmt(failedCount)}</span>
        </div>
      </div>

      <div className="mt-6 flex w-full flex-row items-center justify-end gap-2">
        <button
          type="button"
          disabled={staticActions}
          className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-background px-[18px] text-[13px] font-medium text-foreground transition hover:bg-muted disabled:pointer-events-none"
        >
          Back to mapping
        </button>
        <button
          type="button"
          disabled={staticActions}
          className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground transition hover:opacity-95 disabled:pointer-events-none"
        >
          View pending approvals
        </button>
      </div>
    </div>
  );
}

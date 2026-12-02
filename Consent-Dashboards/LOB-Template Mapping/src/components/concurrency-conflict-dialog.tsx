import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, X } from "lucide-react";

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

export type ConcurrencyConflictPanelProps = {
  totalAttempted: number;
  alreadySentCount: number;
  remainingCount: number;
  onCancel?: () => void;
  onContinue?: () => void;
  /** When true, action buttons are inert (catalog). */
  staticActions?: boolean;
};

/**
 * Concurrency: another operator already sent some of the selected templates.
 */
export function ConcurrencyConflictPanel({
  totalAttempted,
  alreadySentCount,
  remainingCount,
  onCancel,
  onContinue,
  staticActions = false,
}: ConcurrencyConflictPanelProps) {
  const allBlocked = remainingCount === 0;

  return (
    <div className="flex flex-col px-7 pb-7 pt-11">
      <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-warning">
        <AlertTriangle className="size-[30px]" strokeWidth={1.75} />
      </div>

      <div className="mt-5 space-y-2 text-center">
        <h2 className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
          {allBlocked
            ? "Templates already sent for approval"
            : "Some templates already submitted"}
        </h2>
        <p className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
          {allBlocked
            ? `${fmt(alreadySentCount)} of ${fmt(totalAttempted)} templates were already sent for approval by someone else. Nothing new will be submitted now.`
            : `${fmt(alreadySentCount)} of ${fmt(totalAttempted)} templates were already sent for approval by someone else. We’ll skip those and only submit the remaining ${fmt(remainingCount)}.`}
        </p>
      </div>

      <div className="mt-5 space-y-2 rounded-xl border border-border bg-surface/60 px-4 py-3 text-left">
        <div className="flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-muted-foreground">Attempted</span>
          <span className="font-semibold tabular-nums text-foreground">
            {fmt(totalAttempted)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-muted-foreground">Already sent by someone else</span>
          <span className="font-semibold tabular-nums text-[oklch(0.45_0.14_75)]">
            {fmt(alreadySentCount)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[12px]">
          <span className="text-muted-foreground">Will submit now</span>
          <span className="font-semibold tabular-nums text-success">{fmt(remainingCount)}</span>
        </div>
      </div>

      <div className="mt-6 flex w-full flex-row items-center justify-center gap-2">
        <button
          type="button"
          disabled={staticActions}
          onClick={onCancel}
          className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-card px-[19px] text-[13px] font-medium text-foreground transition hover:bg-muted disabled:pointer-events-none"
        >
          Cancel
        </button>
        {!allBlocked && (
          <button
            type="button"
            disabled={staticActions}
            onClick={onContinue}
            className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground transition hover:opacity-95 disabled:pointer-events-none"
          >
            Continue with {fmt(remainingCount)}
          </button>
        )}
        {allBlocked && (
          <button
            type="button"
            disabled={staticActions}
            onClick={onCancel}
            className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground transition hover:opacity-95 disabled:pointer-events-none"
          >
            View pending approvals
          </button>
        )}
      </div>
    </div>
  );
}

type DialogProps = ConcurrencyConflictPanelProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ConcurrencyConflictDialog({
  open,
  onOpenChange,
  totalAttempted,
  alreadySentCount,
  remainingCount,
  onCancel,
  onContinue,
}: DialogProps) {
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

        {/* Keep DialogHeader for a11y; visually mirrored by panel */}
        <DialogHeader className="sr-only">
          <DialogTitle>Some templates already submitted</DialogTitle>
          <DialogDescription>
            Some selected templates were already sent for approval by someone else.
          </DialogDescription>
        </DialogHeader>

        <ConcurrencyConflictPanel
          totalAttempted={totalAttempted}
          alreadySentCount={alreadySentCount}
          remainingCount={remainingCount}
          onCancel={() => {
            onCancel?.();
            onOpenChange(false);
          }}
          onContinue={() => {
            onContinue?.();
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

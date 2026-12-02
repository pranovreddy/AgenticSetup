import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SubmissionNextStageBreakdown } from "@/lib/template-mapping-store";
import { CheckCircle2, X } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  /** Kept for callers; next-stage breakdown is no longer shown. */
  nextStages?: SubmissionNextStageBreakdown | null;
  onViewPending?: () => void;
  onBackToDashboard?: () => void;
};

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

/**
 * SCR-021 — Submission success.
 */
export function SubmittedForApprovalDialog({
  open,
  onOpenChange,
  count,
  onViewPending,
  onBackToDashboard,
}: Props) {
  const body =
    count === 1
      ? "This template is removed from Suggestions. Check its status on the LOB-Promo Template Mapping page."
      : `${fmt(count)} templates are removed from Suggestions. Check their status on the LOB-Promo Template Mapping page.`;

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

        <div className="flex flex-col px-7 pb-7 pt-11">
          <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="size-[30px]" strokeWidth={1.75} />
          </div>

          <DialogHeader className="mt-5 space-y-2 text-center sm:text-center">
            <DialogTitle className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
              Submitted for approval
            </DialogTitle>
            <DialogDescription className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
              {body}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6 flex w-full flex-row items-center justify-end gap-2 space-x-0 sm:flex-row sm:justify-end sm:space-x-0">
            <button
              type="button"
              onClick={() => {
                onBackToDashboard?.();
                onOpenChange(false);
              }}
              className="inline-flex h-[38px] items-center justify-center rounded-md border border-border bg-background px-[18px] text-[13px] font-medium text-foreground transition hover:bg-muted"
            >
              Back to AI mapping
            </button>
            <button
              type="button"
              onClick={() => {
                onViewPending?.();
                onOpenChange(false);
              }}
              className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground transition hover:opacity-95"
            >
              View pending approvals
            </button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

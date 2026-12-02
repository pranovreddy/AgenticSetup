import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle2 } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestionCount: number;
};

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

/**
 * Post-agent-run summary: AI finished suggesting template → LOB mappings.
 */
export function MappingCompleteDialog({
  open,
  onOpenChange,
  suggestionCount,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="max-w-[440px] gap-0 overflow-hidden rounded-[14px] border-border bg-card p-0 shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_2px_8px_color-mix(in_oklab,var(--foreground)_6%,transparent)] sm:rounded-[14px]"
      >
        <div className="flex flex-col items-center px-[38px] pb-[46px] pt-[54px] text-center">
          <div className="grid size-[68px] place-items-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="size-[30px]" strokeWidth={1.75} />
          </div>

          <DialogHeader className="mt-5 space-y-2 text-center sm:text-center">
            <DialogTitle className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
              AI suggestions ready
            </DialogTitle>
            <DialogDescription className="mx-auto max-w-[320px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
              AI reviewed your templates and suggested LOB mappings for{" "}
              <span className="font-semibold text-foreground">{fmt(suggestionCount)}</span>{" "}
              {suggestionCount === 1 ? "template" : "templates"}.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6 flex w-full flex-row items-center justify-center sm:justify-center">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-[38px] items-center justify-center rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground hover:opacity-95 transition"
            >
              Review mappings
            </button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

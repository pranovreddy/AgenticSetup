import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CONFIDENCE_THRESHOLD } from "@/lib/template-mapping-store";
import { Info } from "lucide-react";

const THRESHOLD_PCT = Math.round(CONFIDENCE_THRESHOLD * 100);

/** Explains why templates land in the Needs review queue. */
export function NeedsReviewInfo({ className }: { className?: string }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={
              className ??
              "inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition"
            }
            aria-label="Why templates need review"
          >
            <Info className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-[260px] space-y-1.5 p-3 text-left">
          <p className="text-[12px] font-semibold text-primary-foreground">Why Needs review</p>
          <p className="text-[11px] leading-relaxed text-primary-foreground/85">
            Templates land here when confidence is below {THRESHOLD_PCT}%, or when the agent
            found a conflicting LOB. Check the score and conflict, then confirm or rematch.
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

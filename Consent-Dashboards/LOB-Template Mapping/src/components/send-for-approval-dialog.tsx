import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  onConfirm: () => void;
  confirming?: boolean;
  title?: string;
  description?: string;
  cancelLabel?: string;
};

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

const SEND_DELAY_MS = 5000;

/**
 * SCR-019 — Send-for-approval confirmation.
 */
export function SendForApprovalDialog({
  open,
  onOpenChange,
  count,
  onConfirm,
  confirming = false,
  title: titleProp,
  description: descriptionProp,
  cancelLabel = "Go back",
}: Props) {
  const [sending, setSending] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = confirming || sending;

  const title =
    titleProp ??
    (count === 1
      ? "Send 1 mapping request for approval?"
      : `Send ${fmt(count)} mapping requests for approval?`);

  const description =
    descriptionProp ??
    "Templates you send for approval are removed from Suggestions. Check their status on the LOB-Promo Template Mapping page.";

  useEffect(() => {
    if (open) return;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setSending(false);
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleOpenChange(next: boolean) {
    if (!next && busy) return;
    onOpenChange(next);
  }

  function handleConfirm() {
    if (busy || count === 0) return;
    setSending(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setSending(false);
      onConfirm();
    }, SEND_DELAY_MS);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-[480px] gap-0 overflow-hidden rounded-[14px] border-border bg-card p-0 shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_2px_8px_color-mix(in_oklab,var(--foreground)_6%,transparent)] sm:rounded-[14px]">
        <AlertDialogCancel
          disabled={busy}
          className="absolute right-2.5 top-2.5 mt-0 size-8 rounded-md border border-border bg-muted p-0 text-muted-foreground shadow-none hover:bg-muted hover:text-foreground disabled:opacity-50"
          aria-label="Close"
        >
          <X className="size-4" />
          <span className="sr-only">Close</span>
        </AlertDialogCancel>

        <div className="flex flex-col px-7 pb-7 pt-11">
          <div className="mx-auto grid size-[68px] place-items-center rounded-full bg-warning-soft text-warning">
            <AlertTriangle className="size-[30px]" strokeWidth={1.75} />
          </div>

          <AlertDialogHeader className="mt-5 space-y-2 text-center sm:text-center">
            <AlertDialogTitle className="text-[20px] font-bold leading-7 tracking-tight text-foreground">
              {title}
            </AlertDialogTitle>
            <AlertDialogDescription className="mx-auto max-w-[400px] text-[14px] leading-[23px] tracking-tight text-muted-foreground">
              {description}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-6 flex w-full flex-row items-center justify-center gap-2 space-x-0 sm:justify-center sm:space-x-0">
            <AlertDialogCancel
              disabled={busy}
              className="mt-0 h-[38px] rounded-md border-border bg-card px-[19px] text-[13px] font-medium text-foreground shadow-none hover:bg-muted"
            >
              {cancelLabel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={busy || count === 0}
              onClick={(e) => {
                e.preventDefault();
                handleConfirm();
              }}
              className="h-[38px] rounded-md bg-ai px-[18px] text-[13px] font-medium text-ai-foreground shadow-none hover:bg-ai/95 hover:opacity-100"
            >
              {busy ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  Sending for approval
                </>
              ) : (
                "Send for approval"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

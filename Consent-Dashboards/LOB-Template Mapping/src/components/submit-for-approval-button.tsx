import { SendForApprovalDialog } from "@/components/send-for-approval-dialog";
import { SubmittedForApprovalDialog } from "@/components/submitted-for-approval-dialog";
import { DltTechnicalFailureDialog } from "@/components/dlt-technical-failure-dialog";
import { SubmissionPreflightFailureDialog } from "@/components/submission-preflight-failure-dialog";
import {
  previewDltFailureMode,
  previewPreflightFailureMode,
  previewSplitDltFailures,
  previewSplitPreflightFailures,
  useMappingPreviewState,
  type DltFailurePreviewMode,
  type DltFailureResultItem,
  type PreflightFailureResultItem,
} from "@/lib/mapping-preview-store";
import {
  approvedTemplateCount,
  computeSubmissionNextStages,
  RegulatorSubmissionSource,
  submitForRegulatorApproval,
  useMappingStore,
  type SubmissionNextStageBreakdown,
} from "@/lib/template-mapping-store";
import { useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Send } from "lucide-react";
import { useMemo, useState } from "react";

type Props = {
  source: RegulatorSubmissionSource;
  className?: string;
  size?: "sm" | "md";
  onSubmitted?: () => void;
};

function classNames(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function SubmitForApprovalButton({
  source,
  className,
  size = "md",
  onSubmitted,
}: Props) {
  const snap = useMappingStore();
  const navigate = useNavigate();
  const preview = useMappingPreviewState();
  const preflightPreview = previewPreflightFailureMode(preview);
  const dltFailurePreview = previewDltFailureMode(preview);
  const candidates = useMemo(
    () => snap.templates.filter((t) => t.approved && t.regulatorStatus === "none"),
    [snap.templates],
  );
  const approved = approvedTemplateCount(snap.templates);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [submittedCount, setSubmittedCount] = useState(0);
  const [nextStages, setNextStages] = useState<SubmissionNextStageBreakdown | null>(null);
  const [dltFailureOpen, setDltFailureOpen] = useState(false);
  const [dltFailureMode, setDltFailureMode] = useState<DltFailurePreviewMode>("bulk-all");
  const [dltFailed, setDltFailed] = useState<DltFailureResultItem[]>([]);
  const [dltSucceededCount, setDltSucceededCount] = useState(0);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [preflightFailed, setPreflightFailed] = useState<PreflightFailureResultItem[]>([]);
  const [preflightSucceededCount, setPreflightSucceededCount] = useState(0);

  const alreadySubmitted =
    snap.submittedForApproval && snap.lastSubmissionSource === source;

  const goPending = () => {
    void navigate({ to: "/template-mapping", search: { tab: "pending" } });
  };

  const goDashboard = () => {
    void navigate({ to: "/template-mapping", search: { tab: "mapped" } });
  };

  const handleSubmit = () => {
    setConfirming(true);
    const candidateItems = candidates.map((t) => ({ id: t.id, title: t.title }));

    // SCR-020 — atomic preflight failures before request creation
    if (preflightPreview) {
      const split = previewSplitPreflightFailures(preflightPreview, candidateItems);
      if (split.succeeded.length > 0) {
        const succeededTemplates = candidates.filter((t) =>
          split.succeeded.some((s) => s.id === t.id),
        );
        const result = submitForRegulatorApproval(source, {
          onlyIds: split.succeeded.map((r) => r.id),
        });
        if (result.ok) {
          setSubmittedCount(result.count);
          setNextStages(computeSubmissionNextStages(succeededTemplates));
          onSubmitted?.();
        }
      }
      setPreflightSucceededCount(split.succeeded.length);
      setPreflightFailed(split.failed);
      setConfirmOpen(false);
      setConfirming(false);
      setPreflightOpen(true);
      return;
    }

    const result = submitForRegulatorApproval(source);
    if (!result.ok) {
      setConfirming(false);
      return;
    }
    setSubmittedCount(result.count);
    setNextStages(computeSubmissionNextStages(candidates.slice(0, result.count)));
    setConfirmOpen(false);
    setConfirming(false);
    onSubmitted?.();

    if (dltFailurePreview) {
      const items = candidateItems.slice(0, result.count);
      const split = previewSplitDltFailures(dltFailurePreview, items);
      const uiMode: DltFailurePreviewMode =
        split.succeeded.length > 0
          ? "bulk-partial"
          : split.failed.length === 1
            ? "single"
            : "bulk-all";
      setDltFailureMode(uiMode);
      setDltFailed(split.failed);
      setDltSucceededCount(split.succeeded.length);
      setDltFailureOpen(true);
      return;
    }

    setSuccessOpen(true);
  };

  const sizeClasses =
    size === "sm"
      ? "px-3.5 py-2 text-xs"
      : "px-4 py-2.5 text-sm";

  return (
    <>
      <button
        type="button"
        disabled={approved === 0 || alreadySubmitted}
        onClick={() => setConfirmOpen(true)}
        className={classNames(
          "inline-flex items-center gap-1.5 rounded-xl font-semibold transition disabled:opacity-40 disabled:pointer-events-none",
          alreadySubmitted
            ? "border border-ai/30 bg-ai-soft text-ai"
            : "bg-foreground text-background hover:opacity-90 shadow-card",
          sizeClasses,
          className,
        )}
      >
        {alreadySubmitted ? (
          <>
            <CheckCircle2 className="size-3.5" />
            Submitted for approval
          </>
        ) : (
          <>
            <Send className="size-3.5" />
            Send for approval
          </>
        )}
      </button>

      <SendForApprovalDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open && confirming) return;
          setConfirmOpen(open);
        }}
        count={approved}
        confirming={confirming}
        onConfirm={handleSubmit}
      />

      <SubmittedForApprovalDialog
        open={successOpen}
        onOpenChange={setSuccessOpen}
        count={submittedCount}
        nextStages={nextStages}
        onViewPending={goPending}
        onBackToDashboard={goDashboard}
      />

      <SubmissionPreflightFailureDialog
        open={preflightOpen}
        onOpenChange={setPreflightOpen}
        succeededCount={preflightSucceededCount}
        failed={preflightFailed}
      />

      <DltTechnicalFailureDialog
        open={dltFailureOpen}
        onOpenChange={setDltFailureOpen}
        mode={dltFailureMode}
        failed={dltFailed}
        succeededCount={dltSucceededCount}
      />
    </>
  );
}

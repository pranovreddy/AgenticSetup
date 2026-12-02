import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Download,
  FileSpreadsheet,
  History,
  Loader2,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import downloadIcon from "@/assets/bulk-upload/download.svg";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BulkRow,
  BulkValidationResult,
  downloadTextFile,
  eligibleTemplatesBulkCsv,
  errorsToCsv,
  parseAndValidateBulkCsv,
  validRowsToCsv,
} from "@/lib/bulk-mapping";
import { recordBulkUpload } from "@/lib/bulk-upload-history";
import { SendForApprovalDialog } from "@/components/send-for-approval-dialog";
import { SubmittedForApprovalDialog } from "@/components/submitted-for-approval-dialog";
import {
  computeSubmissionNextStages,
  getMappingSnapshot,
  isShownInInventory,
  needsMapping,
  submitForRegulatorApproval,
  type SubmissionNextStageBreakdown,
} from "@/lib/template-mapping-store";
import { previewBulkMode, useMappingPreviewState } from "@/lib/mapping-preview-store";
import { useNavigate } from "@tanstack/react-router";

type Step = "upload" | "validating" | "result";

type Props = {
  knownTemplates: Set<string>;
  knownLobs: Set<string>;
  lobNames: Record<string, string>;
  onClose: () => void;
  onApplied: (rows: BulkRow[]) => number | void;
  /** Keep the validating panel mounted (for GIF export). */
  holdValidating?: boolean;
};

const BULK_STEPS = [
  { n: 1, label: "Upload" },
  { n: 2, label: "Review & fix errors" },
] as const;

const VALIDATE_CHECKS = [
  "Reading CSV structure",
  "Matching template IDs",
  "Matching LOB IDs",
  "Scanning for duplicates",
  "Preparing your report",
] as const;

const SKELETON_ROWS = [
  [72, 48],
  [58, 40],
  [80, 52],
  [64, 44],
  [76, 36],
  [54, 50],
] as const;

function demoBulkResult(
  mode: "result-all-valid" | "result-all-errors" | "result-mixed",
  templateIds: string[],
  lobIds: string[],
): BulkValidationResult {
  const t0 = templateIds[0] ?? "P-00000";
  const t1 = templateIds[1] ?? "P-00001";
  const t2 = templateIds[2] ?? "P-00002";
  const lobPl = lobIds.find((id) => id.includes("PL")) ?? lobIds[0] ?? "LOB-PL-001";
  const lobCc = lobIds.find((id) => id.includes("CC")) ?? lobIds[1] ?? lobPl;
  const lob = lobPl;
  const valid: BulkRow[] =
    mode === "result-all-errors"
      ? []
      : mode === "result-all-valid"
        ? [
            { line: 2, template_id: t0, lob_id: lobCc },
            { line: 3, template_id: t1, lob_id: lobCc },
            { line: 4, template_id: t2, lob_id: lobPl },
          ]
        : [
            { line: 2, template_id: t0, lob_id: lob },
            { line: 3, template_id: t1, lob_id: lob },
          ];
  const errors =
    mode === "result-all-valid"
      ? []
      : [
          {
            line: 5,
            template_id: "UNKNOWN-1",
            lob_id: lob,
            error: "unknown_template" as const,
            message: "Template ID not found in inventory",
          },
          {
            line: 6,
            template_id: t0,
            lob_id: "LOB-MISSING",
            error: "unknown_lob" as const,
            message: "LOB ID not found",
          },
          ...(mode === "result-all-errors"
            ? [
                {
                  line: 7,
                  template_id: "",
                  lob_id: lob,
                  error: "empty_field" as const,
                  message: "template_id is required",
                },
              ]
            : [
                {
                  line: 7,
                  template_id: t0,
                  lob_id: lob,
                  error: "duplicate_template" as const,
                  message: "Duplicate template_id in file",
                },
              ]),
        ];
  const counts = { empty_field: 0, unknown_template: 0, unknown_lob: 0, duplicate_template: 0 };
  for (const e of errors) counts[e.error] += 1;
  const errorsByType = (Object.keys(counts) as (keyof typeof counts)[])
    .filter((k) => counts[k] > 0)
    .map((type) => ({
      type,
      label:
        type === "empty_field"
          ? "Empty field"
          : type === "unknown_template"
            ? "Unknown Template ID"
            : type === "unknown_lob"
              ? "Unknown LOB"
              : "Duplicate templates",
      description:
        type === "empty_field"
          ? "Required columns are blank"
          : type === "unknown_template"
            ? "Template ID not in inventory"
            : type === "unknown_lob"
              ? "LOB ID not recognized"
              : "Same template appears more than once",
      count: counts[type],
    }));
  return {
    fileName: mode === "result-all-valid" ? "template-mapping-bulk.csv" : "preview-bulk-mappings.csv",
    totalRows: valid.length + errors.length,
    valid,
    errors,
    errorsByType,
  };
}

function BulkValidatingPanel({
  onCancel,
}: {
  onCancel: () => void;
}) {
  const [checkIndex, setCheckIndex] = useState(0);
  const [progress, setProgress] = useState(8);
  const [activeRow, setActiveRow] = useState(0);

  useEffect(() => {
    setCheckIndex(0);
    setProgress(8);
    setActiveRow(0);
    const checkId = window.setInterval(() => {
      setCheckIndex((i) => Math.min(i + 1, VALIDATE_CHECKS.length - 1));
    }, 2_000);
    const progressId = window.setInterval(() => {
      setProgress((p) => Math.min(p + 3, 96));
    }, 280);
    const rowId = window.setInterval(() => {
      setActiveRow((i) => (i + 1) % SKELETON_ROWS.length);
    }, 420);
    return () => {
      window.clearInterval(checkId);
      window.clearInterval(progressId);
      window.clearInterval(rowId);
    };
  }, []);

  return (
    <div
      className="relative mx-auto w-full max-w-[900px] overflow-hidden rounded-2xl border border-border bg-card px-6 py-7 shadow-card sm:px-8"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <style>{`
        @keyframes bulk-row-pulse {
          0%, 100% { background-color: transparent; }
          50% { background-color: color-mix(in oklab, var(--ai) 12%, transparent); }
        }
        @keyframes bulk-file-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.04); opacity: 0.85; }
        }
        @keyframes bulk-bar-shimmer {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.85; }
        }
      `}</style>

      <div className="flex flex-col gap-7 lg:flex-row lg:items-start lg:gap-7">
        {/* Left: generic processing visualization */}
        <div className="min-w-0 flex-1">
          <div
            className="relative h-[300px] overflow-hidden rounded-[14px] border border-border bg-foreground/[0.03] p-1.5"
            data-export="bulk-validating-scan"
          >
            <div className="relative flex h-full flex-col overflow-hidden rounded-[10px] bg-card">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-ai-soft text-ai"
                    style={{ animation: "bulk-file-pulse 1.8s ease-in-out infinite" }}
                  >
                    <FileSpreadsheet className="size-4" />
                  </span>
                  <div className="h-2.5 w-28 rounded-full bg-muted" />
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ai/10 px-2.5 py-1 text-[10px] font-medium text-ai">
                  <Loader2 className="size-3 animate-spin" />
                  Processing
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-3 border-b border-border bg-muted/40 px-3.5 py-2.5">
                <div className="h-2 w-6 rounded-full bg-muted-foreground/20" />
                <div className="h-2 min-w-0 flex-1 rounded-full bg-muted-foreground/20" />
                <div className="h-2 min-w-0 flex-1 rounded-full bg-muted-foreground/20" />
                <div className="h-2 w-10 rounded-full bg-muted-foreground/20" />
              </div>

              <div className="relative min-h-0 flex-1 overflow-hidden pb-12">
                <div className="divide-y divide-border/60">
                  {SKELETON_ROWS.map((widths, i) => {
                    const isActive = i === activeRow;
                    const isDone = i < activeRow;
                    return (
                      <div
                        key={i}
                        className="flex h-9 items-center gap-3 px-3.5 transition-colors duration-300"
                        style={
                          isActive
                            ? { animation: "bulk-row-pulse 0.84s ease-in-out infinite" }
                            : undefined
                        }
                      >
                        <div
                          className={`h-2 w-6 rounded-full ${
                            isDone || isActive ? "bg-muted-foreground/35" : "bg-muted-foreground/15"
                          }`}
                        />
                        <div
                          className={`h-2.5 rounded-full ${
                            isDone || isActive ? "bg-muted-foreground/40" : "bg-muted-foreground/15"
                          }`}
                          style={{
                            width: `${widths[0]}%`,
                            maxWidth: "42%",
                            animation: isActive ? "bulk-bar-shimmer 0.84s ease-in-out infinite" : undefined,
                          }}
                        />
                        <div
                          className={`h-2.5 rounded-full ${
                            isDone || isActive ? "bg-muted-foreground/30" : "bg-muted-foreground/12"
                          }`}
                          style={{
                            width: `${widths[1]}%`,
                            maxWidth: "32%",
                            animation: isActive ? "bulk-bar-shimmer 0.84s ease-in-out infinite" : undefined,
                          }}
                        />
                        <span className="ml-auto grid size-3.5 shrink-0 place-items-center">
                          {isDone ? (
                            <Check className="size-3.5 text-success" strokeWidth={2.5} />
                          ) : isActive ? (
                            <Loader2 className="size-3.5 animate-spin text-ai" />
                          ) : (
                            <span className="size-1.5 rounded-full bg-muted-foreground/25" />
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="absolute bottom-3 left-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-2.5 py-1.5 shadow-card">
                  <span className="grid size-5 place-items-center rounded-full bg-ai text-ai-foreground">
                    <Sparkles className="size-3" />
                  </span>
                  <span className="text-[11px] font-medium text-foreground">Processing…</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: status */}
        <div className="flex w-full shrink-0 flex-col justify-center gap-3.5 lg:w-[320px]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Processing your data
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Analysing and validating your template mappings
            </p>
          </div>

          <ul className="space-y-3 py-1">
            {VALIDATE_CHECKS.map((label, i) => {
              const done = i < checkIndex;
              const active = i === checkIndex;
              return (
                <li key={label} className="flex items-center gap-3">
                  <span
                    className={`size-2 shrink-0 rounded-[4px] transition-colors duration-300 ${
                      done ? "bg-success" : active ? "bg-ai shadow-[0_0_0_3px_color-mix(in_oklab,var(--ai)_15%,transparent)]" : "bg-muted-foreground/25"
                    }`}
                  />
                  <span
                    className={`text-xs tracking-tight transition-colors duration-300 ${
                      active
                        ? "font-semibold text-foreground"
                        : done
                          ? "text-muted-foreground"
                          : "text-muted-foreground/50"
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-5 pt-0.5">
            <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${progress}%`,
                  background: "linear-gradient(90deg, var(--ai), color-mix(in oklab, var(--ai) 55%, white))",
                }}
              />
            </div>
            <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-ai">
              {progress}%
            </span>
          </div>

          <div>
            <span className="inline-flex rounded-full bg-ai/10 px-4 py-1.5 text-xs text-ai">
              Estimated time: ~10 seconds
            </span>
          </div>

          <p className="text-[12.5px] text-muted-foreground">
            Something wrong?{" "}
            <button
              type="button"
              onClick={onCancel}
              className="text-ai underline underline-offset-2 hover:opacity-80"
            >
              Cancel upload
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function BulkStepIndicator({ step }: { step: Step }) {
  return (
    <div className="flex items-center w-full max-w-[880px]">
      {BULK_STEPS.map((s, i) => {
        const isUploadDone = step === "validating" || step === "result";
        const stepDone = s.n === 1 && isUploadDone;
        const stepActive =
          (s.n === 1 && step === "upload") || (s.n === 2 && (step === "validating" || step === "result"));
        const validating = step === "validating" && s.n === 2;

        return (
          <div key={s.n} className={`flex items-center min-w-0 ${i < BULK_STEPS.length - 1 ? "flex-1" : ""}`}>
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                className={`size-7 rounded-full grid place-items-center text-xs font-mono font-medium transition-colors ${
                  stepDone || stepActive || validating
                    ? "bg-ai text-ai-foreground border border-ai"
                    : "bg-muted border border-border text-muted-foreground"
                }`}
              >
                {stepDone ? (
                  <Check className="size-3.5" strokeWidth={2.5} />
                ) : validating ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  s.n
                )}
              </div>
              <span
                className={`text-xs whitespace-nowrap ${
                  stepDone || stepActive || validating
                    ? "font-medium text-foreground"
                    : "font-normal text-muted-foreground"
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < BULK_STEPS.length - 1 && (
              <div className="mx-3 h-0.5 flex-1 min-w-6 bg-border overflow-hidden">
                <div
                  className={`h-full bg-ai transition-all duration-700 ${
                    step === "result" ? "w-full" : step === "validating" ? "w-1/2" : "w-0"
                  }`}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function BulkMappingFlow({
  knownTemplates,
  knownLobs,
  lobNames,
  onClose,
  onApplied,
  holdValidating = false,
}: Props) {
  const navigate = useNavigate();
  const preview = useMappingPreviewState();
  const bulkPreview = previewBulkMode(preview);
  const [step, setStep] = useState<Step>(holdValidating ? "validating" : "upload");
  const [result, setResult] = useState<BulkValidationResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedLobId, setSelectedLobId] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [appliedCount, setAppliedCount] = useState(0);
  const [successOpen, setSuccessOpen] = useState(false);
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false);
  const [nextStages, setNextStages] = useState<SubmissionNextStageBreakdown | null>(null);
  const [applying, setApplying] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const validateRunId = useRef(0);
  const prevBulkPreview = useRef(bulkPreview);

  useEffect(() => {
    if (holdValidating) return;
    const prev = prevBulkPreview.current;
    prevBulkPreview.current = bulkPreview;

    if (bulkPreview === "default") {
      // Reset only when leaving a preview demo — don't interrupt a live upload.
      if (prev !== "default") {
        setUploadError(null);
        setSelectedFile(null);
        setResult(null);
        setStep("upload");
      }
      return;
    }
    if (bulkPreview === "upload-error-format") {
      setStep("upload");
      setResult(null);
      setSelectedFile(null);
      setUploadError("CSV format only. Download eligible templates and try again.");
      return;
    }
    if (bulkPreview === "upload-error-size") {
      setStep("upload");
      setResult(null);
      setSelectedFile(null);
      setUploadError("File is larger than 2 MB. Compress or split the CSV and try again.");
      return;
    }
    if (bulkPreview === "upload-error-parse") {
      setStep("upload");
      setResult(null);
      setSelectedFile(null);
      setUploadError("We couldn’t read this CSV. Check the header row and try again.");
      return;
    }
    const demo = demoBulkResult(bulkPreview, [...knownTemplates], [...knownLobs]);
    setUploadError(null);
    setResult(demo);
    setStep("result");
  }, [bulkPreview, holdValidating]); // eslint-disable-line react-hooks/exhaustive-deps

  const cancelValidation = useCallback(() => {
    if (holdValidating) return;
    validateRunId.current += 1;
    setStep("upload");
  }, [holdValidating]);

  const processFile = useCallback(
    async (file: File | null | undefined) => {
      if (!file) {
        setUploadError("Choose a CSV file before submitting.");
        return;
      }
      setUploadError(null);
      if (!selectedLobId) {
        setUploadError("Select a line of business before uploading.");
        return;
      }
      if (!agreed) {
        setUploadError("Sign the undertaking before uploading.");
        return;
      }
      if (!file.name.toLowerCase().endsWith(".csv")) {
        setUploadError("CSV format only. Download eligible templates and try again.");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        setUploadError("File is larger than 2 MB. Compress or split the CSV and try again.");
        return;
      }
      const runId = ++validateRunId.current;
      setStep("validating");
      try {
        const text = await file.text();
        await new Promise((r) => setTimeout(r, 10_000));
        if (holdValidating || runId !== validateRunId.current) return;
        const parsed = parseAndValidateBulkCsv(text, file.name, knownTemplates, knownLobs);
        if (runId !== validateRunId.current) return;
        if (!parsed.ok) {
          setUploadError(parsed.message);
          setStep("upload");
          return;
        }
        setResult(parsed.result);
        setStep("result");
      } catch {
        if (runId !== validateRunId.current) return;
        setUploadError("We couldn’t read this CSV. Check the file and try again.");
        setStep("upload");
      }
    },
    [agreed, holdValidating, knownLobs, knownTemplates, selectedLobId],
  );

  const duplicateCount = useMemo(() => {
    if (!result) return 0;
    return result.errorsByType.find((e) => e.type === "duplicate_template")?.count ?? 0;
  }, [result]);

  const validTemplatePreview = useMemo(() => {
    if (!result) return [];
    return result.valid.slice(0, 5);
  }, [result]);

  const proceed = async () => {
    if (!result || result.valid.length === 0 || applying) return;
    setApplying(true);
    await new Promise((r) => setTimeout(r, 600));
    const n = onApplied(result.valid);
    const applied = typeof n === "number" ? n : result.valid.length;
    recordBulkUpload({
      fileName: result.fileName,
      lob: selectedLobId
        ? lobNames[selectedLobId] ?? selectedLobId
        : lobNames[result.valid[0]?.lob_id ?? ""] ?? result.valid[0]?.lob_id ?? "—",
      submitted: result.totalRows,
      processed: result.valid.length,
      failed: result.errors.length,
    });
    submitForRegulatorApproval("bulk");
    const ids = new Set(result.valid.map((r) => r.template_id));
    const submitted = getMappingSnapshot().templates.filter((t) => ids.has(t.id));
    setNextStages(computeSubmissionNextStages(submitted));
    setAppliedCount(applied);
    setApplying(false);
    setSendConfirmOpen(false);
    setSuccessOpen(true);
  };

  const resetUpload = () => {
    setResult(null);
    setUploadError(null);
    setSelectedFile(null);
    setStep("upload");
    if (inputRef.current) inputRef.current.value = "";
  };

  const acceptFile = (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSelectedFile(null);
      setUploadError("CSV format only. Download eligible templates and try again.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSelectedFile(null);
      setUploadError("File is larger than 2 MB. Compress or split the CSV and try again.");
      return;
    }
    setSelectedFile(file);
  };

  const submitUpload = () => {
    if (!selectedLobId) {
      setUploadError("Select a line of business before uploading.");
      return;
    }
    if (!selectedFile) {
      setUploadError("Choose a CSV file before submitting.");
      return;
    }
    if (!agreed) {
      setUploadError("Sign the undertaking before uploading.");
      return;
    }
    void processFile(selectedFile);
  };

  const lobOptions = useMemo(
    () =>
      Object.entries(lobNames)
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [lobNames],
  );

  const eligibleTemplates = useMemo(() => {
    return getMappingSnapshot().templates.filter(
      (t) => isShownInInventory(t) && needsMapping(t),
    );
  }, [step, result]); // refresh when leaving/returning to upload

  const checklistItems = useMemo(() => {
    return [
      {
        title: "Select LOB",
        hint: "Choose the LOB these templates should map to.",
        done: Boolean(selectedLobId),
      },
      {
        title: "Upload file",
        hint: "Add your CSV with template-to-LOB mappings.",
        done: Boolean(selectedFile),
      },
      {
        title: "Sign undertaking",
        hint: "Confirm the mappings are accurate and ready to validate.",
        done: agreed,
      },
    ];
  }, [agreed, selectedFile, selectedLobId]);

  const checklistProgress = useMemo(() => {
    const doneCount = checklistItems.filter((i) => i.done).length;
    return Math.round((doneCount / checklistItems.length) * 100);
  }, [checklistItems]);

  const readyToUpload = Boolean(selectedLobId) && agreed && Boolean(selectedFile);

  function downloadEligibleTemplates() {
    if (!selectedLobId) {
      setUploadError("Select a line of business before downloading.");
      return;
    }
    setUploadError(null);
    const csv = eligibleTemplatesBulkCsv(eligibleTemplates, selectedLobId);
    downloadTextFile("eligible-templates-mapping.csv", csv);
  }

  const isResult = step === "result" && result;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to Template Mapping"
              className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
            >
              <ArrowLeft className="size-4" />
            </button>
            <h1 className="text-[30px] font-semibold tracking-tight text-foreground leading-tight">
              {isResult ? "Validation result" : "Bulk upload mapping"}
            </h1>
          </div>
        </div>
        <Link
          to="/template-mapping/upload-history"
          title="Upload history"
          aria-label="Upload history"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-card hover:bg-muted hover:text-foreground transition"
        >
          <History className="size-4" />
        </Link>
      </div>

      <BulkStepIndicator step={step} />

      {step === "upload" && (
        <div className="grid grid-cols-1 gap-5 items-start lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 rounded-2xl border border-transparent bg-gradient-to-b from-[#fbfcff] to-[#f8fbff] px-[27px] py-[21px] shadow-[0px_2px_12px_rgba(37,99,235,0.14)]">
            <div>
              <h2 className="text-[16.5px] font-semibold tracking-[-0.2px] text-[#0b1a33]">
                Upload your mapping file
              </h2>
              <p className="mt-1 max-w-[28rem] text-[12.5px] leading-normal text-[#5c6781]">
                Map promotional templates to a LOB in bulk. We validate every row before any
                mappings are applied.
              </p>
            </div>

            <div className="mt-5">
              <label
                htmlFor="bulk-lob-select"
                className="text-[12px] font-semibold text-[#0b1a33]"
              >
                Line of business <span className="text-[#ef4444]">*</span>
              </label>
              <Select
                value={selectedLobId || undefined}
                onValueChange={(value) => {
                  setSelectedLobId(value);
                  setUploadError(null);
                }}
              >
                <SelectTrigger
                  id="bulk-lob-select"
                  className="mt-2 h-10 rounded-[11px] border-[#d7deea] bg-white text-[13px] text-[#0b1a33] shadow-none focus:ring-[#2563eb]/25"
                >
                  <SelectValue placeholder="Select line of business" />
                </SelectTrigger>
                <SelectContent>
                  {lobOptions.map((lob) => (
                    <SelectItem key={lob.id} value={lob.id}>
                      {lob.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="mt-5">
              <label className="text-[12px] font-semibold text-[#0b1a33]">
                Mapping file <span className="text-[#ef4444]">*</span>
              </label>
              <div
                role="button"
                tabIndex={0}
                aria-label="Choose CSV file"
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  inputRef.current?.click();
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  acceptFile(e.dataTransfer.files?.[0]);
                }}
                className={`mt-2 flex cursor-pointer flex-col items-center rounded-[14px] border border-dashed bg-[#f8faff] px-[21px] pb-7 pt-6 transition-colors ${
                  dragOver ? "border-[#2563eb] bg-[#eff6ff]" : "border-[#93c5fd]"
                }`}
              >
                <div className="grid size-14 place-items-center rounded-full border border-[#bfdbfe] bg-white text-[#2563eb]">
                  {selectedFile ? (
                    <FileSpreadsheet className="size-6" />
                  ) : (
                    <Upload className="size-6" />
                  )}
                </div>
                {selectedFile ? (
                  <>
                    <p className="mt-3 text-center text-[13px] font-semibold text-[#0b1a33]">
                      {selectedFile.name}
                    </p>
                    <p className="mt-1 text-center text-[11px] text-[#5c6781]">
                      Click or drop another file to replace
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-center text-[13px] font-semibold text-[#0b1a33]">
                      Drop your CSV here, or browse from your computer
                    </p>
                    <p className="mt-1 text-center text-[11px] text-[#5c6781]">
                      One file per upload · CSV only · Up to 2 MB
                    </p>
                  </>
                )}
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    acceptFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-2.5">
              <Checkbox
                checked={agreed}
                onCheckedChange={(value) => {
                  setAgreed(value === true);
                  setUploadError(null);
                }}
                className="mt-0.5 border-[#93c5fd] data-[state=checked]:border-[#2563eb] data-[state=checked]:bg-[#2563eb]"
                aria-label="Sign mapping undertaking"
              />
              <span className="text-[12.5px] leading-snug text-[#3d4a63]">
                I sign this undertaking confirming the CSV has accurate template-to-LOB
                mappings ready for validation and approval.
              </span>
            </label>

            {uploadError && (
              <div className="mt-4 rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive">
                {uploadError}
              </div>
            )}

            <div className="mt-5">
              <button
                type="button"
                onClick={submitUpload}
                aria-disabled={!readyToUpload}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-[11px] bg-[#2563eb] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1d4ed8] ${
                  readyToUpload ? "" : "opacity-40"
                }`}
              >
                Submit for validation
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </div>

          <aside className="min-w-0 space-y-[15px]">
            <div className="rounded-[10px] border border-[#e4e8f0] bg-gradient-to-b from-[#f4f6fa] from-[0%] to-white to-[42%] px-[15px] pb-7 pt-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[1px] text-[#8590a8]">
                Upload checklist
              </p>
              <p
                className={`mt-2 text-base font-semibold ${
                  checklistProgress > 0 ? "text-[#2563eb]" : "text-[#94a3b8]"
                }`}
              >
                {checklistProgress}%
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e2e3e6]">
                <div
                  className={`h-full rounded-full transition-all ${
                    checklistProgress > 0 ? "bg-[#2563eb]" : "bg-[#94a3b8]"
                  }`}
                  style={{ width: `${checklistProgress}%` }}
                />
              </div>
              <p
                className={`mt-3 text-xs font-semibold ${
                  readyToUpload ? "text-[#16a34a]" : "text-[#94a3b8]"
                }`}
              >
                {readyToUpload ? "Ready to upload" : "What's pending?"}
              </p>
              <ul className="mt-1.5 space-y-1.5">
                {checklistItems.map((item) => (
                  <li key={item.title} className="flex items-start gap-2">
                    {item.done ? (
                      <CheckCircle2
                        className="mt-0.5 size-[15px] text-[#16a34a]"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <Circle className="mt-0.5 size-[15px] text-[#cbd5e1]" strokeWidth={1.5} />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium ${
                          item.done ? "text-[#0b1a33]" : "text-[#94a3b8]"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#8590a8]">{item.hint}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#e6eaf2] bg-white p-[21px] shadow-[0_1px_2px_rgba(11,26,51,0.05)]">
              <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#8590a8]">
                Eligible templates
              </p>
              <p className="mt-2 text-[12.5px] leading-snug text-[#5c6781]">
                These are all unmapped templates, pre-filled with your selected LOB. Edit the
                CSV, then upload it here.
              </p>
              <button
                type="button"
                onClick={downloadEligibleTemplates}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[11px] border border-[#bfdbfe] bg-[#fcfdff] px-3 py-2.5 text-[12px] font-semibold text-[#1d4ed8] transition hover:bg-[#f0f5ff]"
              >
                <img src={downloadIcon} alt="" className="size-3.5" />
                Download all eligible templates
              </button>
            </div>
          </aside>
        </div>
      )}

      {step === "validating" && (
        <BulkValidatingPanel onCancel={cancelValidation} />
      )}

      {isResult && (
        <div className="space-y-5 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
          <section
            className="rounded-[10px] border border-[#dfe5ed] bg-white px-[21px] py-[17px] shadow-[0px_1px_1px_rgba(15,23,42,0.04),0px_1px_1.5px_rgba(15,23,42,0.06)]"
            aria-label="Validation summary"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex rounded-full bg-[#eef4ff] px-2.5 py-0.5 text-[11px] font-medium text-[#2563eb]">
                {result.fileName}
              </span>
              <span className="text-[11.5px] text-[#596475]">
                <span className="text-[15px] font-bold tabular-nums tracking-tight text-[#061027]">
                  {result.totalRows.toLocaleString("en-IN")}
                </span>{" "}
                Total
              </span>
            </div>
            <div
              className="mt-2 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full"
              role="img"
              aria-label={`${result.valid.length.toLocaleString("en-IN")} valid, ${result.errors.length.toLocaleString("en-IN")} errors, ${duplicateCount.toLocaleString("en-IN")} duplicates`}
            >
              {result.valid.length > 0 && (
                <div
                  className="h-full min-w-0 rounded-full bg-[#108846] transition-[flex-grow] duration-300"
                  style={{ flex: result.valid.length }}
                />
              )}
              {result.errors.length > 0 && (
                <div
                  className="h-full min-w-0 rounded-full bg-[#df2225] transition-[flex-grow] duration-300"
                  style={{ flex: result.errors.length }}
                />
              )}
              {result.totalRows === 0 && (
                <div className="h-full w-full rounded-full bg-muted" />
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="size-2 shrink-0 rounded-[4px] bg-[#108846]" />
                <span className="text-[13px] font-bold tabular-nums text-[#061027]">
                  {result.valid.length.toLocaleString("en-IN")}
                </span>
                <span className="text-[11.5px] text-[#596475]">Valid & ready</span>
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="size-2 shrink-0 rounded-[4px] bg-[#df2225]" />
                <span className="text-[13px] font-bold tabular-nums text-[#061027]">
                  {result.errors.length.toLocaleString("en-IN")}
                </span>
                <span className="text-[11.5px] text-[#596475]">Errors to resolve</span>
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="size-2 shrink-0 rounded-[4px] bg-[#cd8800]" />
                <span className="text-[13px] font-bold tabular-nums text-[#061027]">
                  {duplicateCount.toLocaleString("en-IN")}
                </span>
                <span className="text-[11.5px] text-[#596475]">Duplicate records</span>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="rounded-[10px] border border-[#dfe5ed] bg-white p-[25px] min-h-[283px]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-semibold text-[#061027]">Errors by type</div>
                  <div className="text-xs text-[#596475] mt-0.5">
                    {result.errors.length} rows affected
                  </div>
                </div>
                <button
                  type="button"
                  disabled={result.errors.length === 0}
                  onClick={() =>
                    downloadTextFile(
                      result.fileName.replace(/\.csv$/i, "") + "-errors.csv",
                      errorsToCsv(result.errors),
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#596475] hover:text-[#061027] disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Download className="size-3.5" /> Download
                </button>
              </div>
              {result.errorsByType.length === 0 ? (
                <div className="mt-6 flex items-center gap-2 text-sm text-[#108846] rounded-[10px] bg-[rgba(215,249,222,0.5)] px-3 py-3">
                  <CheckCircle2 className="size-4 shrink-0" /> No errors — all rows are ready.
                </div>
              ) : (
                <ul className="mt-5 max-h-56 overflow-auto pr-1">
                  {result.errorsByType.map((e) => (
                    <li
                      key={e.type}
                      className="flex h-10 items-center gap-3 border-b border-[#eef1f6] last:border-b-0"
                    >
                      <div className="grid size-7 shrink-0 place-items-center rounded-md bg-destructive/10 text-destructive">
                        <XCircle className="size-3.5" aria-hidden />
                      </div>
                      <div
                        className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[#0b1a33]"
                        title={e.label}
                      >
                        {e.label}
                      </div>
                      <div className="shrink-0 font-mono text-[13px] font-medium tabular-nums text-[#0b1a33]">
                        {e.count.toLocaleString("en-IN")}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[10px] border border-[#dfe5ed] bg-white p-[25px] min-h-[283px]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-semibold text-[#061027]">Valid rows</div>
                  <div className="text-xs text-[#596475] mt-0.5">
                    {result.valid.length.toLocaleString("en-IN")} rows ready
                  </div>
                </div>
                <button
                  type="button"
                  disabled={result.valid.length === 0}
                  onClick={() =>
                    downloadTextFile(
                      result.fileName.replace(/\.csv$/i, "") + "-valid.csv",
                      validRowsToCsv(result.valid),
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#596475] hover:text-[#061027] disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Download className="size-3.5" /> Download
                </button>
              </div>
              {result.valid.length === 0 ? (
                <div className="mt-6 text-sm text-muted-foreground rounded-lg bg-muted/50 px-3 py-3">
                  Fix errors and re-upload to continue.
                </div>
              ) : (
                <ul className="mt-5 max-h-56 overflow-auto pr-1">
                  {validTemplatePreview.map((row) => (
                    <li
                      key={`${row.line}-${row.template_id}`}
                      className="flex h-10 items-center gap-3 border-b border-[#eef1f6] last:border-b-0"
                    >
                      <div className="grid size-7 shrink-0 place-items-center rounded-md bg-[rgba(16,136,70,0.1)] text-[#108846]">
                        <CheckCircle2 className="size-3.5" aria-hidden />
                      </div>
                      <div
                        className="min-w-0 flex-1 truncate font-mono text-[12.5px] font-medium text-[#0b1a33]"
                        title={row.template_id}
                      >
                        {row.template_id}
                      </div>
                    </li>
                  ))}
                  {result.valid.length > 5 ? (
                    <li className="flex h-10 items-center text-[12px] text-[#596475]">
                      +{(result.valid.length - 5).toLocaleString("en-IN")} more
                    </li>
                  ) : null}
                </ul>
              )}
            </section>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
            <button
              type="button"
              onClick={resetUpload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe5ed] bg-white px-[17px] py-[11px] text-[13px] font-medium text-[#061027] hover:bg-muted transition"
            >
              <ArrowLeft className="size-3.5" /> Re-upload file
            </button>
            <button
              type="button"
              disabled={result.valid.length === 0 || applying}
              onClick={() => setSendConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] text-[#f7fafd] px-5 py-2.5 text-[13px] font-medium hover:opacity-95 transition disabled:opacity-40 disabled:pointer-events-none"
            >
              {applying ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Submitting…
                </>
              ) : (
                <>
                  Submit for approval <ArrowRight className="size-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <SendForApprovalDialog
        open={sendConfirmOpen}
        onOpenChange={setSendConfirmOpen}
        count={result?.valid.length ?? 0}
        confirming={applying}
        description="Valid mappings from this upload will be sent for approval. Check their status on the LOB-Promo Template Mapping page."
        onConfirm={() => void proceed()}
      />

      <SubmittedForApprovalDialog
        open={successOpen}
        onOpenChange={(open) => {
          setSuccessOpen(open);
          if (!open) onClose();
        }}
        count={appliedCount}
        nextStages={nextStages}
        onViewPending={() => {
          onClose();
          void navigate({ to: "/template-mapping", search: { tab: "pending" } });
        }}
        onBackToDashboard={() => {
          onClose();
          void navigate({ to: "/template-mapping", search: { tab: "mapped" } });
        }}
      />
    </div>
  );
}

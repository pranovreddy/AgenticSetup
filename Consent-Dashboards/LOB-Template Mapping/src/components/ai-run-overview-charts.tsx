import { ChevronDown } from "lucide-react";

export const AI_RUN_OVERVIEW_TOOLBAR_ID = "ai-run-overview-toolbar";

function fmt(n: number) {
  return Math.round(n).toLocaleString("en-IN");
}

function classNames(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Overview = {
  scanned: number;
  suggested: number;
  highConfidence: number;
  lowConfidence: number;
  unsuggested: number;
};

function ScanDonut({
  suggested,
  unsuggested,
  size = 72,
}: {
  suggested: number;
  unsuggested: number;
  size?: number;
}) {
  const total = suggested + unsuggested;
  const suggestedPct = total > 0 ? Math.round((suggested / total) * 100) : 0;
  const r = 30;
  const stroke = 10;
  const c = 2 * Math.PI * r;
  const suggestedLen = total > 0 ? (suggested / total) * c : 0;
  const unsuggestedLen = total > 0 ? (unsuggested / total) * c : 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        aria-hidden
        className="-rotate-90 absolute inset-0"
      >
        <circle cx="36" cy="36" r={r} fill="none" stroke="#e8eef8" strokeWidth={stroke} />
        {suggested > 0 && (
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#1E3A8A"
            strokeWidth={stroke}
            strokeDasharray={`${suggestedLen} ${c - suggestedLen}`}
            strokeDashoffset={0}
            strokeLinecap="butt"
          />
        )}
        {unsuggested > 0 && (
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#93C5FD"
            strokeWidth={stroke}
            strokeDasharray={`${unsuggestedLen} ${c - unsuggestedLen}`}
            strokeDashoffset={-suggestedLen}
            strokeLinecap="butt"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-1 text-center leading-none">
        <span className="text-[15px] font-bold tabular-nums tracking-tight text-foreground">
          {suggestedPct}%
        </span>
        <span className="mt-0.5 max-w-full truncate text-[7px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Suggested
        </span>
      </div>
    </div>
  );
}

const GRADIENT_STYLE = {
  backgroundImage: "linear-gradient(162deg, rgb(37, 99, 235) 0%, rgb(30, 58, 138) 100%)",
} as const;

function AiRunSummaryCard({
  overview,
  activeDrill,
  onOpenDrill,
}: {
  overview: Overview;
  activeDrill: "suggestions" | "unsuggested" | null;
  onOpenDrill: (next: "suggestions" | "unsuggested") => void;
}) {
  const suggestedSelected = activeDrill === "suggestions";
  const unsuggestedSelected = activeDrill === "unsuggested";
  const suggestedPct =
    overview.scanned > 0 ? Math.round((overview.suggested / overview.scanned) * 100) : 0;
  const unsuggestedPct =
    overview.scanned > 0 ? Math.round((overview.unsuggested / overview.scanned) * 100) : 0;

  return (
    <div className="overflow-hidden rounded-[18px] border border-[#dfe5ed] bg-white shadow-[0px_1px_2px_0px_rgba(15,23,42,0.04),0px_1px_3px_0px_rgba(15,23,42,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] px-4 py-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#596475]">
          Mapping overview
        </div>
        <div
          id={AI_RUN_OVERVIEW_TOOLBAR_ID}
          className="flex min-w-0 flex-nowrap items-center justify-end gap-2.5"
        />
      </div>

      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-stretch">
        {/* Total + donut */}
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] border border-[#dbeafe] bg-[#f8fbff] p-[13px]">
          <ScanDonut
            suggested={overview.suggested}
            unsuggested={overview.unsuggested}
            size={72}
          />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#596475]">
              Total scanned
            </p>
            <p className="mt-1 inline-flex items-baseline gap-1.5 text-[22px] font-semibold leading-none tabular-nums text-[#061027]">
              {fmt(overview.scanned)}
              <span className="text-[12px] font-semibold text-[#596475]">templates</span>
            </p>
          </div>
        </div>

        {/* Suggested with high / need review divided */}
        <button
          type="button"
          onClick={() => onOpenDrill("suggestions")}
          aria-expanded={suggestedSelected}
          className={classNames(
            "group flex min-w-0 flex-[1.4] flex-col gap-2 rounded-[14px] p-[13px] text-left transition",
            suggestedSelected
              ? "shadow-[0px_10px_30px_-10px_rgba(37,99,235,0.35)]"
              : "border border-[#dbeafe] bg-white hover:bg-[#f8fbff]",
          )}
          style={suggestedSelected ? GRADIENT_STYLE : undefined}
        >
          <div>
            <p
              className={classNames(
                "text-[11px] font-bold uppercase tracking-[0.12em]",
                suggestedSelected ? "text-white/75" : "text-[#596475]",
              )}
            >
              Suggested
            </p>
            <p
              className={classNames(
                "mt-1 inline-flex items-baseline gap-2 text-[22px] font-semibold leading-none tabular-nums",
                suggestedSelected ? "text-white" : "text-[#061027]",
              )}
            >
              {fmt(overview.suggested)}
              <span
                className={classNames(
                  "text-[12px] font-semibold",
                  suggestedSelected ? "text-white/70" : "text-[#596475]",
                )}
              >
                {suggestedPct}%
              </span>
            </p>
          </div>
          <div
            className="space-y-1.5"
            role="img"
            aria-label={`${fmt(overview.highConfidence)} high confidence, ${fmt(overview.lowConfidence)} need review`}
          >
            <div
              className={classNames(
                "flex h-2 w-full overflow-hidden rounded-full",
                suggestedSelected ? "bg-white/20" : "bg-[#e7edf7]",
              )}
            >
              {overview.highConfidence > 0 && (
                <div
                  className={classNames(
                    "h-full",
                    suggestedSelected ? "bg-[#93C5FD]" : "bg-[#2563EB]",
                  )}
                  style={{
                    flex: overview.highConfidence,
                    minWidth: overview.suggested > 0 ? 4 : undefined,
                  }}
                />
              )}
              {overview.highConfidence > 0 && overview.lowConfidence > 0 && (
                <div
                  className={classNames(
                    "w-px shrink-0 self-stretch",
                    suggestedSelected ? "bg-white/40" : "bg-white",
                  )}
                  aria-hidden
                />
              )}
              {overview.lowConfidence > 0 && (
                <div
                  className={classNames(
                    "h-full",
                    suggestedSelected ? "bg-white/55" : "bg-[#BFDBFE]",
                  )}
                  style={{
                    flex: overview.lowConfidence,
                    minWidth: overview.suggested > 0 ? 4 : undefined,
                  }}
                />
              )}
              {overview.suggested === 0 && (
                <div
                  className={classNames(
                    "h-full w-full",
                    suggestedSelected ? "bg-white/20" : "bg-[#e7edf7]",
                  )}
                />
              )}
            </div>
            <div
              className={classNames(
                "flex items-center justify-between gap-2 text-[10px]",
                suggestedSelected ? "text-white/75" : "text-[#596475]",
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span
                  className={classNames(
                    "size-1.5 shrink-0 rounded-full",
                    suggestedSelected ? "bg-[#93C5FD]" : "bg-[#2563EB]",
                  )}
                  aria-hidden
                />
                <span
                  className={classNames(
                    "tabular-nums font-semibold",
                    suggestedSelected ? "text-white" : "text-[#061027]",
                  )}
                >
                  {fmt(overview.highConfidence)}
                </span>{" "}
                high conf.
              </span>
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span
                  className={classNames(
                    "size-1.5 shrink-0 rounded-full",
                    suggestedSelected ? "bg-white/55" : "bg-[#BFDBFE]",
                  )}
                  aria-hidden
                />
                <span
                  className={classNames(
                    "tabular-nums font-semibold",
                    suggestedSelected ? "text-white" : "text-[#061027]",
                  )}
                >
                  {fmt(overview.lowConfidence)}
                </span>{" "}
                need review
              </span>
            </div>
          </div>
          <span
            className={classNames(
              "mt-auto inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] transition",
              suggestedSelected ? "text-white/90" : "text-ai",
            )}
          >
            {suggestedSelected ? "Hide suggestions" : "Review suggestions"}
            <ChevronDown
              className={classNames("size-3 transition", suggestedSelected && "rotate-180")}
            />
          </span>
        </button>

        {/* Unsuggested — far right */}
        <button
          type="button"
          onClick={() => onOpenDrill("unsuggested")}
          aria-expanded={unsuggestedSelected}
          className={classNames(
            "group flex min-w-0 flex-1 flex-col gap-2 rounded-[14px] p-[13px] text-left transition",
            unsuggestedSelected
              ? "shadow-[0px_10px_30px_-10px_rgba(37,99,235,0.35)]"
              : "border border-[#dbeafe] bg-white hover:bg-[#f8fbff]",
          )}
          style={unsuggestedSelected ? GRADIENT_STYLE : undefined}
        >
          <div>
            <p
              className={classNames(
                "text-[11px] font-bold uppercase tracking-[0.12em]",
                unsuggestedSelected ? "text-white/75" : "text-[#596475]",
              )}
            >
              Unsuggested
            </p>
            <p
              className={classNames(
                "mt-1 inline-flex items-baseline gap-2 text-[22px] font-semibold leading-none tabular-nums",
                unsuggestedSelected ? "text-white" : "text-[#061027]",
              )}
            >
              {fmt(overview.unsuggested)}
              <span
                className={classNames(
                  "text-[12px] font-semibold",
                  unsuggestedSelected ? "text-white/70" : "text-[#596475]",
                )}
              >
                {unsuggestedPct}%
              </span>
            </p>
          </div>
          <p
            className={classNames(
              "text-xs leading-snug",
              unsuggestedSelected ? "text-white/75" : "text-[#596475]",
            )}
          >
            Manual LOB assignment
          </p>
          <span
            className={classNames(
              "mt-auto inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] transition",
              unsuggestedSelected ? "text-white/90" : "text-ai",
            )}
          >
            {unsuggestedSelected ? "Hide unsuggested list" : "View unsuggested list"}
            <ChevronDown
              className={classNames("size-3 transition", unsuggestedSelected && "rotate-180")}
            />
          </span>
        </button>
      </div>
    </div>
  );
}

export function AiRunOverviewCharts({
  overview,
  activeDrill,
  onOpenDrill,
}: {
  overview: Overview;
  activeDrill: "suggestions" | "unsuggested" | null;
  onOpenDrill: (next: "suggestions" | "unsuggested") => void;
}) {
  return (
    <section className="mt-5" aria-label="Mapping overview">
      <AiRunSummaryCard
        overview={overview}
        activeDrill={activeDrill}
        onOpenDrill={onOpenDrill}
      />
    </section>
  );
}

export type { Overview as AiRunOverviewStats };

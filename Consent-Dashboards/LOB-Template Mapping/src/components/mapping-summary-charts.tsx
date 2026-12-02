import {
  LOB_CATALOG,
  isLobDeactivated,
  isShownInInventory,
  useMappingStore,
  templateTabCounts,
  type TemplateListTab,
} from "@/lib/template-mapping-store";
import {
  previewHidesUnmapped,
  useMappingPreviewState,
} from "@/lib/mapping-preview-store";

const LOB_STATUS = {
  pending: "#2563EB",
  approved: "#93C5FD",
  rejected: "#BFDBFE",
} as const;

export type SummaryStatusFilter = TemplateListTab | "all";

function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

function TemplateSummaryCard({
  unmapped,
  mapped,
  pending,
  rejected,
  total,
  onStatusFilter,
}: {
  unmapped: number;
  mapped: number;
  pending: number;
  rejected: number;
  total: number;
  onStatusFilter?: (status: SummaryStatusFilter) => void;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-[18px] border border-[#dfe5ed] bg-white shadow-[0px_1px_2px_0px_rgba(15,23,42,0.04),0px_1px_3px_0px_rgba(15,23,42,0.06)]">
      <div className="px-4 pt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#596475]">
        Templates summary
      </div>

      <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
        <button
          type="button"
          onClick={() => onStatusFilter?.("unmapped")}
          className="relative flex flex-col rounded-[18px] px-4 py-3 text-left shadow-[0px_10px_30px_-10px_rgba(37,99,235,0.35)] transition hover:opacity-95"
          style={{
            backgroundImage:
              "linear-gradient(162deg, rgb(37, 99, 235) 0%, rgb(30, 58, 138) 100%)",
          }}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/75">
              No mapping
            </p>
            <p className="mt-1 text-[36px] font-semibold leading-none tabular-nums text-white">
              {fmt(unmapped)}
            </p>
          </div>
        </button>

        <div className="flex gap-2">
          {(
            [
              {
                status: "all" as const,
                label: "Total",
                value: total,
                dot: null as string | null,
              },
              {
                status: "mapped" as const,
                label: "Mapped",
                value: mapped,
                dot: LOB_STATUS.approved,
              },
              {
                status: "pending" as const,
                label: "Pending",
                value: pending,
                dot: LOB_STATUS.pending,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onStatusFilter?.(item.status)}
              className="flex min-w-0 flex-1 flex-col gap-1 rounded-[14px] border border-[#dbeafe] bg-white p-[13px] text-left transition hover:bg-[#f8fbff]"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#596475]">
                {item.dot ? (
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: item.dot }}
                    aria-hidden
                  />
                ) : null}
                {item.label}
              </span>
              <span className="text-[18px] font-semibold leading-none tabular-nums text-[#061027]">
                {fmt(item.value)}
              </span>
              <span className="text-xs text-[#596475]">templates</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onStatusFilter?.("rejected")}
        className="flex items-center justify-between gap-3 border-t border-[#dbeafe] bg-[#f8fbff] px-4 py-3 text-left transition hover:bg-[#f1f7ff]"
      >
        <span className="text-sm font-semibold text-[#596475]">Rejected</span>
        <span className="inline-flex items-baseline gap-1.5 text-right">
          <span className="text-sm font-semibold tabular-nums text-[#061027]">
            {fmt(rejected)}
          </span>
          <span className="text-xs text-[#596475]">templates</span>
        </span>
      </button>
    </div>
  );
}

type LobStack = {
  id: string;
  name: string;
  deactivated: boolean;
  pending: number;
  approved: number;
  rejected: number;
};

function shortLobLabel(name: string) {
  const first = name.split(/\s+/)[0] ?? name;
  return first.length > 7 ? `${first.slice(0, 6)}` : first;
}

function LobWiseSplitCard({ rows }: { rows: LobStack[] }) {
  const max = Math.max(
    1,
    ...rows.map((r) => r.pending + r.approved + r.rejected),
  );
  const tickCount = 5;
  const ticks = Array.from({ length: tickCount }, (_, i) =>
    Math.round((max * i) / (tickCount - 1)),
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-[18px] border border-[#dfe5ed] bg-white p-[18px] shadow-[0px_1px_2px_0px_rgba(15,23,42,0.04),0px_1px_3px_0px_rgba(15,23,42,0.06)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#596475]">
          LOB wise split
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#596475]">
          <span className="inline-flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ background: LOB_STATUS.pending }}
              aria-hidden
            />
            Pending Approval
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ background: LOB_STATUS.approved }}
              aria-hidden
            />
            Approved
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ background: LOB_STATUS.rejected }}
              aria-hidden
            />
            Rejected
          </span>
        </div>
      </div>

      <div className="mt-4 min-h-[180px]">
        <div className="relative flex flex-col justify-between gap-8 py-5 pl-1">
          <div
            className="pointer-events-none absolute inset-y-0 left-14 right-0"
            aria-hidden
          >
            {ticks.map((_, i) => (
              <div
                key={i}
                className="absolute top-0 bottom-0 border-l border-dashed border-[#dfe5ed]/70"
                style={{ left: `${(i / (tickCount - 1)) * 100}%` }}
              />
            ))}
          </div>

          {rows.map((row) => {
            const total = row.pending + row.approved + row.rejected;
            const widthPct = Math.max(2, (total / max) * 100);
            const seg = (n: number) => (total > 0 ? (n / total) * 100 : 0);
            return (
              <div key={row.id} className="relative z-[1] flex items-center gap-2.5">
                <div className="w-14 shrink-0 overflow-hidden">
                  <p
                    className="truncate text-[11px] text-[#596475]"
                    title={row.deactivated ? `${row.name} (Deactivated)` : row.name}
                  >
                    {shortLobLabel(row.name)}
                  </p>
                </div>
                <div className="relative flex h-7 min-w-0 flex-1 items-center">
                  <div
                    className="flex h-full overflow-hidden rounded-md"
                    style={{ width: `${widthPct}%` }}
                    role="img"
                    aria-label={`${row.name}: ${fmt(row.pending)} pending, ${fmt(row.approved)} approved, ${fmt(row.rejected)} rejected`}
                  >
                    {row.pending > 0 && (
                      <div
                        className="h-full min-w-[2px]"
                        style={{
                          width: `${seg(row.pending)}%`,
                          background: LOB_STATUS.pending,
                        }}
                      />
                    )}
                    {row.approved > 0 && (
                      <div
                        className="h-full min-w-[2px]"
                        style={{
                          width: `${seg(row.approved)}%`,
                          background: LOB_STATUS.approved,
                        }}
                      />
                    )}
                    {row.rejected > 0 && (
                      <div
                        className="h-full min-w-[2px]"
                        style={{
                          width: `${seg(row.rejected)}%`,
                          background: LOB_STATUS.rejected,
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-between pl-14 text-[11px] tabular-nums text-[#596475]">
          {ticks.map((t) => (
            <span key={t} className="leading-none">
              {fmt(t)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MappingSummaryCharts({
  onStatusFilter,
}: {
  onStatusFilter?: (status: SummaryStatusFilter) => void;
}) {
  const snap = useMappingStore();
  const preview = useMappingPreviewState();
  const inventoryTemplates = snap.templates.filter(isShownInInventory);
  const counts = { ...templateTabCounts(inventoryTemplates) };
  if (previewHidesUnmapped(preview)) counts.unmapped = 0;

  const total =
    counts.unmapped + counts.mapped + counts.pending + counts.rejected;

  const lobRows: LobStack[] = LOB_CATALOG.map((lob) => {
    const rows = inventoryTemplates.filter((t) => t.assignedLobId === lob.id);
    return {
      id: lob.id,
      name: lob.name,
      deactivated: isLobDeactivated(lob),
      pending: rows.filter((t) => t.regulatorStatus === "pending").length,
      approved: rows.filter(
        (t) => t.regulatorStatus === "none" && Boolean(t.assignedLobId),
      ).length,
      rejected: rows.filter((t) => t.regulatorStatus === "rejected").length,
    };
  });

  return (
    <section
      className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
      aria-label="Templates summary"
    >
      <TemplateSummaryCard
        unmapped={counts.unmapped}
        mapped={counts.mapped}
        pending={counts.pending}
        rejected={counts.rejected}
        total={total}
        onStatusFilter={onStatusFilter}
      />
      <LobWiseSplitCard rows={lobRows} />
    </section>
  );
}

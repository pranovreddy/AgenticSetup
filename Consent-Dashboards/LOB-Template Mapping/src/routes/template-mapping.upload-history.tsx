import { createFileRoute, Link } from "@tanstack/react-router";
import { AppSidebar, AppTopbar } from "@/components/app-sidebar";
import {
  DEFAULT_PAGE_SIZE,
  TablePagination,
  paginate,
} from "@/components/table-pagination";
import { downloadTextFile } from "@/lib/bulk-mapping";
import {
  listBulkUploadHistory,
  volumeCsv,
  type BulkUploadHistoryRow,
  type BulkUploadStatus,
} from "@/lib/bulk-upload-history";
import { MappingEmptyState } from "@/components/mapping-empty-state";
import {
  previewHistoryEmpty,
  previewHistoryLoadError,
  useMappingPreviewState,
} from "@/lib/mapping-preview-store";
import { ArrowLeft, Download } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/template-mapping/upload-history")({
  head: () => ({
    meta: [
      { title: "Upload History · WiselyConsent" },
      {
        name: "description",
        content: "Review past bulk upload mapping runs and download volume reports.",
      },
    ],
  }),
  component: UploadHistoryPage,
});

function fmtDate(iso: string) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function fmtVol(n: number) {
  return n.toLocaleString("en-IN");
}

function statusClass(status: BulkUploadStatus) {
  if (status === "completed") return "bg-success-soft text-success";
  if (status === "processing") return "bg-warning-soft text-[oklch(0.45_0.14_75)]";
  return "bg-destructive/10 text-destructive";
}

function statusLabel(status: BulkUploadStatus) {
  if (status === "completed") return "Completed";
  if (status === "processing") return "Processing";
  return "Failed";
}

function VolumeLink({
  row,
  kind,
  value,
}: {
  row: BulkUploadHistoryRow;
  kind: "submitted" | "processed" | "failed";
  value: number;
}) {
  return (
    <button
      type="button"
      onClick={() =>
        downloadTextFile(
          `upload-${row.id}-${kind}.csv`,
          volumeCsv(row, kind),
        )
      }
      className="inline-flex items-center justify-end gap-1.5 text-[12px] text-foreground hover:text-foreground/80 transition"
    >
      {fmtVol(value)}
      <Download className="size-3.5 shrink-0 opacity-70" />
    </button>
  );
}

function UploadHistoryPage() {
  const preview = useMappingPreviewState();
  const historyEmpty = previewHistoryEmpty(preview);
  const historyError = previewHistoryLoadError(preview);
  const rows = useMemo(() => (historyEmpty || historyError ? [] : listBulkUploadHistory()), [
    historyEmpty,
    historyError,
  ]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { page: safePage, slice } = paginate(rows, page, pageSize);

  return (
    <div className="flex min-h-screen bg-surface text-foreground">
      <AppSidebar />
      <main className="flex-1 min-w-0 relative bg-surface">
        <AppTopbar />
        <div className="relative px-10 pt-6 pb-16 max-w-[1100px]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link
                to="/template-mapping/run"
                search={{ mode: "bulk" }}
                aria-label="Back to Bulk upload"
                className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
              >
                <ArrowLeft className="size-4" />
              </Link>
              <h1 className="text-[30px] font-semibold tracking-tight text-foreground leading-tight">
                Upload History
              </h1>
            </div>
            <p className="text-[13px] text-muted-foreground pl-10">
              Bulk upload mapping runs only · download submitted, processed, and failed volumes
            </p>
          </div>

          <div className="mt-8 rounded-[10px] border border-border bg-card shadow-card overflow-hidden">
            {historyError ? (
              <div className="p-6">
                <MappingEmptyState
                  variant="error"
                  title="Couldn’t load upload history"
                  description="Something went wrong while loading past bulk uploads. Check your connection and try again."
                  action={
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="text-sm font-semibold text-ai hover:underline"
                    >
                      Try again
                    </button>
                  }
                />
              </div>
            ) : historyEmpty || slice.length === 0 ? (
              <div className="p-6">
                <MappingEmptyState
                  variant="empty"
                  title="No bulk uploads yet"
                  description="Completed and failed bulk mapping runs will show up here after you upload a CSV."
                  action={
                    <Link
                      to="/template-mapping/run"
                      search={{ mode: "bulk" }}
                      className="text-sm font-semibold text-ai hover:underline"
                    >
                      Go to bulk upload
                    </Link>
                  }
                />
              </div>
            ) : (
            <div className="overflow-x-auto px-5 pt-2">
              <table className="w-full min-w-[860px] border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-border">
                    {(
                      [
                        "Upload ID",
                        "Upload Date",
                        "Mode",
                        "LOB",
                        "Submitted Volume",
                        "Processed Volume",
                        "Failed Volume",
                        "Status",
                      ] as const
                    ).map((h) => (
                      <th
                        key={h}
                        className="pb-2.5 pr-4 pt-2 text-right text-[12px] font-bold text-muted-foreground whitespace-nowrap last:pr-0"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {slice.map((row) => (
                      <tr key={row.id} className="border-b border-border last:border-b-0">
                        <td className="py-2.5 pr-4 text-right tabular-nums whitespace-nowrap">
                          {row.id}
                        </td>
                        <td className="py-2.5 pr-4 text-right whitespace-nowrap">
                          {fmtDate(row.uploadedAt)}
                        </td>
                        <td className="py-2.5 pr-4 text-right whitespace-nowrap">{row.mode}</td>
                        <td className="py-2.5 pr-4 text-right whitespace-nowrap">{row.lob}</td>
                        <td className="py-2.5 pr-4 text-right">
                          <VolumeLink row={row} kind="submitted" value={row.submitted} />
                        </td>
                        <td className="py-2.5 pr-4 text-right">
                          <VolumeLink row={row} kind="processed" value={row.processed} />
                        </td>
                        <td className="py-2.5 pr-4 text-right">
                          <VolumeLink row={row} kind="failed" value={row.failed} />
                        </td>
                        <td className="py-2.5 text-right">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-[12px] font-semibold ${statusClass(row.status)}`}
                          >
                            {statusLabel(row.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            )}

            {!historyError && !historyEmpty && rows.length > 0 && (
            <div className="border-t border-border bg-surface/50 p-3">
              <TablePagination
                page={safePage}
                pageSize={pageSize}
                total={rows.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                noun="entries"
              />
            </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

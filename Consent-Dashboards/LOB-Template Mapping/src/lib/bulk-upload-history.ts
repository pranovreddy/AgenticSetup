const STORAGE_KEY = "wisely.bulk-upload-history.v3";

export type BulkUploadStatus = "completed" | "processing" | "failed";

export type BulkUploadHistoryRow = {
  id: string;
  uploadedAt: string; // ISO
  mode: "Manual";
  lob: string;
  submitted: number;
  processed: number;
  failed: number;
  status: BulkUploadStatus;
  fileName?: string;
};

const SEED: BulkUploadHistoryRow[] = [
  {
    id: "1234456",
    uploadedAt: "2025-03-04T10:00:00.000Z",
    mode: "Manual",
    lob: "Credit Cards",
    submitted: 1_000_000,
    processed: 800_000,
    failed: 200_000,
    status: "completed",
    fileName: "mappings-batch-a.csv",
  },
  {
    id: "1234455",
    uploadedAt: "2025-03-04T09:30:00.000Z",
    mode: "Manual",
    lob: "Personal Loans",
    submitted: 1_000_000,
    processed: 800_000,
    failed: 200_000,
    status: "processing",
    fileName: "mappings-batch-b.csv",
  },
  {
    id: "1234454",
    uploadedAt: "2025-03-04T09:00:00.000Z",
    mode: "Manual",
    lob: "Home Loans",
    submitted: 1_000_000,
    processed: 800_000,
    failed: 200_000,
    status: "completed",
    fileName: "mappings-batch-c.csv",
  },
  {
    id: "1234453",
    uploadedAt: "2025-03-04T08:30:00.000Z",
    mode: "Manual",
    lob: "Credit Cards",
    submitted: 1_000_000,
    processed: 800_000,
    failed: 200_000,
    status: "failed",
    fileName: "mappings-batch-d.csv",
  },
];

function normalizeRow(row: BulkUploadHistoryRow & { lob?: string }): BulkUploadHistoryRow {
  const raw = row.lob?.trim() || "—";
  // Bulk upload is always one LOB per run — collapse any legacy comma-joined values.
  const lob = raw.includes(",") ? raw.split(",")[0]!.trim() || "—" : raw;
  return {
    ...row,
    lob,
  };
}

function readStore(): BulkUploadHistoryRow[] {
  if (typeof window === "undefined") return SEED;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED));
      return SEED;
    }
    const parsed = JSON.parse(raw) as BulkUploadHistoryRow[];
    return Array.isArray(parsed) ? parsed.map(normalizeRow) : SEED;
  } catch {
    return SEED;
  }
}

function writeStore(rows: BulkUploadHistoryRow[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}

export function listBulkUploadHistory(): BulkUploadHistoryRow[] {
  return readStore().slice().sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export function recordBulkUpload(input: {
  fileName: string;
  lob: string;
  submitted: number;
  processed: number;
  failed: number;
}): BulkUploadHistoryRow {
  const status: BulkUploadStatus =
    input.processed === 0 && input.failed > 0
      ? "failed"
      : input.failed > 0 && input.processed > 0
        ? "completed"
        : input.failed === 0
          ? "completed"
          : "failed";

  const row: BulkUploadHistoryRow = {
    id: String(1_200_000 + Math.floor(Math.random() * 80_000)),
    uploadedAt: new Date().toISOString(),
    mode: "Manual",
    lob: input.lob.trim() || "—",
    submitted: input.submitted,
    processed: input.processed,
    failed: input.failed,
    status,
    fileName: input.fileName,
  };

  const next = [row, ...readStore()];
  writeStore(next);
  return row;
}

export function volumeCsv(
  row: BulkUploadHistoryRow,
  kind: "submitted" | "processed" | "failed",
): string {
  const n =
    kind === "submitted" ? row.submitted : kind === "processed" ? row.processed : row.failed;
  return `upload_id,kind,count\n${row.id},${kind},${n}\n`;
}

export type BulkErrorType =
  | "empty_field"
  | "unknown_template"
  | "unknown_lob"
  | "duplicate_template";

export type BulkRow = {
  line: number;
  template_id: string;
  lob_id: string;
};

export type BulkErrorRow = BulkRow & {
  error: BulkErrorType;
  message: string;
};

export type BulkValidationResult = {
  fileName: string;
  totalRows: number;
  valid: BulkRow[];
  errors: BulkErrorRow[];
  errorsByType: { type: BulkErrorType; label: string; description: string; count: number }[];
};

export const BULK_ERROR_META: Record<
  BulkErrorType,
  { label: string; description: string }
> = {
  empty_field: {
    label: "Empty required field",
    description: "template_id and lob_id are both required",
  },
  unknown_template: {
    label: "Unknown Template ID",
    description: "Template ID is not in your registered templates",
  },
  unknown_lob: {
    label: "Unknown LOB",
    description: "LOB ID is not in your Lines of Business",
  },
  duplicate_template: {
    label: "Duplicate templates",
    description: "Same template listed twice — we keep the first occurrence",
  },
};

export const BULK_TEMPLATE_CSV = `template_id,lob_id
2444449445,LOB-PL-001
3123153233,LOB-HL-002
5828356607,LOB-CC-003
`;

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

export function parseAndValidateBulkCsv(
  text: string,
  fileName: string,
  knownTemplates: Set<string>,
  knownLobs: Set<string>,
): { ok: true; result: BulkValidationResult } | { ok: false; message: string } {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { ok: false, message: "This file is empty. Add a header row and at least one mapping." };
  }

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  if (header.length < 2 || header[0] !== "template_id" || header[1] !== "lob_id") {
    return {
      ok: false,
      message: "CSV must start with columns template_id,lob_id. Download the template and try again.",
    };
  }

  if (lines.length === 1) {
    return { ok: false, message: "No data rows found. Add at least one template_id and lob_id." };
  }

  const valid: BulkRow[] = [];
  const errors: BulkErrorRow[] = [];
  const seen = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const template_id = (cells[0] ?? "").trim();
    const lob_id = (cells[1] ?? "").trim();
    const line = i + 1;
    const row: BulkRow = { line, template_id, lob_id };

    if (!template_id || !lob_id) {
      errors.push({
        ...row,
        error: "empty_field",
        message: BULK_ERROR_META.empty_field.description,
      });
      continue;
    }

    if (seen.has(template_id)) {
      errors.push({
        ...row,
        error: "duplicate_template",
        message: BULK_ERROR_META.duplicate_template.description,
      });
      continue;
    }
    seen.add(template_id);

    if (!knownTemplates.has(template_id)) {
      errors.push({
        ...row,
        error: "unknown_template",
        message: BULK_ERROR_META.unknown_template.description,
      });
      continue;
    }

    if (!knownLobs.has(lob_id)) {
      errors.push({
        ...row,
        error: "unknown_lob",
        message: BULK_ERROR_META.unknown_lob.description,
      });
      continue;
    }

    valid.push(row);
  }

  const counts: Record<BulkErrorType, number> = {
    empty_field: 0,
    unknown_template: 0,
    unknown_lob: 0,
    duplicate_template: 0,
  };
  for (const e of errors) counts[e.error]++;

  const errorsByType = (Object.keys(counts) as BulkErrorType[])
    .filter((t) => counts[t] > 0)
    .map((type) => ({
      type,
      label: BULK_ERROR_META[type].label,
      description: BULK_ERROR_META[type].description,
      count: counts[type],
    }));

  return {
    ok: true,
    result: {
      fileName,
      totalRows: lines.length - 1,
      valid,
      errors,
      errorsByType,
    },
  };
}

export function downloadTextFile(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function errorsToCsv(errors: BulkErrorRow[]): string {
  const rows = [
    ["template_id", "lob_id", "error"].join(","),
    ...errors.map((e) =>
      [e.template_id, e.lob_id, `"${e.message.replace(/"/g, '""')}"`].join(","),
    ),
  ];
  return rows.join("\n") + "\n";
}

export function validRowsToCsv(rows: BulkRow[]): string {
  const lines = [
    ["template_id", "lob_id"].join(","),
    ...rows.map((r) => [r.template_id, r.lob_id].join(",")),
  ];
  return lines.join("\n") + "\n";
}

/** CSV of eligible templates pre-filled with the selected LOB for bulk mapping. */
export function eligibleTemplatesBulkCsv(
  templates: { id: string }[],
  lobId: string,
): string {
  const lines = [
    ["template_id", "lob_id"].join(","),
    ...templates.map((t) => [t.id, lobId].join(",")),
  ];
  return lines.join("\n") + "\n";
}

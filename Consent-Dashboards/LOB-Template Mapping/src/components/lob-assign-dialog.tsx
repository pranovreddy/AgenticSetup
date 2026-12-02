import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LOB_CATALOG, LobDef, TemplateMapping } from "@/lib/template-mapping-store";
import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";

type LobAssignDialogProps = {
  open: boolean;
  template: TemplateMapping | null;
  selectedLobName: string;
  mode: "map" | "edit";
  bulkCount?: number;
  /** Titles shown on hover for bulk selection summary. */
  bulkTemplateNames?: string[];
  /**
   * Primary CTA label.
   * Inventory (outside AI review): "Send for Approval".
   * AI review bulk remap may pass "Change Mapping".
   */
  confirmLabel?: string;
  onOpenChange: (open: boolean) => void;
  onSelectLob: (lobName: string) => void;
  onConfirm: () => void;
};

function classNames(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

function brandInitials(brand: string) {
  return brand
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function brandBadgeStyle(brand: string, lobs: LobDef[]) {
  if (brand.includes("LIFE")) return { background: "var(--destructive)" };
  return { background: lobs[0]?.brandColor ?? "var(--ai)" };
}

function groupByBrand(lobs: LobDef[]) {
  const groups = new Map<string, LobDef[]>();
  for (const lob of lobs) {
    const list = groups.get(lob.brand) ?? [];
    list.push(lob);
    groups.set(lob.brand, list);
  }
  return [...groups.entries()];
}

function LobOption({
  lob,
  selected,
  onSelect,
}: {
  lob: LobDef;
  selected: boolean;
  onSelect: () => void;
}) {
  const deactivated = lob.lifecycleStatus === "deactivated";
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={deactivated}
      className={classNames(
        "w-full flex items-center gap-2.5 pl-4 pr-3 py-2.5 text-left transition",
        deactivated
          ? "cursor-not-allowed opacity-50"
          : selected
            ? "bg-ai-soft/40"
            : "hover:bg-muted/40",
      )}
    >
      <span
        className={classNames(
          "size-4 shrink-0 rounded-full border-2 grid place-items-center transition",
          selected ? "border-ai" : "border-border",
        )}
      >
        {selected && <span className="size-2 rounded-full bg-ai" />}
      </span>
      <span className="min-w-0 flex-1 flex items-center gap-2">
        <span className="text-[13px] font-medium text-foreground leading-snug">{lob.name}</span>
        {deactivated ? (
          <span className="shrink-0 rounded-full border border-border bg-muted/60 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            Deactivated
          </span>
        ) : null}
      </span>
    </button>
  );
}

function LobPickerList({
  brandGroups,
  selectedLobName,
  onSelectLob,
  onPick,
}: {
  brandGroups: [string, LobDef[]][];
  selectedLobName: string;
  onSelectLob: (lobName: string) => void;
  onPick?: () => void;
}) {
  return (
    <div className="max-h-64 overflow-y-auto">
      {brandGroups.map(([brand, lobs], groupIndex) => (
        <div
          key={brand}
          className={classNames(groupIndex > 0 && "border-t border-border")}
        >
          <div className="flex items-center gap-2 bg-muted/50 px-3 py-2">
            <span
              className="size-5 shrink-0 rounded grid place-items-center text-[9px] font-bold tracking-wide text-white uppercase"
              style={brandBadgeStyle(brand, lobs)}
            >
              {brandInitials(brand)}
            </span>
            <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-foreground/80">
              {brand}
            </span>
          </div>
          <div className="divide-y divide-border/60">
            {lobs.map((lob) => (
              <LobOption
                key={lob.id}
                lob={lob}
                selected={selectedLobName === lob.name}
                onSelect={() => {
                  onSelectLob(lob.name);
                  onPick?.();
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function LobAssignDialog({
  open,
  template,
  selectedLobName,
  mode,
  bulkCount = 0,
  confirmLabel,
  onOpenChange,
  onSelectLob,
  onConfirm,
}: LobAssignDialogProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const brandGroups = useMemo(() => groupByBrand(LOB_CATALOG), []);
  const selectedLob = LOB_CATALOG.find((l) => l.name === selectedLobName);
  const isBulk = bulkCount > 0;
  const primaryLabel =
    confirmLabel ??
    (mode === "edit" || mode === "map" ? "Send for Approval" : "Send for Approval");

  if (!template && !isBulk) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setPickerOpen(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md gap-0 p-0 overflow-hidden sm:rounded-2xl">
        <DialogHeader className="space-y-1 px-5 pt-5 pr-12 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">
            {isBulk
              ? mode === "edit"
                ? `Change mapping for ${bulkCount} templates`
                : `Map ${bulkCount} templates`
              : mode === "map"
                ? "Assign to LOB"
                : "Change mapping"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {isBulk
              ? mode === "edit"
                ? "Choose a line of business for all selected templates, then send them for approval."
                : "Choose one line of business for all selected templates."
              : mode === "map"
                ? "Choose where this template belongs."
                : "Choose a new line of business, then send this template for approval."}
          </DialogDescription>
        </DialogHeader>

        {template && !isBulk && (
        <div className="mx-5 mt-3 rounded-xl border border-border bg-surface/80 px-3.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-muted-foreground">
              Template
            </div>
            <p className="text-[11px] font-mono text-muted-foreground shrink-0">{template.id}</p>
          </div>
          <p className="mt-1 text-sm font-medium text-foreground leading-snug">{template.title}</p>
          <div className="relative group/msg mt-2 min-w-0">
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {template.sample}
            </p>
            <div className="pointer-events-none absolute left-0 top-full z-[110] mt-1.5 hidden w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-3 text-xs text-muted-foreground leading-relaxed shadow-pop group-hover/msg:block">
              {template.sample}
            </div>
          </div>
        </div>
        )}

        <div className="mt-4 px-5 pb-1">
          <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-muted-foreground mb-2">
            Line of business
          </div>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverAnchor asChild>
              <div className="w-full">
                <PopoverTrigger asChild>
                  <button
                    id="lob-assign-select"
                    type="button"
                    role="combobox"
                    aria-expanded={pickerOpen}
                    aria-autocomplete="none"
                    className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {selectedLob ? (
                      <span className="flex min-w-0 flex-1 items-baseline gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {selectedLob.name}
                        </span>
                        <span className="shrink-0 text-[10px] font-bold tracking-[0.06em] uppercase text-muted-foreground">
                          {selectedLob.brand}
                        </span>
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Select line of business</span>
                    )}
                    <ChevronDown
                      className={classNames(
                        "size-4 shrink-0 text-muted-foreground transition-transform",
                        pickerOpen && "rotate-180",
                      )}
                    />
                  </button>
                </PopoverTrigger>
              </div>
            </PopoverAnchor>
            <PopoverContent
              align="start"
              sideOffset={4}
              className="z-[100] w-[var(--radix-popover-trigger-width)] p-0 overflow-hidden rounded-xl border-border bg-card shadow-pop"
            >
              <LobPickerList
                brandGroups={brandGroups}
                selectedLobName={selectedLobName}
                onSelectLob={onSelectLob}
                onPick={() => setPickerOpen(false)}
              />
            </PopoverContent>
          </Popover>
        </div>

        <DialogFooter className="mt-5 gap-2 border-t border-border bg-surface/50 px-5 py-4 sm:space-x-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!selectedLobName}
            className="rounded-xl bg-ai px-4 py-2 text-xs font-semibold text-ai-foreground shadow-ai hover:opacity-95 transition disabled:opacity-50"
          >
            {primaryLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

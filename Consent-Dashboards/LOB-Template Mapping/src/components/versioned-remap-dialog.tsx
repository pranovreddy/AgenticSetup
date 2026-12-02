import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  LOB_CATALOG,
  LobDef,
  TemplateMapping,
  lobName,
} from "@/lib/template-mapping-store";
import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Props = {
  open: boolean;
  template: TemplateMapping | null;
  onOpenChange: (open: boolean) => void;
  /** Called with the proposed replacement LOB id when the user confirms. */
  onCreateReplacement: (replacementLobId: string) => void;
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

/**
 * SCR-018 — Versioned remap dialog.
 * Keeps the current effective LOB active while a replacement request is created.
 */
export function VersionedRemapDialog({
  open,
  template,
  onOpenChange,
  onCreateReplacement,
}: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [proposedLobName, setProposedLobName] = useState("");
  const brandGroups = useMemo(() => groupByBrand(LOB_CATALOG), []);

  const currentLobName = lobName(template?.assignedLobId);
  const proposedLob = LOB_CATALOG.find((l) => l.name === proposedLobName);
  const proposedDiffers =
    Boolean(proposedLob) && proposedLob?.id !== template?.assignedLobId;

  useEffect(() => {
    if (!open || !template) return;
    const initial =
      LOB_CATALOG.find((l) => l.id === template.assignedLobId)?.name ??
      LOB_CATALOG[0]?.name ??
      "";
    // Default to a different LOB so the replacement action is meaningful
    const alt =
      LOB_CATALOG.find((l) => l.id !== template.assignedLobId)?.name ?? initial;
    setProposedLobName(alt);
    setPickerOpen(false);
  }, [open, template?.id, template?.assignedLobId]);

  if (!template) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setPickerOpen(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <DialogHeader className="space-y-1 px-5 pt-5 pr-12 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">
            Change this approved mapping?
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            The current{" "}
            <span className="font-semibold text-foreground">{currentLobName}</span> mapping
            will remain active while{" "}
            <span className="font-semibold text-foreground">
              {proposedLob?.name ?? "the new LOB"}
            </span>{" "}
            is reviewed. If the replacement is approved by the DLT Registrar, it will
            supersede the current mapping.
          </DialogDescription>
        </DialogHeader>

        <div className="mx-5 mt-3 rounded-xl border border-border bg-surface/80 px-3.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-muted-foreground">
              Template
            </div>
            <p className="shrink-0 font-mono text-[11px] text-muted-foreground">{template.id}</p>
          </div>
          <p className="mt-1 text-sm font-medium leading-snug text-foreground">{template.title}</p>
        </div>

        <div className="mx-5 mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-muted-foreground">
              Current (active)
            </div>
            <p className="mt-1 text-[13px] font-semibold text-foreground">{currentLobName}</p>
          </div>
          <div className="rounded-xl border border-ai/30 bg-ai-soft/40 px-3 py-2.5">
            <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-ai">
              Proposed
            </div>
            <p className="mt-1 text-[13px] font-semibold text-foreground">
              {proposedLob?.name ?? "—"}
            </p>
          </div>
        </div>

        <div className="mt-4 px-5 pb-1">
          <div className="mb-2 text-[10px] font-bold tracking-[0.08em] uppercase text-muted-foreground">
            Replacement line of business
          </div>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverAnchor asChild>
              <div className="w-full">
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    role="combobox"
                    aria-expanded={pickerOpen}
                    className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {proposedLob ? (
                      <span className="flex min-w-0 flex-1 items-baseline gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {proposedLob.name}
                        </span>
                        <span className="shrink-0 text-[10px] font-bold tracking-[0.06em] uppercase text-muted-foreground">
                          {proposedLob.brand}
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
              className="z-[100] w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-xl border-border bg-card p-0 shadow-pop"
            >
              <div className="max-h-64 overflow-y-auto">
                {brandGroups.map(([brand, lobs], groupIndex) => (
                  <div
                    key={brand}
                    className={classNames(groupIndex > 0 && "border-t border-border")}
                  >
                    <div className="flex items-center gap-2 bg-muted/50 px-3 py-2">
                      <span
                        className="grid size-5 shrink-0 place-items-center rounded text-[9px] font-bold tracking-wide text-white uppercase"
                        style={brandBadgeStyle(brand, lobs)}
                      >
                        {brandInitials(brand)}
                      </span>
                      <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-foreground/80">
                        {brand}
                      </span>
                    </div>
                    <div className="divide-y divide-border/60">
                      {lobs.map((lob) => {
                        const selected = proposedLobName === lob.name;
                        return (
                          <button
                            key={lob.id}
                            type="button"
                            onClick={() => {
                              setProposedLobName(lob.name);
                              setPickerOpen(false);
                            }}
                            className={classNames(
                              "flex w-full items-center gap-2.5 py-2.5 pl-4 pr-3 text-left transition",
                              selected ? "bg-ai-soft/40" : "hover:bg-muted/40",
                            )}
                          >
                            <span
                              className={classNames(
                                "grid size-4 shrink-0 place-items-center rounded-full border-2 transition",
                                selected ? "border-ai" : "border-border",
                              )}
                            >
                              {selected && <span className="size-2 rounded-full bg-ai" />}
                            </span>
                            <span className="text-[13px] font-medium leading-snug text-foreground">
                              {lob.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <DialogFooter className="mt-5 gap-2 border-t border-border bg-surface/50 px-5 py-4 sm:space-x-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Keep current mapping
          </button>
          <button
            type="button"
            disabled={!proposedDiffers || !proposedLob}
            onClick={() => {
              if (!proposedLob) return;
              onCreateReplacement(proposedLob.id);
              onOpenChange(false);
            }}
            className="rounded-xl bg-ai px-4 py-2 text-xs font-semibold text-ai-foreground shadow-ai transition hover:opacity-95 disabled:opacity-50"
          >
            Create replacement request
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

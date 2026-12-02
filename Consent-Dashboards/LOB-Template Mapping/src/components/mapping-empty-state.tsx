import { AlertTriangle, Inbox, SearchX } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description: string;
  variant?: "empty" | "filtered" | "error";
  action?: ReactNode;
};

/** Shared empty / filtered / error shell for mapping surfaces. */
export function MappingEmptyState({
  title,
  description,
  variant = "empty",
  action,
}: Props) {
  const Icon =
    variant === "error" ? AlertTriangle : variant === "filtered" ? SearchX : Inbox;

  return (
    <div
      className={
        variant === "error"
          ? "rounded-2xl border border-dashed border-destructive/30 bg-destructive/5 px-6 py-14 text-center"
          : "rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center"
      }
    >
      <div
        className={
          variant === "error"
            ? "mx-auto grid size-11 place-items-center rounded-full bg-destructive/10 text-destructive"
            : "mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground"
        }
      >
        <Icon className="size-5" />
      </div>
      <p className="mt-4 text-sm font-medium text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

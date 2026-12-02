import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  maxWidthClass?: string;
};

/** Non-modal chrome matching product dialogs — for the state catalog scroll list. */
export function DialogStaticFrame({
  children,
  className,
  maxWidthClass = "max-w-[480px]",
}: Props) {
  return (
    <div
      className={[
        "relative w-full overflow-hidden rounded-[14px] border border-border bg-card p-0 shadow-[0_12px_32px_-8px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_2px_8px_color-mix(in_oklab,var(--foreground)_6%,transparent)]",
        maxWidthClass,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

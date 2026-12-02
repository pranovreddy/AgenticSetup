import { Link, useRouterState } from "@tanstack/react-router";
import logo from "@/assets/logo.png";
import hdfcLogo from "@/assets/hdfc-bank-logo.png";
import {
  Home,
  Building2,
  ListChecks,
  ArrowLeftRight,
  ClipboardCheck,
  ShieldCheck,
  Users2,
  BarChart3,
  Sparkles,
  UserCog,
  DollarSign,
  ScrollText,
  ChevronLeft,
  Bell,
  ChevronDown,
} from "lucide-react";
import type { ComponentType } from "react";
import {
  MAPPING_PREVIEW_STATES,
  isPreviewValidForPage,
  previewStatesForPage,
  resolveMappingPreviewPage,
  setMappingPreviewState,
  useMappingPreviewState,
} from "@/lib/mapping-preview-store";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useEffect } from "react";

type Item = { label: string; to: string; icon: ComponentType<{ className?: string }> };

const groups: { label: string; items: Item[] }[] = [
  {
    label: "Workspace",
    items: [
      { label: "Home", to: "/", icon: Home },
      { label: "Brands & LOBs", to: "/brands", icon: Building2 },
      { label: "LOB-Promo Template Mapping", to: "/template-mapping", icon: ListChecks },
    ],
  },
  {
    label: "Operate",
    items: [
      { label: "Migration", to: "/migration", icon: ArrowLeftRight },
      { label: "Migration Approvals", to: "/migration-approvals", icon: ClipboardCheck },
      { label: "Consent Acquisition", to: "/consent", icon: ShieldCheck },
      { label: "GTM Partners", to: "/gtm", icon: Users2 },
    ],
  },
  {
    label: "Analyse",
    items: [
      { label: "Reports", to: "/reports", icon: BarChart3 },
      { label: "Insights", to: "/insights", icon: Sparkles },
    ],
  },
  {
    label: "Admin",
    items: [
      { label: "User and Roles", to: "/users", icon: UserCog },
      { label: "Finance", to: "/finance", icon: DollarSign },
      { label: "Audit Trail", to: "/audit", icon: ScrollText },
    ],
  },
];

function classNames(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useRouterState({ select: (s) => s.location.search });
  const previewState = useMappingPreviewState();
  const previewPage = resolveMappingPreviewPage(pathname, search);
  const pageStates = previewPage ? previewStatesForPage(previewPage) : [];
  const previewMeta =
    pageStates.find((s) => s.value === previewState) ??
    MAPPING_PREVIEW_STATES.find((s) => s.value === "default")!;
  const onMappingSurface = previewPage != null;

  useEffect(() => {
    if (!previewPage) return;
    if (!isPreviewValidForPage(previewState, previewPage)) {
      setMappingPreviewState("default");
    }
  }, [previewPage, previewState]);

  return (
    <aside className="hidden lg:flex h-screen w-64 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground sticky top-0">
      <div className="flex items-center justify-between px-5 pt-5 pb-6">
        <img src={logo} alt="WiselyConsent" className="h-7 w-auto" />
        <button
          aria-label="Collapse sidebar"
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition"
        >
          <ChevronLeft className="size-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-6">
        {groups.map((g) => (
          <div key={g.label}>
            <div className="px-2 mb-2 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {g.label}
            </div>
            <ul className="space-y-0.5">
              {g.items.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground/75 hover:bg-muted hover:text-foreground transition"
                    activeProps={{
                      className: "bg-accent text-ai shadow-card !text-[oklch(0.30_0.18_268)]",
                    }}
                  >
                    <item.icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {onMappingSurface && (
          <div>
            <div className="px-2 mb-2 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Preview state
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left text-xs font-semibold text-foreground hover:bg-muted transition"
                >
                  <span className="min-w-0 truncate">{previewMeta.label}</span>
                  <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 max-h-80 overflow-y-auto">
                {pageStates.map((s) => (
                  <DropdownMenuItem
                    key={s.value}
                    onClick={() => setMappingPreviewState(s.value)}
                    className="flex flex-col items-start gap-0.5 py-2"
                  >
                    <span className="text-xs font-semibold">{s.label}</span>
                    <span className="text-[11px] text-muted-foreground leading-snug">
                      {s.hint}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <p className="mt-1.5 px-1 text-[10px] leading-snug text-muted-foreground">
              {previewMeta.hint}
            </p>
            <Link
              to="/template-mapping/state-catalog"
              className="mt-3 flex w-full items-center justify-center rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition"
            >
              State catalog
            </Link>
          </div>
        )}

        {pathname.startsWith("/template-mapping") && !onMappingSurface && (
          <div>
            <div className="px-2 mb-2 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Prototype
            </div>
            <Link
              to="/template-mapping/state-catalog"
              className="flex w-full items-center justify-center rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition"
              activeProps={{
                className:
                  "bg-accent text-ai shadow-card !text-[oklch(0.30_0.18_268)] border-transparent",
              }}
            >
              State catalog
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-border px-4 py-4 flex items-center gap-3">
        <div className="size-9 rounded-full bg-ai text-ai-foreground grid place-items-center text-sm font-semibold">
          RM
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">Ravi Menon</div>
          <div className="mt-0.5 inline-flex items-center rounded-md bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[oklch(0.45_0.15_75)]">
            SUPER ADMIN
          </div>
        </div>
      </div>
    </aside>
  );
}

export function AppTopbar({ title }: { title?: string }) {
  return (
    <div className="sticky top-0 z-20 flex items-end justify-end gap-3 border-b border-border bg-card/95 px-8 py-3 shadow-card backdrop-blur">
      {title ? <div className="mr-auto text-sm text-muted-foreground">{title}</div> : null}
      <button
        aria-label="Notifications"
        className="grid size-10 place-items-center rounded-lg border border-border bg-card hover:bg-muted transition"
      >
        <Bell className="size-4" />
      </button>
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card pl-2 pr-4 py-1.5">
        <div className="size-8 rounded-md bg-white border border-border grid place-items-center overflow-hidden">
          <img src={hdfcLogo} alt="HDFC Bank" className="size-7 object-contain" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold">HDFC BANK L</div>
          <div className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
            ENTERPRISE
          </div>
        </div>
      </div>
    </div>
  );
}

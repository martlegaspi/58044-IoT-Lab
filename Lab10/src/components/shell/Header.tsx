"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, LayoutDashboard, Route } from "lucide-react";
import { APP_INFO } from "@/config";
import { useAlerts } from "@/components/alerts/AlertsProvider";
import { BrandMark } from "@/components/shell/BrandMark";
import { ExportButton } from "@/components/shell/ExportButton";
import { NodeSelect } from "@/components/shell/NodeSelect";
import { RangePicker } from "@/components/shell/RangePicker";
import { SettingsDialog } from "@/components/shell/SettingsDialog";
import { SourcePill } from "@/components/shell/SourcePill";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/alerts", label: "Alerts", icon: BellRing },
  { href: "/path-check", label: "Path check", icon: Route },
] as const;

function useActiveCount(): number {
  const { states } = useAlerts();
  return Object.values(states).filter((s) => s.active).length;
}

export function Header() {
  const pathname = usePathname();
  const active = useActiveCount();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center gap-2.5 px-4 pt-3 sm:gap-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label={`${APP_INFO.name} home`}>
          <BrandMark className="size-8" />
          <span className="hidden text-[15px] font-semibold tracking-tight lg:inline">{APP_INFO.name}</span>
        </Link>
        <span className="hidden h-5 w-px bg-line lg:block" aria-hidden />
        <NodeSelect />
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <SourcePill />
          <ExportButton />
          <SettingsDialog />
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-4 py-2.5 sm:px-6">
        <nav aria-label="Views" className="hidden items-center gap-1 md:flex">
          {NAV.map(({ href, label, icon: Icon }) => {
            const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={current ? "page" : undefined}
                className={`relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors ${current ? "bg-ink-800 text-fg" : "text-fg-muted hover:text-fg"}`}>
                <Icon className="size-4" aria-hidden />
                {label}
                {href === "/alerts" && active > 0 && (
                  <span className="num rounded-full bg-crit px-1.5 text-[11px] leading-4 text-ink-950" aria-label={`${active} active`}>{active}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="min-w-0 flex-1 md:flex md:justify-end">
          <RangePicker />
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const active = useActiveCount();
  return (
    <nav aria-label="Views" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="grid grid-cols-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={current ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] ${current ? "text-accent" : "text-fg-muted"}`}>
                <Icon className="size-5" aria-hidden />
                {label}
                {href === "/alerts" && active > 0 && (
                  <span className="absolute top-1.5 left-1/2 ml-2 size-2 rounded-full bg-crit" aria-label={`${active} active alerts`} />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}


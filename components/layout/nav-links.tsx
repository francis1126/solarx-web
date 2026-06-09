"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Activity, BrainCircuit, Settings, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  {
    href: "/workspace",
    label: "Live Telemetry",
    icon: Activity,
  },
  {
    href: "/workspace/analysis",
    label: "AI Analysis",
    icon: BrainCircuit,
  },
  {
    href: "/workspace/settings",
    label: "System Settings",
    icon: Settings,
  },
];

interface NavLinksProps {
  onLinkClick?: () => void;
  className?: string;
}

/**
 * Shared component for rendering navigation links.
 * Used in both the desktop Sidebar and the mobile Sheet/Drawer.
 */
export function NavLinks({ onLinkClick, className }: NavLinksProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId");

  return (
    <nav className={cn("flex flex-col gap-1", className)}>
      {navItems.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        const targetHref = projectId ? `${href}?projectId=${projectId}` : href;
        return (
          <Link
            key={href}
            href={targetHref}
            onClick={onLinkClick}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-150",
              isActive
                ? "bg-accent-primary/10 text-accent-primary"
                : "text-text-muted hover:bg-border-default hover:text-text-primary"
            )}
          >
            <Icon
              className={cn(
                "h-5 w-5 shrink-0",
                isActive
                  ? "text-accent-primary"
                  : "text-text-muted"
              )}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

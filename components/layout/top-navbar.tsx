"use client";

import { usePathname } from "next/navigation";
import { UserMenu } from "./user-menu";
import { MobileNav } from "./mobile-nav";

const PAGE_TITLES: Record<string, string> = {
  "/workspace": "Live Telemetry",
  "/workspace/analysis": "AI Analysis",
  "/workspace/settings": "System Settings",
};

/**
 * Selects the display title corresponding to a route pathname.
 *
 * @param pathname - The route pathname (e.g., "/workspace" or "/workspace/analysis") used to look up a title
 * @returns The mapped page title for `pathname`, or `"Dashboard"` if no mapping exists
 */
function getPageTitle(pathname: string): string {
  return PAGE_TITLES[pathname] ?? "Dashboard";
}

export interface TopNavbarProps {
  user: { name: string; email: string };
}

/**
 * Top navigation header that displays the current page title and the user profile button.
 *
 * It is full-width on mobile viewports and offset by 64 units on desktop to accommodate the sidebar.
 * Includes a hamburger menu on mobile to trigger the navigation drawer.
 *
 * @returns The header element containing page title and profile controls.
 */
export function TopNavbar({ user }: TopNavbarProps) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <header className="fixed left-0 md:left-64 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-border-default bg-bg-base/80 px-4 md:px-6 backdrop-blur-md">
      {/* Left side: Mobile nav + Page title */}
      <div className="flex items-center gap-2">
        <MobileNav />
        <h1 className="text-sm md:text-base font-semibold tracking-wide text-text-primary">
          {pageTitle}
        </h1>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-4">
        {/* Custom user profile dropdown menu */}
        <UserMenu name={user.name} email={user.email} />
      </div>
    </header>
  );
}

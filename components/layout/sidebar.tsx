"use client";

import { Sun } from "lucide-react";
import { NavLinks } from "./nav-links";

/**
 * Renders the left-side application sidebar containing the logo, navigation links, and a footer hint.
 *
 * Hidden on mobile viewports (below 'md' breakpoint) and becomes a fixed flex container on larger screens.
 *
 * @returns The sidebar React element.
 */
export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col bg-bg-surface border-r border-border-default md:flex">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 border-b border-border-default px-5">
        <Sun className="h-5 w-5 text-accent-primary" />
        <span className="font-mono font-bold text-lg tracking-tight text-text-primary">
          SolarX
        </span>
      </div>

      {/* Navigation */}
      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
        <NavLinks />
      </div>

      {/* Footer hint */}
      <div className="border-t border-border-default px-5 py-4">
        <p className="font-mono text-xs text-text-muted">
          v0.4.0 — Mobile First
        </p>
      </div>
    </aside>
  );
}

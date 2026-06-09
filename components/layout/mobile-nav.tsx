"use client";

import { useState } from "react";
import { Menu, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NavLinks } from "./nav-links";

/**
 * Mobile navigation component that renders a hamburger menu button.
 * When clicked, it opens a slide-out drawer (Sheet) containing the application logo and navigation links.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-text-muted hover:text-text-primary"
          >
            <Menu className="h-6 w-6" />
            <span className="sr-only">Toggle menu</span>
          </Button>
        }
      />
      <SheetContent
        side="left"
        className="w-72 bg-bg-surface border-r border-border-default p-0"
      >
        <SheetHeader className="p-5 border-b border-border-default">
          <SheetTitle className="flex items-center gap-2.5">
            <Sun className="h-5 w-5 text-accent-primary" />
            <span className="font-mono font-bold text-lg tracking-tight text-text-primary">
              SolarX
            </span>
          </SheetTitle>
        </SheetHeader>
        <div className="px-3 py-4">
          <NavLinks onLinkClick={() => setOpen(false)} />
        </div>
        <div className="absolute bottom-0 w-full border-t border-border-default px-5 py-4">
          <p className="font-mono text-xs text-text-muted">
            v0.4.0 — Mobile First
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

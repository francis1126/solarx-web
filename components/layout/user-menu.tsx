"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/actions/auth";
import { LogOut, Wifi, WifiOff, Loader2 } from "lucide-react";
import { useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useTelemetry } from "@/components/telemetry/telemetry-provider";
import { useRouter } from "next/navigation";

interface UserMenuProps {
  name: string;
  email: string;
}

/**
 * Custom dropdown menu replacement for Clerk's <UserButton />.
 * Renders user initials as a circular avatar button and provides options
 * to view profile details and sign out.
 */
export function UserMenu({ name, email }: UserMenuProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { status, mockMode, toggleMockMode } = useTelemetry();

  const handleSignOut = () => {
    startTransition(async () => {
      await signOut();
    });
  };

  const statusConfig = {
    connected: {
      icon: Wifi,
      label: "MQTT OK",
      classes:
        "border-state-success/40 bg-state-success/10 text-state-success",
    },
    connecting: {
      icon: Loader2,
      label: "MQTT …",
      classes:
        "border-state-warning/40 bg-state-warning/10 text-state-warning",
    },
    disconnected: {
      icon: WifiOff,
      label: "MQTT OFF",
      classes:
        "border-state-error/40 bg-state-error/10 text-state-error",
    },
  } as const;

  const cfg = statusConfig[status];
  const StatusIcon = cfg.icon;
  const initials = getInitials(name);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger 
        className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-primary/10 border border-accent-primary/30 text-accent-primary hover:bg-accent-primary/20 transition-all font-mono font-bold text-xs uppercase cursor-pointer select-none"
        title={`${name} (${email})`}
        aria-label={`User menu for ${name} (${email})`}
      >
        {initials}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 border-border-default bg-bg-surface text-text-primary rounded-md p-1 mt-2" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5 flex flex-col space-y-0.5">
            <span className="text-sm font-semibold truncate text-text-primary">{name}</span>
            <span className="text-xs text-text-muted truncate">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        
        <DropdownMenuSeparator className="bg-border-default my-1" />
        
        {/* Mock Mode & MQTT Status */}
        <div className="flex flex-col gap-2 p-2">
          {/* MQTT status badge */}
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs w-full justify-center select-none",
              cfg.classes
            )}
            title={`MQTT ${status}`}
          >
            <StatusIcon
              className={cn("h-4 w-4", status === "connecting" && "animate-spin")}
            />
            <span>{cfg.label}</span>
          </div>

          {/* Mock Mode Toggle */}
          <div className="flex items-center justify-between border border-border-default bg-bg-base rounded-md px-2.5 py-1">
            <Label htmlFor="dropdown-mock-mode" className="font-mono text-[11px] text-text-muted cursor-pointer select-none">
              MOCK MODE
            </Label>
            <Switch
              id="dropdown-mock-mode"
              checked={mockMode}
              onCheckedChange={() => {
                toggleMockMode();
                router.refresh();
              }}
            />
          </div>
        </div>

        <DropdownMenuSeparator className="bg-border-default my-1" />

        <DropdownMenuItem
          onClick={handleSignOut}
          disabled={isPending}
          className="flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-bg-base hover:text-state-error rounded cursor-pointer transition-colors text-text-primary"
        >
          <LogOut className="h-4 w-4" />
          <span>{isPending ? "Signing Out..." : "Sign Out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + (parts[parts.length - 1]?.[0] || "")).toUpperCase();
}

"use client";

import { AlertTriangle } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useSearchParams } from "next/navigation";
import { triggerEmergencyStow } from "@/actions/settings";
import { toast } from "sonner";

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Manages the two-step confirmation flow and async stow execution for the
 * Emergency Stow button. Isolated here so the logic can be unit-tested
 * without mounting the full component.
 */
function useEmergencyStow(projectId: string | null) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const confirmTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (confirmTimeoutRef.current) {
        clearTimeout(confirmTimeoutRef.current);
      }
    };
  }, []);

  async function handleClick() {
    if (!confirming) {
      setConfirming(true);
      if (confirmTimeoutRef.current) {
        clearTimeout(confirmTimeoutRef.current);
      }
      // Auto-cancel the confirm state after 4 s if user doesn't act
      confirmTimeoutRef.current = setTimeout(() => {
        setConfirming(false);
      }, 4000);
      return;
    }

    if (!projectId) {
      toast.error("No active project selected");
      setConfirming(false);
      return;
    }

    setIsPending(true);
    try {
      const result = await triggerEmergencyStow(projectId);
      if (result.success) {
        toast.success("Emergency Stow command triggered successfully");
      } else {
        toast.error(result.error || "Failed to trigger stow command");
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsPending(false);
      setConfirming(false);
    }
  }

  return { confirming, isPending, handleClick };
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Render a fixed-position Emergency Stow button with a two-step confirmation flow.
 *
 * First click enters a 4-second confirmation window; clicking again within that
 * window invokes `triggerEmergencyStow(projectId)` and displays a success or
 * error toast depending on the result. While confirming, the button text and
 * aria-label change and a helper prompt is shown beneath the button.
 */
export function EmergencyStow() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId");
  const { confirming, isPending, handleClick } = useEmergencyStow(projectId);

  return (
    <div className="fixed bottom-4 right-4 md:bottom-8 md:right-8 z-50">
      <button
        id="emergency-stow-btn"
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className={cn(
          "flex items-center gap-2.5 rounded-xl border px-4 py-3 font-semibold text-sm",
          "shadow-lg transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-state-error focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base",
          confirming
            ? "animate-pulse border-state-error bg-state-error text-white"
            : "border-state-error/60 bg-bg-surface text-state-error hover:bg-state-error hover:text-white hover:border-state-error"
        )}
        aria-label={confirming ? "Confirm Emergency Stow" : "Emergency Stow"}
      >
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <span>{confirming ? "Confirm Stow?" : "Emergency Stow"}</span>
      </button>
      {confirming && (
        <p className="mt-2 text-center font-mono text-xs text-text-muted">
          Click again to confirm
        </p>
      )}
    </div>
  );
}

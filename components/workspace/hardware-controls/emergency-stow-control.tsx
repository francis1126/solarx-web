import { ShieldAlert, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface EmergencyStowControlProps {
  isStowing: boolean;
  handleEmergencyStow: () => void;
}

export function EmergencyStowControl({ isStowing, handleEmergencyStow }: EmergencyStowControlProps) {
  return (
    <div className="rounded-lg border border-border-default p-4 bg-bg-base flex flex-col justify-between min-h-[120px] gap-4">
      <div className="space-y-1">
        <h4 className="text-sm font-semibold text-text-primary flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-state-error" />
          Emergency Stow Override
        </h4>
        <p className="text-xs text-text-muted">
          Immediately flattens all panels to 0° for storm/wind safety.
        </p>
      </div>
      
      <AlertDialog>
        <AlertDialogTrigger render={
          <Button
            disabled={isStowing}
            className="bg-state-error hover:opacity-90 text-white font-medium w-full flex items-center justify-center gap-2 h-9 text-xs"
          >
            {isStowing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldAlert className="h-4 w-4" />
            )}
            Emergency Stow
          </Button>
        } />
        <AlertDialogContent className="bg-bg-surface border border-border-default">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-text-primary">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-text-muted">
              This will immediately flatten all panels to 0 degrees. The hardware wind fail-safe remains active, but all other tracking commands will be overridden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border-default text-text-primary hover:bg-border-default">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEmergencyStow}
              className="bg-state-error hover:opacity-95 text-white font-medium"
            >
              Confirm Stow
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

import { Switch } from "@/components/ui/switch";

interface TrackingModeControlProps {
  trackingMode: boolean;
  isTogglingMode: boolean;
  handleToggleTrackingMode: () => void;
}

export function TrackingModeControl({ trackingMode, isTogglingMode, handleToggleTrackingMode }: TrackingModeControlProps) {
  return (
    <div className="rounded-lg border border-border-default p-4 bg-bg-base flex flex-col justify-between min-h-[120px] gap-4">
      <div className="space-y-1">
        <h4 className="text-sm font-semibold text-text-primary">Tracking Mode</h4>
        <p className="text-xs text-text-muted">
          AUTO: system tracks the sun. MANUAL: orientation set by operator.
        </p>
      </div>
      
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-text-primary">
          Current:{" "}
          <span className={trackingMode ? "text-accent-primary font-bold" : "text-state-warning font-bold"}>
            {trackingMode ? "AUTO" : "MANUAL"}
          </span>
        </span>
        <Switch
          checked={trackingMode}
          disabled={isTogglingMode}
          onCheckedChange={handleToggleTrackingMode}
        />
      </div>
    </div>
  );
}

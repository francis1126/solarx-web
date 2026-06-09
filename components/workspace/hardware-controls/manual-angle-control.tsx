import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Send } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ManualAngleControlProps {
  angle: number;
  trackingMode: boolean;
  isSendingAngle: boolean;
  setAngle: (angle: number) => void;
  setHasInteractedWithSlider: (interacted: boolean) => void;
  handleSendAngle: () => void;
}

export function ManualAngleControl({
  angle,
  trackingMode,
  isSendingAngle,
  setAngle,
  setHasInteractedWithSlider,
  handleSendAngle,
}: ManualAngleControlProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={
          <div className="rounded-lg border border-border-default p-4 bg-bg-base flex flex-col justify-between min-h-[120px] gap-4">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-text-primary">Manual Angle Override</h4>
              <p className="text-xs text-text-muted">
                Adjust panel tilt angle from 0° (flat) to 180° (west).
              </p>
            </div>
            
            <div className="flex items-center gap-4 py-1">
              <div className="flex-grow">
                <Slider
                  min={0}
                  max={180}
                  step={1}
                  value={[angle]}
                  onValueChange={(val) => {
                    if (!trackingMode) {
                      const angleVal = typeof val === "number" ? val : val[0];
                      setAngle(angleVal);
                      setHasInteractedWithSlider(true);
                    }
                  }}
                  disabled={trackingMode}
                  className={trackingMode ? "opacity-50" : ""}
                />
              </div>
              <div className="w-16 flex items-center justify-end">
                <Input
                  type="text"
                  readOnly
                  value={`${angle}°`}
                  disabled={trackingMode}
                  className="w-16 h-8 text-right bg-bg-surface border-border-default text-text-primary font-mono text-sm"
                />
              </div>
            </div>

            <Button
              onClick={handleSendAngle}
              disabled={trackingMode || isSendingAngle}
              className="bg-accent-primary hover:opacity-90 text-black font-medium w-full flex items-center justify-center gap-2 h-9 text-xs"
            >
              {isSendingAngle ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send Command
            </Button>
          </div>
        } />
        {trackingMode && (
          <TooltipContent className="bg-bg-surface border border-border-default text-text-primary p-2 max-w-xs rounded shadow-lg text-xs">
            Switch to MANUAL mode to control the panel angle directly.
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}

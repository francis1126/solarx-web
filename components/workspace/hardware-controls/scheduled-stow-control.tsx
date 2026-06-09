import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Clock } from "lucide-react";
import { SystemConfig } from "@/lib/generated/prisma";

interface ScheduledStowControlProps {
  startTime: string;
  endTime: string;
  setStartTime: (val: string) => void;
  setEndTime: (val: string) => void;
  timeError: string | null;
  isSavingSchedule: boolean;
  handleSaveSchedule: () => void;
  handleClearSchedule: () => void;
  config: SystemConfig | null;
}

export function ScheduledStowControl({
  startTime,
  endTime,
  setStartTime,
  setEndTime,
  timeError,
  isSavingSchedule,
  handleSaveSchedule,
  handleClearSchedule,
  config,
}: ScheduledStowControlProps) {
  return (
    <div className="rounded-lg border border-border-default p-4 bg-bg-base flex flex-col justify-between min-h-[120px] gap-4">
      <div className="space-y-1">
        <h4 className="text-sm font-semibold text-text-primary flex items-center gap-2">
          <Clock className="h-4 w-4 text-text-muted" />
          Scheduled Stow Window
        </h4>
        <p className="text-xs text-text-muted">
          Force panels flat during a repeating daily time frame.
        </p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-text-muted font-bold block">
            Stow From
          </label>
          <Input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            disabled={isSavingSchedule}
            className="bg-bg-surface border-border-default text-text-primary h-8 font-mono text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-text-muted font-bold block">
            Stow Until
          </label>
          <Input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            disabled={isSavingSchedule}
            className="bg-bg-surface border-border-default text-text-primary h-8 font-mono text-xs"
          />
        </div>
      </div>

      {timeError && (
        <p className="text-xs text-state-error font-medium">{timeError}</p>
      )}

      <div className="flex items-center gap-3">
        <Button
          onClick={handleSaveSchedule}
          disabled={
            isSavingSchedule || 
            !!timeError || 
            (!startTime && !endTime && !config?.stowStartTime && !config?.stowEndTime)
          }
          className="bg-accent-primary hover:opacity-90 text-black font-medium flex-grow h-8 text-xs"
        >
          {isSavingSchedule ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
          ) : null}
          Save Schedule
        </Button>
        
        {(config?.stowStartTime || config?.stowEndTime || startTime || endTime) ? (
          <Button
            variant="ghost"
            onClick={handleClearSchedule}
            disabled={isSavingSchedule}
            className="text-text-muted hover:text-state-error hover:bg-transparent h-8 px-2 text-xs"
          >
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}

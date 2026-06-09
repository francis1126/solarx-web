"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { SystemConfig } from "@/lib/generated/prisma";
import { useTelemetry } from "@/components/telemetry/telemetry-provider";

import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { useHardwareControls } from "./hardware-controls/use-hardware-controls";
import { EmergencyStowControl } from "./hardware-controls/emergency-stow-control";
import { TrackingModeControl } from "./hardware-controls/tracking-mode-control";
import { ManualAngleControl } from "./hardware-controls/manual-angle-control";
import { ScheduledStowControl } from "./hardware-controls/scheduled-stow-control";

interface HardwareControlsPanelProps {
  projectId: string;
  config: SystemConfig | null;
}

export function HardwareControlsPanel({ projectId, config }: HardwareControlsPanelProps) {
  const { data: telemetryData } = useTelemetry();
  const liveAngle = telemetryData?.panelAngle ?? 0;

  const {
    isExpanded,
    setIsExpanded,
    isStowing,
    trackingMode,
    isTogglingMode,
    angle,
    setAngle,
    setHasInteractedWithSlider,
    isSendingAngle,
    startTime,
    setStartTime,
    endTime,
    setEndTime,
    isSavingSchedule,
    timeError,
    handleEmergencyStow,
    handleToggleTrackingMode,
    handleSendAngle,
    handleSaveSchedule,
    handleClearSchedule,
  } = useHardwareControls({ projectId, config, liveAngle });

  return (
    <Card className="bg-bg-surface border-border-default">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-text-primary">Hardware Controls</CardTitle>
          <CardDescription className="text-text-muted">
            Send commands directly to the solar array hardware.
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-8 w-8 text-text-muted hover:text-text-primary hover:bg-border-default rounded-md"
        >
          {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        </Button>
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="border-t border-border-default/50 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column: Emergency Stow & Tracking Mode */}
            <div className="flex flex-col gap-6">
              <EmergencyStowControl
                isStowing={isStowing}
                handleEmergencyStow={handleEmergencyStow}
              />
              <TrackingModeControl
                trackingMode={trackingMode}
                isTogglingMode={isTogglingMode}
                handleToggleTrackingMode={handleToggleTrackingMode}
              />
            </div>

            {/* Right Column: Manual Angle & Scheduled Stow */}
            <div className="flex flex-col gap-6">
              <ManualAngleControl
                angle={angle}
                trackingMode={trackingMode}
                isSendingAngle={isSendingAngle}
                setAngle={setAngle}
                setHasInteractedWithSlider={setHasInteractedWithSlider}
                handleSendAngle={handleSendAngle}
              />
              <ScheduledStowControl
                startTime={startTime}
                endTime={endTime}
                setStartTime={setStartTime}
                setEndTime={setEndTime}
                timeError={timeError}
                isSavingSchedule={isSavingSchedule}
                handleSaveSchedule={handleSaveSchedule}
                handleClearSchedule={handleClearSchedule}
                config={config}
              />
            </div>

          </div>
        </CardContent>
      )}
    </Card>
  );
}

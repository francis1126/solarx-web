"use client";

import { useState, useEffect, useTransition } from "react";
import { toast } from "sonner";
import { SystemConfig } from "@/lib/generated/prisma";
import { 
  triggerEmergencyStow, 
  updateSystemConfig, 
  setAngleAction 
} from "@/actions/settings";

export interface UseHardwareControlsProps {
  projectId: string;
  config: SystemConfig | null;
  liveAngle: number;
}

export function useHardwareControls({ projectId, config, liveAngle }: UseHardwareControlsProps) {
  // Panel collapse state (local session state, defaults to expanded on desktop, collapsed on mobile)
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsExpanded(false);
    }
  }, []);

  // 1. Emergency Stow State
  const [isStowing, startStowTransition] = useTransition();

  // 2. Tracking Mode State
  const [trackingMode, setTrackingMode] = useState(config?.trackingMode ?? true);
  const [isTogglingMode, setIsTogglingMode] = useState(false);

  // Sync state if config prop updates
  useEffect(() => {
    if (config) {
      setTrackingMode(config.trackingMode);
    }
  }, [config]);

  // 3. Manual Angle State
  const [angle, setAngle] = useState(0);
  const [hasInteractedWithSlider, setHasInteractedWithSlider] = useState(false);
  const [isSendingAngle, startAngleTransition] = useTransition();

  // Sync angle to live telemetry position if not manual or not yet interacted
  useEffect(() => {
    if (trackingMode) {
      setAngle(Math.round(liveAngle));
      setHasInteractedWithSlider(false);
    }
  }, [liveAngle, trackingMode]);

  // 4. Scheduled Stow State
  const [startTime, setStartTime] = useState(config?.stowStartTime ?? "");
  const [endTime, setEndTime] = useState(config?.stowEndTime ?? "");
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [timeError, setTimeError] = useState<string | null>(null);

  // Sync schedule times if config prop updates
  useEffect(() => {
    if (config) {
      setStartTime(config.stowStartTime ?? "");
      setEndTime(config.stowEndTime ?? "");
    }
  }, [config]);

  // Scheduled stow time validation logic
  useEffect(() => {
    if (startTime && endTime) {
      const [startH, startM] = startTime.split(":").map(Number);
      const [endH, endM] = endTime.split(":").map(Number);
      const startVal = startH * 60 + startM;
      const endVal = endH * 60 + endM;

      if (endVal <= startVal) {
        setTimeError("End time must be after start time.");
      } else {
        setTimeError(null);
      }
    } else if ((startTime && !endTime) || (!startTime && endTime)) {
      setTimeError("Both start and end times must be set, or both empty.");
    } else {
      setTimeError(null);
    }
  }, [startTime, endTime]);

  // Command handlers
  const handleEmergencyStow = () => {
    startStowTransition(async () => {
      try {
        const result = await triggerEmergencyStow(projectId);
        if (result.success) {
          toast.success("Emergency stow command sent.");
        } else {
          toast.error(result.error);
        }
      } catch (err) {
        toast.error("Failed to trigger emergency stow.");
      }
    });
  };

  const handleToggleTrackingMode = async () => {
    const nextMode = !trackingMode;
    setIsTogglingMode(true);
    setTrackingMode(nextMode); // Optimistic UI update

    try {
      const result = await updateSystemConfig(projectId, {
        stowWindSpeed: config?.stowWindSpeed ?? 12.5,
        lowBatteryLevel: config?.lowBatteryLevel ?? 20.0,
        trackingMode: nextMode,
        stowStartTime: startTime || null,
        stowEndTime: endTime || null,
      });

      if (result.success) {
        toast.success("Tracking mode updated.");
      } else {
        toast.error(result.error);
        setTrackingMode(trackingMode); // Revert on failure
      }
    } catch (err) {
      toast.error("Failed to update tracking mode.");
      setTrackingMode(trackingMode); // Revert on failure
    } finally {
      setIsTogglingMode(false);
    }
  };

  const handleSendAngle = () => {
    startAngleTransition(async () => {
      try {
        const result = await setAngleAction(projectId, angle);
        if (result.success) {
          toast.success("Panel angle command sent.");
        } else {
          toast.error(result.error);
        }
      } catch (err) {
        toast.error("Failed to send panel angle command.");
      }
    });
  };

  const handleSaveSchedule = async () => {
    if (timeError) return;
    setIsSavingSchedule(true);

    try {
      const result = await updateSystemConfig(projectId, {
        stowWindSpeed: config?.stowWindSpeed ?? 12.5,
        lowBatteryLevel: config?.lowBatteryLevel ?? 20.0,
        trackingMode: trackingMode,
        stowStartTime: startTime || null,
        stowEndTime: endTime || null,
      });

      if (result.success) {
        toast.success("Stow schedule saved.");
      } else {
        toast.error(result.error);
      }
    } catch (err) {
      toast.error("Failed to save stow schedule.");
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleClearSchedule = async () => {
    setIsSavingSchedule(true);

    try {
      const result = await updateSystemConfig(projectId, {
        stowWindSpeed: config?.stowWindSpeed ?? 12.5,
        lowBatteryLevel: config?.lowBatteryLevel ?? 20.0,
        trackingMode: trackingMode,
        stowStartTime: null,
        stowEndTime: null,
      });

      if (result.success) {
        setStartTime("");
        setEndTime("");
        setTimeError(null);
        toast.success("Stow schedule cleared.");
      } else {
        toast.error(result.error);
      }
    } catch (err) {
      toast.error("Failed to clear stow schedule.");
    } finally {
      setIsSavingSchedule(false);
    }
  };

  return {
    // State
    isExpanded,
    setIsExpanded,
    isStowing,
    trackingMode,
    isTogglingMode,
    angle,
    setAngle,
    hasInteractedWithSlider,
    setHasInteractedWithSlider,
    isSendingAngle,
    startTime,
    setStartTime,
    endTime,
    setEndTime,
    isSavingSchedule,
    timeError,
    
    // Handlers
    handleEmergencyStow,
    handleToggleTrackingMode,
    handleSendAngle,
    handleSaveSchedule,
    handleClearSchedule,
  };
}

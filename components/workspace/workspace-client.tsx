"use client";

import { Zap, Wind, RotateCw, BatteryCharging } from "lucide-react";
import { useTelemetry } from "@/components/telemetry/telemetry-provider";
import { LiveChart } from "@/components/telemetry/live-chart";
import { SystemConfig } from "@/lib/generated/prisma";
import { HardwareControlsPanel } from "@/components/workspace/hardware-controls-panel";
import { WeatherCard } from "@/components/workspace/weather-card";

/* ── Status derivation helpers ───────────────────────── */
function powerStatus(watts: number): "success" | "warning" | "error" | "muted" {
  if (watts >= 200) return "success";
  if (watts >= 50) return "warning";
  return "muted";
}

function windStatus(speed: number): "success" | "warning" | "error" | "muted" {
  if (speed >= 50) return "error";
  if (speed >= 30) return "warning";
  return "success";
}

function batteryStatus(soc: number): "success" | "warning" | "error" | "muted" {
  if (soc >= 50) return "success";
  if (soc >= 20) return "warning";
  return "error";
}

/* ── TelemetryCard ───────────────────────────────────── */
function TelemetryCard({
  title,
  value,
  unit,
  icon: Icon,
  status,
  colSpan = "col-span-1",
  pulsing = false,
}: {
  title: string;
  value: string;
  unit: string;
  icon: React.ComponentType<{ className?: string }>;
  status: "success" | "warning" | "error" | "muted";
  colSpan?: string;
  pulsing?: boolean;
}) {
  const statusColors: Record<typeof status, string> = {
    success: "var(--state-success)",
    warning: "var(--state-warning)",
    error: "var(--state-error)",
    muted: "var(--text-muted)",
  };
  const color = statusColors[status];

  return (
    <div
      className={`${colSpan} flex flex-col gap-2 sm:gap-4 rounded-xl border border-border-default bg-bg-surface p-3 sm:p-5`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs sm:text-sm font-medium text-text-muted truncate">
          {title}
        </span>
        <span style={{ color }}>
          <Icon className="h-6 w-6 sm:h-8 w-8" />
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className={`font-mono text-2xl sm:text-3xl font-bold text-text-primary transition-opacity duration-300 ${pulsing ? "animate-pulse" : ""}`}
        >
          {value}
        </span>
        {unit && (
          <span className="font-mono text-xs sm:text-sm text-text-muted">
            {unit}
          </span>
        )}
      </div>
      {/* Status indicator bar */}
      <div className="h-1 w-full rounded-full bg-border-default">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: "60%", backgroundColor: color }}
        />
      </div>
    </div>
  );
}

/* ── Client Component ────────────────────────────────── */
export function WorkspaceClient({
  projectId,
  config,
}: {
  projectId: string;
  config: SystemConfig | null;
}) {
  const { data, status } = useTelemetry();

  const isLive = status === "connected" && data !== null;

  return (
    <div className="flex flex-col gap-6">
      {/* Section heading */}
      <div>
        <h2 className="text-xl font-semibold text-text-primary">
          System Overview
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          {isLive
            ? "Live telemetry feed — data refreshes every 2 s."
            : "Connecting to telemetry service…"}
        </p>
      </div>

      {/* Bento-grid telemetry cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        <TelemetryCard
          title="Output Power"
          value={isLive ? String(data.watts) : "—"}
          unit="W"
          icon={Zap}
          status={isLive ? powerStatus(data.watts) : "muted"}
          colSpan="col-span-1 sm:col-span-2 lg:col-span-2"
          pulsing={!isLive}
        />
        <TelemetryCard
          title="Wind Speed"
          value={isLive ? String(data.windSpeed) : "—"}
          unit="km/h"
          icon={Wind}
          status={isLive ? windStatus(data.windSpeed) : "muted"}
          colSpan="col-span-1"
        />
        <TelemetryCard
          title="Panel Angle"
          value={isLive ? `${data.panelAngle}°` : "—"}
          unit=""
          icon={RotateCw}
          status="muted"
          colSpan="col-span-1"
        />
        <TelemetryCard
          title="Battery SOC"
          value={isLive ? String(data.batterySoc) : "—"}
          unit="%"
          icon={BatteryCharging}
          status={isLive ? batteryStatus(data.batterySoc) : "muted"}
          colSpan="col-span-1 sm:col-span-1 lg:col-span-1"
        />
      </div>

      {/* Live Power Chart */}
      <div className="flex flex-col rounded-xl border border-border-default bg-bg-surface p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-text-muted">
            Power Output
          </span>
          <span className="font-mono text-xs text-text-muted">
            W over time
          </span>
        </div>
        <div className="h-64 w-full">
          <LiveChart />
        </div>
      </div>

      {/* Weather Card */}
      <div className="grid grid-cols-1">
        <WeatherCard projectId={projectId} />
      </div>

      {/* Hardware Controls Panel */}
      <HardwareControlsPanel projectId={projectId} config={config} />
    </div>
  );
}

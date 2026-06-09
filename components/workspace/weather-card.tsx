"use client";

import { useEffect, useState, useCallback } from "react";
import { getWeatherData, WeatherData } from "@/actions/weather";
import {
  Cloud,
  CloudOff,
  ChevronDown,
  Droplets,
  Gauge,
  Wind,
  Sunrise,
  Sunset,
  Thermometer,
  RefreshCw,
  Settings,
  MapPin,
  CloudSun,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
} from "lucide-react";
import Link from "next/link";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Format a UNIX epoch (seconds) as "HH:MM" in the browser's local timezone. */
function formatTime(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Inline SVG sun icon for clear-sky conditions. */
function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="2" x2="12" y2="5" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="4.22" y1="4.22" x2="6.34" y2="6.34" />
      <line x1="17.66" y1="17.66" x2="19.78" y2="19.78" />
      <line x1="2" y1="12" x2="5" y2="12" />
      <line x1="19" y1="12" x2="22" y2="12" />
      <line x1="4.22" y1="19.78" x2="6.34" y2="17.66" />
      <line x1="17.66" y1="6.34" x2="19.78" y2="4.22" />
    </svg>
  );
}

function WeatherIcon({
  iconCode,
  className,
}: {
  iconCode?: string;
  className?: string;
}) {
  if (!iconCode) return <Cloud className={className} />;
  const code = iconCode.slice(0, 2);
  switch (code) {
    case "01":
      return <SunIcon className={className} />;
    case "02":
      return <CloudSun className={className} />;
    case "03":
    case "04":
      return <Cloud className={className} />;
    case "09":
    case "10":
      return <CloudRain className={className} />;
    case "11":
      return <CloudLightning className={className} />;
    case "13":
      return <CloudSnow className={className} />;
    case "50":
      return <CloudFog className={className} />;
    default:
      return <Cloud className={className} />;
  }
}

// ─── Stat chip ────────────────────────────────────────────────────────────────

interface StatChipProps {
  label: string;
  value: string;
  unit: string;
  icon: React.ComponentType<{ className?: string }>;
  loading?: boolean;
}

function StatChip({ label, value, unit, icon: Icon, loading }: StatChipProps) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <div className="flex items-center gap-1.5">
        <Icon className="h-4 w-4 shrink-0 text-text-muted" />
        <span className="text-xs font-medium text-text-muted truncate">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className={`font-mono text-lg font-bold text-text-primary transition-opacity duration-300 ${
            loading ? "animate-pulse opacity-40" : ""
          }`}
        >
          {loading ? "—" : value}
        </span>
        {unit && (
          <span className="text-xs text-text-muted font-mono">{unit}</span>
        )}
      </div>
    </div>
  );
}

// ─── Loading state ────────────────────────────────────────────────────────────

function WeatherCardLoading() {
  return (
    <div className="col-span-full flex items-center gap-3 rounded-xl border border-border-default bg-bg-surface p-4">
      <Cloud className="h-7 w-7 shrink-0 text-text-muted animate-pulse" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-muted animate-pulse">
          Fetching weather…
        </p>
      </div>
    </div>
  );
}

// ─── No-location empty state ──────────────────────────────────────────────────

function WeatherCardNoLocation({ projectId }: { projectId: string }) {
  return (
    <div className="col-span-full flex items-center justify-between gap-4 rounded-xl border border-border-default bg-bg-surface p-4">
      <div className="flex items-center gap-3">
        <CloudOff className="h-7 w-7 text-text-muted shrink-0" />
        <div>
          <p className="text-sm font-medium text-text-primary">
            Location not configured
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            Set your project&apos;s latitude &amp; longitude to enable local weather.
          </p>
        </div>
      </div>
      <Link
        href={`/workspace/settings?projectId=${projectId}`}
        className="flex items-center gap-1.5 shrink-0 rounded-md border border-border-default px-3 py-1.5 text-xs text-text-muted transition-colors hover:border-accent-primary hover:text-accent-primary"
      >
        <Settings className="h-3.5 w-3.5" />
        Configure
      </Link>
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────

function WeatherCardError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="col-span-full flex items-center justify-between gap-4 rounded-xl border border-border-default bg-bg-surface p-4">
      <div className="flex items-center gap-3">
        <CloudOff className="h-7 w-7 text-state-warning shrink-0" />
        <div>
          <p className="text-sm font-medium text-text-primary">
            Weather unavailable
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            Could not fetch weather data. Check your API key configuration.
          </p>
        </div>
      </div>
      <button
        onClick={onRetry}
        className="flex items-center gap-1.5 shrink-0 rounded-md border border-border-default px-3 py-1.5 text-xs text-text-muted transition-colors hover:border-accent-primary hover:text-accent-primary"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Retry
      </button>
    </div>
  );
}

// ─── Main card ────────────────────────────────────────────────────────────────

type CardState =
  | { phase: "loading" }
  | { phase: "no_location" }
  | { phase: "error" }
  | { phase: "ready"; data: WeatherData };

export function WeatherCard({ projectId }: { projectId: string }) {
  const [state, setState] = useState<CardState>({ phase: "loading" });
  const [isExpanded, setIsExpanded] = useState(false);

  const load = useCallback(async () => {
    setState({ phase: "loading" });
    const result = await getWeatherData(projectId);

    if (!result.success) {
      if (result.code === "NO_LOCATION") {
        setState({ phase: "no_location" });
      } else {
        setState({ phase: "error" });
      }
      return;
    }

    setState({ phase: "ready", data: result.data });
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Non-ready states are compact and non-interactive
  if (state.phase === "loading") return <WeatherCardLoading />;
  if (state.phase === "no_location")
    return <WeatherCardNoLocation projectId={projectId} />;
  if (state.phase === "error") return <WeatherCardError onRetry={load} />;

  const { data } = state;

  const chips: StatChipProps[] = [
    {
      label: "Temperature",
      value: String(data.tempC),
      unit: "°C",
      icon: Thermometer,
    },
    {
      label: "Humidity",
      value: String(data.humidity),
      unit: "%",
      icon: Droplets,
    },
    {
      label: "Cloud Cover",
      value: String(data.cloudCover),
      unit: "%",
      icon: Cloud,
    },
    {
      label: "Wind (Ext.)",
      value: String(data.windKph),
      unit: "km/h",
      icon: Wind,
    },
    {
      label: "Pressure",
      value: String(data.pressureHpa),
      unit: "hPa",
      icon: Gauge,
    },
    {
      label: "Sunrise",
      value: formatTime(data.sunriseEpoch),
      unit: "",
      icon: Sunrise,
    },
    {
      label: "Sunset",
      value: formatTime(data.sunsetEpoch),
      unit: "",
      icon: Sunset,
    },
  ];

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={isExpanded}
      onClick={() => setIsExpanded((prev) => !prev)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setIsExpanded((prev) => !prev);
        }
      }}
      className="col-span-full rounded-xl border border-border-default bg-bg-surface cursor-pointer select-none transition-colors duration-200 hover:border-accent-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
    >
      {/* ── Summary row (always visible) ── */}
      <div className="flex items-center gap-3 p-4">
        {/* Condition icon */}
        <WeatherIcon
          iconCode={data.iconCode}
          className="h-7 w-7 shrink-0 text-accent-primary"
        />

        {/* Condition + temperature */}
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-mono text-base font-bold text-text-primary truncate">
            {data.condition}
          </span>
          <span className="font-mono text-lg font-bold text-accent-primary shrink-0">
            {data.tempC}°C
          </span>
        </div>

        {/* City name */}
        {data.cityName && (
          <div className="flex items-center gap-1 text-text-muted ml-1 shrink-0">
            <MapPin className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">{data.cityName}</span>
          </div>
        )}

        {/* Spacer + chevron */}
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <span className="text-xs text-text-muted font-mono hidden sm:block">
            {isExpanded ? "Less" : "Details"}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-text-muted transition-transform duration-300 ${
              isExpanded ? "rotate-180" : "rotate-0"
            }`}
          />
        </div>
      </div>

      {/* ── Expandable detail panel ── */}
      <div
        className="overflow-hidden transition-all duration-300 ease-in-out"
        style={{ maxHeight: isExpanded ? "500px" : "0px" }}
        aria-hidden={!isExpanded}
      >
        {/* Divider */}
        <div className="h-px w-full bg-border-default" />

        {/* Stat chips */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 p-4 sm:grid-cols-4 lg:grid-cols-7">
          {chips.map((chip) => (
            <StatChip key={chip.label} {...chip} />
          ))}
        </div>
      </div>
    </div>
  );
}

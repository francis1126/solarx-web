"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useTelemetry } from "./telemetry-provider";

/**
 * Real-time power output line chart.
 * Renders the rolling chart data from TelemetryProvider.
 *
 * Styled to match the "Dark Technical" aesthetic:
 * - Electric green line (accent-primary)
 * - Muted grid lines (border-default)
 * - Dark tooltip (bg-surface)
 */
export function LiveChart() {
  const { chartData } = useTelemetry();

  if (chartData.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="font-mono text-sm text-text-muted">
          Waiting for telemetry data…
        </p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={chartData}
        margin={{ top: 8, right: 16, bottom: 4, left: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--border-default)"
          vertical={false}
        />
        <XAxis
          dataKey="time"
          stroke="var(--text-muted)"
          tick={{ fontSize: 11, fontFamily: "var(--font-mono)" }}
          tickLine={false}
          axisLine={false}
          minTickGap={50}
        />
        <YAxis
          stroke="var(--text-muted)"
          tick={{ fontSize: 11, fontFamily: "var(--font-mono)" }}
          tickLine={false}
          axisLine={false}
          domain={[0, "auto"]}
          width={40}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-default)",
            borderRadius: "0.5rem",
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
            color: "var(--text-primary)",
          }}
          labelStyle={{ color: "var(--text-muted)" }}
          formatter={(value) => [`${value} W`, "Power"]}
        />
        <Line
          type="monotone"
          dataKey="watts"
          stroke="var(--accent-primary)"
          strokeWidth={2}
          dot={false}
          activeDot={{
            r: 4,
            fill: "var(--accent-primary)",
            stroke: "var(--bg-base)",
            strokeWidth: 2,
          }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

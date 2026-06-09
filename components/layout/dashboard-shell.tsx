"use client";

import { Sidebar } from "./sidebar";
import { TopNavbar } from "./top-navbar";
import { TelemetryProvider } from "@/components/telemetry/telemetry-provider";
import { useSearchParams } from "next/navigation";

interface DashboardShellProps {
  children: React.ReactNode;
  user: { name: string; email: string };
}

/**
 * DashboardShell assembles the full authenticated layout:
 *   - Fixed left Sidebar (w-64, hidden on mobile)
 *   - Fixed top TopNavbar (responsive width)
 *   - Scrollable main content area (responsive padding)
 *
 * Wraps the entire shell in TelemetryProvider so both
 * TopNavbar (MQTT status) and workspace pages (live data)
 * share the same telemetry context.
 */
export function DashboardShell({ children, user }: DashboardShellProps) {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId") || "";

  return (
    <TelemetryProvider key={projectId} projectId={projectId}>
      <div className="min-h-screen bg-bg-base">
        <Sidebar />
        <TopNavbar user={user} />
        <main className="pl-0 md:pl-64 pt-16">
          <div className="min-h-[calc(100vh-4rem)] p-4 md:p-6">{children}</div>
        </main>
      </div>
    </TelemetryProvider>
  );
}

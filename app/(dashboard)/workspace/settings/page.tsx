import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { DataPortability } from "@/components/settings/data-portability";
import { ProjectDetailsForm } from "@/components/settings/project-details-form";
import { HardwareConfigForm } from "@/components/settings/hardware-config-form";
import { DeviceSettingsCard } from "@/components/settings/device-settings-card";
import { redirect } from "next/navigation";
import { requireActiveProject } from "@/lib/workspace";

interface PageProps {
  searchParams: Promise<{ projectId?: string }>;
}

export default async function SystemSettingsPage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const { projectId } = await searchParams;

  const { activeProject: project } = await requireActiveProject(
    session?.user?.id,
    projectId,
    "/workspace/settings"
  );

  // Ensure config exists (Atomic Upsert)
  const config = await prisma.systemConfig.upsert({
    where: { projectId: project.id },
    update: {},
    create: {
      projectId: project.id,
      stowWindSpeed: 45.0,
      lowBatteryLevel: 20.0,
      trackingMode: true,
    },
  });

  // Query claimed device if any
  const device = await prisma.device.findUnique({
    where: { projectId: project.id },
    select: { id: true, serialNumber: true },
  });

  return (
    <div className="flex flex-col gap-8 pb-10">
      <div>
        <h2 className="text-xl font-semibold text-text-primary">
          System Settings
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Manage your project configuration, hardware thresholds, and data portability.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="flex flex-col gap-8">
          <ProjectDetailsForm
            projectId={project.id}
            initialData={{
              name: project.name,
              description: project.description ?? undefined,
              latitude: project.latitude,
              longitude: project.longitude,
            }}
          />

          <DeviceSettingsCard
            projectId={project.id}
            device={device}
          />
        </div>

        <HardwareConfigForm
          projectId={project.id}
          initialData={{
            stowWindSpeed: config.stowWindSpeed,
            lowBatteryLevel: config.lowBatteryLevel,
            trackingMode: config.trackingMode,
            stowStartTime: config.stowStartTime,
            stowEndTime: config.stowEndTime,
            publishStatus: config.publishStatus as "SUCCESS" | "PENDING" | "FAILED",
            version: config.version,
            lastSyncAttempt: config.lastSyncAttempt,
          }}
        />
      </div>

      <div className="border-t border-border-default pt-8">
        <DataPortability projectId={project.id} />
      </div>
    </div>
  );
}

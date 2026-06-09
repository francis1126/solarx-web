import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { DeviceAddWizard } from "@/components/devices/device-add-wizard";
import { redirect } from "next/navigation";
import { requireActiveProject } from "@/lib/workspace";

interface PageProps {
  searchParams: Promise<{ projectId?: string }>;
}

export default async function AddDevicePage({ searchParams }: PageProps) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/sign-in");
  }

  const { projectId } = await searchParams;

  // requireActiveProject ensures the user has at least one project and redirects if not
  const { activeProject, projects } = await requireActiveProject(
    userId,
    projectId,
    "/devices/add"
  );

  const brokerUrl = process.env.MQTT_BROKER_URL || "mqtts://broker.solarx.local:8883";

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto py-8">
      <div>
        <h2 className="text-2xl font-bold text-text-primary">
          Add Hardware Tracker
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Connect your physical SolarX solar tracking hardware using Web Bluetooth.
        </p>
      </div>

      <div className="mt-4">
        <DeviceAddWizard
          projects={projects.map((p) => ({ id: p.id, name: p.name }))}
          initialProjectId={activeProject.id}
          brokerUrl={brokerUrl}
        />
      </div>
    </div>
  );
}

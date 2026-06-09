import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { BACKUP_VERSION, SolarXBackup } from "@/lib/data-service";

export async function GET(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const projects = await prisma.project.findMany({
    where: { 
      userId: userId 
    },
    include: {
      config: true,
      alerts: true,
    },
  });

  if (!projects || projects.length === 0) {
    return new NextResponse("No projects found", { status: 404 });
  }

  const backups: SolarXBackup[] = projects.map(project => ({
    version: BACKUP_VERSION,
    timestamp: new Date().toISOString(),
    project: {
      name: project.name,
      description: project.description,
      latitude: project.latitude,
      longitude: project.longitude,
    },
    config: {
      stowWindSpeed: project.config?.stowWindSpeed ?? 45.0,
      lowBatteryLevel: project.config?.lowBatteryLevel ?? 20.0,
      trackingMode: project.config?.trackingMode ?? true,
    },
    alerts: project.alerts.map((a) => ({
      type: a.type,
      severity: a.severity,
      message: a.message,
      resolved: a.resolved,
      createdAt: a.createdAt.toISOString(),
    })),
  }));

  const filename = `solarx-all-data-${new Date().toISOString().split("T")[0]}.json`;

  return new NextResponse(JSON.stringify(backups, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

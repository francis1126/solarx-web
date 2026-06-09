import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { BACKUP_VERSION, SolarXBackup } from "@/lib/data-service";

const ExportQuerySchema = z.object({
  projectId: z.string().min(1, "projectId is required"),
});

export async function GET(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = ExportQuerySchema.safeParse({
    projectId: searchParams.get("projectId"),
  });

  if (!parsed.success) {
    return new NextResponse("Missing projectId", { status: 400 });
  }

  const { projectId } = parsed.data;

  const project = await prisma.project.findFirst({
    where: { 
      id: projectId, 
      userId: userId 
    },
    include: {
      config: true,
      alerts: true,
    },
  });

  if (!project) {
    return new NextResponse("Project not found", { status: 404 });
  }

  const backup: SolarXBackup = {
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
  };

  const filename = `solarx-backup-${new Date().toISOString().split("T")[0]}.json`;

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

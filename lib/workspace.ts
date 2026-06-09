import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export async function requireActiveProject(
  userId: string,
  projectId: string | undefined,
  basePath: string
) {
  const projects = await prisma.project.findMany({
    where: { userId },
  });

  const activeProject = projects.find((p) => p.id === projectId);

  if (!activeProject) {
    if (projects.length > 0) {
      redirect(`${basePath}?projectId=${projects[0].id}`);
    } else {
      // Verify user exists to avoid foreign key violations on stale sessions (e.g. after DB reset)
      const userExists = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!userExists) {
        redirect("/sign-in?stale=true");
      }

      const newProject = await prisma.project.create({
        data: {
          userId,
          name: "My SolarX Station",
          description: "Default solar tracking project",
          config: {
            create: {
              stowWindSpeed: 12.5, // 12.5 m/s (~45 km/h)
              lowBatteryLevel: 20.0,
              trackingMode: true,
            },
          },
        },
      });
      redirect(`${basePath}?projectId=${newProject.id}`);
    }
  }

  return { activeProject, projects };
}

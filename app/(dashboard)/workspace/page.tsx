import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { WorkspaceClient } from "@/components/workspace/workspace-client";
import { requireActiveProject } from "@/lib/workspace";

interface PageProps {
  searchParams: Promise<{ projectId?: string }>;
}

export default async function WorkspacePage({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const { projectId } = await searchParams;

  const { activeProject } = await requireActiveProject(session?.user?.id, projectId, "/workspace");

  const config = await prisma.systemConfig.findUnique({
    where: { projectId: activeProject.id }
  });

  return <WorkspaceClient projectId={activeProject.id} config={config} />;
}

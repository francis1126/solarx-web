import { auth } from "@/lib/auth/auth";
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { AnalysisClient } from '@/components/analysis/analysis-client';
import { requireActiveProject } from '@/lib/workspace';

interface PageProps {
  searchParams: Promise<{ projectId?: string }>;
}

export default async function AnalysisPage({ searchParams }: PageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/sign-in');
  }

  const { projectId } = await searchParams;

  const { activeProject: project } = await requireActiveProject(
    session?.user?.id,
    projectId,
    '/workspace/analysis'
  );

  const alerts = await prisma.maintenanceAlert.findMany({
    where: {
      projectId: project.id,
      resolved: false,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <AnalysisClient projectId={project.id} alerts={alerts} />
    </div>
  );
}

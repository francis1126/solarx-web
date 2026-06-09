'use server';

import { auth } from "@/lib/auth/auth";
import { runAIAnalysis, AnalysisResult, getHistoricalYield, HistoricalYieldPoint } from "@/lib/analysis-service";
import { revalidatePath } from "next/cache";
import { ActionResponse } from "@/lib/types";
import prisma from "@/lib/prisma";

export async function executeAIAnalysisAction(projectId: string): Promise<ActionResponse<AnalysisResult>> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    const result = await runAIAnalysis(projectId);

    // Ensure the dashboard data is refreshed to show any new alerts
    revalidatePath('/workspace/analysis');

    return { success: true, data: result };
  } catch (error) {
    console.error('AI Analysis Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to run analysis';
    return { success: false, error: errorMessage };
  }
}

export async function fetchHistoricalYieldAction(
  projectId: string,
  window: '24h' | '7d' | '30d'
): Promise<ActionResponse<HistoricalYieldPoint[]>> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      return { success: false, error: "Project not found" };
    }

    const data = await getHistoricalYield(projectId, window);

    return { success: true, data };
  } catch (error) {
    console.error('Fetch Historical Yield Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch historical yield';
    return { success: false, error: errorMessage };
  }
}


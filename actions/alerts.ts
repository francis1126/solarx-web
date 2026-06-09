'use server';

import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { ActionResponse } from "@/lib/types";
import { Prisma } from "@/lib/generated/prisma";

export async function resolveAlert(alertId: string): Promise<ActionResponse> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    // Perform a single, atomic update that also verifies ownership
    await prisma.maintenanceAlert.update({
      where: {
        id: alertId,
        resolved: false,    // Only update if not already resolved
        project: {
          userId: userId // Strict data tenancy enforcement
        }
      },
      data: {
        resolved: true,
        activeKey: null, // Clear active key to allow future alerts of this type
      },
    });

    // Invalidate the analysis path - Next.js will automatically send
    // the updated Server Component data to the client.
    revalidatePath('/workspace/analysis');

    return { success: true, data: undefined };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return { success: false, error: 'Alert not found or already resolved' };
    }
    console.error('Resolve Alert Error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to resolve alert' };
  }
}

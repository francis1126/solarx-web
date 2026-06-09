"use server";

import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import { ActionResponse } from "@/lib/types";
import { signOut } from "./auth";
import { env } from "@/lib/env";

export async function deleteUserAccount(): Promise<ActionResponse<boolean>> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
  }

  try {
    // 1. Fetch all projects owned by the user
    const projects = await prisma.project.findMany({
      where: { userId },
      select: { id: true }
    });

    // 2. Delete InfluxDB telemetry data for each project
    if (env.INFLUXDB_URL && env.INFLUXDB_TOKEN && env.INFLUXDB_ORG && env.INFLUXDB_BUCKET) {
      for (const project of projects) {
        try {
          const deleteUrl = `${env.INFLUXDB_URL}/api/v2/delete?org=${encodeURIComponent(env.INFLUXDB_ORG)}&bucket=${encodeURIComponent(env.INFLUXDB_BUCKET)}`;
          
          // Using a predicate to delete data where projectId matches
          const body = {
            start: "1970-01-01T00:00:00Z",
            stop: new Date().toISOString(),
            predicate: `_measurement="telemetry" AND projectId="${project.id}"`
          };

          const response = await fetch(deleteUrl, {
            method: "POST",
            headers: {
              "Authorization": `Token ${env.INFLUXDB_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error(`Failed to delete InfluxDB data for project ${project.id}:`, errorText);
            // We log but continue, allowing the account deletion to proceed best-effort
          }
        } catch (influxError) {
          console.error(`Error deleting InfluxDB data for project ${project.id}:`, influxError);
        }
      }
    }

    // 3. Delete user from PostgreSQL (cascades to projects, configs, alerts, etc.)
    await prisma.user.delete({
      where: { id: userId }
    });

    // 4. Clear the session
    await signOut();

    return { success: true, data: true };
  } catch (error) {
    console.error("Account deletion error:", error);
    return { success: false, error: "Failed to delete account", code: "INTERNAL_ERROR" };
  }
}

"use server";

import { ActionResponse } from "@/lib/types";
import { auth } from "@/lib/auth/auth";
import { env } from "@/lib/env";
import prisma from "@/lib/prisma";

export interface MqttCredentials {
  url: string;
  username: string;
  password: string;
  prefix: string;
  telemetryTopic?: string;
  statusTopic?: string;
}

/**
 * Returns session-verified MQTT credentials and broker connection details.
 */
export async function getMqttCredentials(projectId: string): Promise<ActionResponse<MqttCredentials>> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return { success: false, error: "Unauthorized", code: "UNAUTHORIZED" };
    }

    // Verify project tenancy / ownership
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: { device: true },
    });
    if (!project) {
      return { success: false, error: "Project not found or unauthorized", code: "NOT_FOUND" };
    }

    // Parse env.MQTT_BROKER_URL with the URL API
    const brokerUrl = env.MQTT_BROKER_URL;
    let urlObj: URL;
    try {
      urlObj = new URL(brokerUrl.includes("://") ? brokerUrl : `mqtts://${brokerUrl}`);
    } catch (e) {
      console.error("Failed to parse MQTT broker URL:", e);
      return { success: false, error: "Invalid MQTT broker URL configuration", code: "CONFIGURATION_ERROR" };
    }

    // Check for explicit MQTT_BROKER_WS_URL env fallback
    const wsEnv = process.env.MQTT_BROKER_WS_URL;
    let wssUrl: string;
    if (wsEnv) {
      wssUrl = wsEnv;
      try {
        urlObj = new URL(wsEnv);
      } catch (e) {
        throw new Error(`Invalid MQTT_BROKER_WS_URL: ${wsEnv}`);
      }
    } else {
      // Map mqtt -> ws and mqtts -> wss, or preserve ws/wss
      const wsProtocol = urlObj.protocol === "mqtt:" || urlObj.protocol === "ws:" ? "ws:" : "wss:";
      let port = urlObj.port || "8884";
      if (port === "8883" && wsProtocol === "wss:") {
        port = "8884";
      } else if (port === "1883" && wsProtocol === "ws:") {
        port = "8083";
      }
      const pathname = urlObj.pathname === "/" || !urlObj.pathname ? "/mqtt" : urlObj.pathname;
      // Handle IPv6 hostnames properly (urlObj.hostname preserves brackets for IPv6)
      wssUrl = `${wsProtocol}//${urlObj.hostname}:${port}${pathname}`;
    }

    // Expose the requested symbols: host, cleanHost, hostWithoutPort, wssUrl
    const host = urlObj.href;
    const cleanHost = urlObj.host + urlObj.pathname;
    const hostWithoutPort = urlObj.hostname;

    // Restrict prefix to user's project
    const scopedPrefix = `${env.MQTT_TOPIC_PREFIX}/project/${projectId}`;
    
    // Determine topics depending on claimed device
    const device = project.device;
    const telemetryTopic = device 
      ? `telemetry/${device.serialNumber}`
      : `${scopedPrefix}/telemetry`;
    const statusTopic = device
      ? `status/${device.serialNumber}`
      : `${scopedPrefix}/status`;

    // Debug log to ensure the values are correct (host is sanitized to avoid printing credentials)
    const sanitizedHost = `${urlObj.protocol}//${urlObj.hostname}${urlObj.port ? ':' + urlObj.port : ''}`;
    console.log(`MQTT config: host=${sanitizedHost}, cleanHost=${cleanHost}, hostWithoutPort=${hostWithoutPort}, wssUrl=${wssUrl}, prefix=${scopedPrefix}, telemetryTopic=${telemetryTopic}, statusTopic=${statusTopic}`);

    return {
      success: true,
      data: {
        url: wssUrl,
        username: env.MQTT_USERNAME,
        password: env.MQTT_PASSWORD,
        prefix: scopedPrefix,
        telemetryTopic,
        statusTopic,
      },
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Failed to fetch MQTT credentials:", message);
    return {
      success: false,
      error: "Failed to fetch MQTT credentials",
      code: "INTERNAL_ERROR",
    };
  }
}


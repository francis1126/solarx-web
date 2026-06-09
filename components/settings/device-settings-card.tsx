"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { unclaimDevice } from "@/actions/device";
import { Cpu, Trash2, Settings, Bluetooth, Loader2 } from "lucide-react";
import Link from "next/link";

interface DeviceSettingsCardProps {
  projectId: string;
  device: {
    id: string;
    serialNumber: string;
  } | null;
}

export function DeviceSettingsCard({ projectId, device }: DeviceSettingsCardProps) {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  async function handleRemoveDevice() {
    if (!confirm("Are you sure you want to remove this hardware tracker? You will need to claim and provision it again to restore connectivity.")) {
      return;
    }

    setIsPending(true);
    try {
      const result = await unclaimDevice(projectId);
      if (result.success) {
        toast.success("Hardware tracker removed successfully");
        router.refresh();
      } else {
        toast.error(result?.error || "Failed to remove device");
      }
    } catch (error) {
      toast.error("An unexpected error occurred while removing the device");
      console.error(error);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="bg-bg-surface border-border-default">
      <CardHeader>
        <CardTitle className="text-text-primary flex items-center gap-2">
          <Cpu className="h-5 w-5 text-accent-primary" />
          Hardware Tracker Connection
        </CardTitle>
        <CardDescription className="text-text-muted">
          Manage the ESP32 S3 microcontroller associated with this station.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {device ? (
          <div className="space-y-4">
            <div className="rounded-md bg-bg-base border border-border-default p-4 space-y-3 text-sm">
              <div className="flex justify-between items-center border-b border-border-default pb-2">
                <span className="text-text-muted">Status:</span>
                <span className="text-accent-primary font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent-primary animate-pulse" />
                  Claimed & Linked
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Serial Number:</span>
                <span className="font-mono text-text-primary font-medium">{device.serialNumber}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">MQTT Username:</span>
                <span className="font-mono text-text-primary">{device.serialNumber}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href={`/devices/add?projectId=${projectId}`} className="flex-1">
                <Button className="w-full bg-accent-primary hover:opacity-90 text-black font-medium gap-2">
                  <Bluetooth className="h-4 w-4" /> Re-provision Device
                </Button>
              </Link>
              <Button
                variant="outline"
                onClick={handleRemoveDevice}
                disabled={isPending}
                className="border-state-error/20 bg-state-error/10 hover:bg-state-error/20 text-state-error gap-2"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Remove Device
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-center py-4">
            <p className="text-sm text-text-muted max-w-sm mx-auto">
              There is currently no physical hardware tracker claimed for this project array.
            </p>
            <Link href={`/devices/add?projectId=${projectId}`} className="inline-block mt-2">
              <Button className="bg-accent-primary hover:opacity-90 text-black font-medium gap-2">
                <Bluetooth className="h-4 w-4" /> Claim & Provision ESP32
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

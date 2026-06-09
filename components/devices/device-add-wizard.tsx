"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { claimDevice } from "@/actions/device";
import { ProvisioningCard } from "./provisioning-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, PlusCircle, Smartphone } from "lucide-react";

interface ProjectItem {
  id: string;
  name: string;
}

interface DeviceAddWizardProps {
  projects: ProjectItem[];
  initialProjectId?: string;
  brokerUrl: string;
}

export function DeviceAddWizard({ projects, initialProjectId, brokerUrl }: DeviceAddWizardProps) {
  const [step, setStep] = useState<"claim" | "provision">("claim");
  const [isPending, setIsPending] = useState(false);
  
  // Claimed device state
  const [deviceData, setDeviceData] = useState<{
    serialNumber: string;
    token: string;
    projectId: string;
  } | null>(null);

  const [serialNumber, setSerialNumber] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId || projects[0]?.id || "");

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!serialNumber) {
      toast.error("Serial number is required");
      return;
    }
    if (!selectedProjectId) {
      toast.error("Please select a project");
      return;
    }

    setIsPending(true);
    try {
      const result = await claimDevice(serialNumber, selectedProjectId);
      if (result.success) {
        toast.success("Device claimed successfully!");
        setDeviceData({
          serialNumber: result.data.serialNumber,
          token: result.data.mqttPassword,
          projectId: selectedProjectId,
        });
        setStep("provision");
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("An unexpected error occurred during device claim");
      console.error(error);
    } finally {
      setIsPending(false);
    }
  }

  if (step === "provision" && deviceData) {
    return (
      <div className="space-y-4">
        <ProvisioningCard
          serialNumber={deviceData.serialNumber}
          token={deviceData.token}
          brokerUrl={brokerUrl}
          projectId={deviceData.projectId}
        />
        <div className="text-center">
          <Button
            variant="ghost"
            onClick={() => setStep("claim")}
            className="text-text-muted hover:text-text-primary text-sm"
          >
            ← Back to Claim Device
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card className="bg-bg-surface border-border-default max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-text-primary flex items-center gap-2">
          <PlusCircle className="h-6 w-6 text-accent-primary" />
          Claim Hardware Tracker
        </CardTitle>
        <CardDescription className="text-text-muted">
          Associate an ESP32 S3 hardware tracker with your solar array project.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleClaim} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="project" className="text-text-primary">
              Target Project
            </Label>
            <select
              id="project"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              disabled={isPending}
              className="w-full rounded-md bg-bg-base border border-border-default px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="serialNumber" className="text-text-primary">
              Device Serial Number
            </Label>
            <Input
              id="serialNumber"
              placeholder="e.g. SN-ESP32-A1B2C3"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              disabled={isPending}
              className="bg-bg-base border-border-default text-text-primary font-mono"
            />
            <p className="text-xs text-text-muted">
              Enter the unique serial number of your hardware tracker.
            </p>

            <details className="text-xs text-text-muted mt-2 border border-border-default rounded-md bg-bg-base p-2.5 cursor-pointer select-none">
              <summary className="font-semibold text-text-primary hover:text-accent-primary transition-colors">
                How to find your Serial Number?
              </summary>
              <div className="mt-2 space-y-2 text-text-muted cursor-default">
                <p>
                  Since standard ESP32-S3 boards do not have printed serial numbers, you can find yours in one of two ways:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 pl-1">
                  <li>
                    <span className="text-text-primary font-medium">Bluetooth:</span> Power on the ESP32. Search for nearby Bluetooth devices in your system/phone. It will appear as <code className="text-accent-primary bg-bg-surface px-1 py-0.5 rounded font-mono">SolarX-Device-XXXXXX</code>. The last part (e.g., <code className="text-accent-primary bg-bg-surface px-1 py-0.5 rounded font-mono">A1B2C3</code>) is your device ID. Your serial number is <code className="text-text-primary font-mono bg-bg-surface px-1 py-0.5 rounded">SN-ESP32-A1B2C3</code>.
                  </li>
                  <li>
                    <span className="text-text-primary font-medium">Serial Monitor:</span> Connect the ESP32 to your computer via USB. Open a serial monitor (baud rate <code className="font-mono text-text-primary bg-bg-surface px-1 py-0.5 rounded">115200</code>) and press the reset button. The board prints the Serial Number in the boot log.
                  </li>
                </ol>
              </div>
            </details>
          </div>

          <Button
            type="submit"
            disabled={isPending || !serialNumber || !selectedProjectId}
            className="bg-accent-primary hover:opacity-90 text-black font-medium w-full mt-2"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Claiming Device...
              </>
            ) : (
              <>
                <Smartphone className="mr-2 h-4 w-4" />
                Claim & Continue
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

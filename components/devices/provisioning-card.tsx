"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Wifi, Bluetooth, CheckCircle2, AlertTriangle } from "lucide-react";
import Link from "next/link";

interface ProvisioningCardProps {
  serialNumber: string;
  token: string;
  brokerUrl: string;
  projectId: string;
}

// Propose standard BLE service and characteristic UUIDs for provisioning
const PROVISIONING_SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const PROVISIONING_CHARACTERISTIC_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

interface BluetoothDevice {
  gatt?: {
    connect(): Promise<BluetoothRemoteGATTServer>;
    disconnect(): void;
  };
}

interface BluetoothRemoteGATTServer {
  getPrimaryService(service: string): Promise<BluetoothRemoteGATTService>;
  disconnect(): void;
}

interface BluetoothRemoteGATTService {
  getCharacteristic(characteristic: string): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTCharacteristic {
  writeValue(value: BufferSource): Promise<void>;
}

interface BluetoothNavigator {
  bluetooth: {
    requestDevice(options: {
      filters: Array<{ name?: string; namePrefix?: string }>;
      optionalServices?: Array<string>;
    }): Promise<BluetoothDevice>;
  };
}

export function ProvisioningCard({
  serialNumber,
  token,
  brokerUrl,
  projectId,
}: ProvisioningCardProps) {
  const [ssid, setSsid] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [step, setStep] = useState<"configure" | "provisioning" | "success">("configure");

  // Check if Web Bluetooth is supported in the current browser
  const isBluetoothSupported =
    typeof navigator !== "undefined" && "bluetooth" in navigator;

  async function handleProvision() {
    if (!ssid) {
      toast.error("Wi-Fi SSID is required");
      return;
    }

    if (!isBluetoothSupported) {
      toast.error("Web Bluetooth is not supported in this browser.");
      return;
    }

    setIsPending(true);
    setStep("provisioning");

    let device: BluetoothDevice | null = null;
    try {
      toast.info("Requesting Bluetooth device...");
      
      const nav = navigator as unknown as BluetoothNavigator;
      device = await nav.bluetooth.requestDevice({
        filters: [{ namePrefix: "SolarX-Device" }],
        optionalServices: [PROVISIONING_SERVICE_UUID],
      });

      toast.info("Connecting to GATT server...");
      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error("Failed to connect to device GATT server");
      }

      toast.info("Discovering provisioning service...");
      const service = await server.getPrimaryService(PROVISIONING_SERVICE_UUID);
      
      toast.info("Locating write characteristic...");
      const characteristic = await service.getCharacteristic(
        PROVISIONING_CHARACTERISTIC_UUID
      );

      toast.info("Sending configuration payload...");
      const payload = {
        ssid,
        password: wifiPassword,
        brokerUrl,
        username: serialNumber,
        mqttPassword: token,
      };

      const encoder = new TextEncoder();
      const data = encoder.encode(JSON.stringify(payload));
      
      // Write payload in chunks or in one go depending on MTU (firmware should support writing)
      await characteristic.writeValue(data);

      toast.success("Credentials written successfully!");
      setStep("success");
    } catch (error: unknown) {
      console.error("BLE Provisioning error:", error);
      const message = error instanceof Error ? error.message : "Failed to provision device via BLE";
      toast.error(message);
      setStep("configure");
    } finally {
      if (device && device.gatt) {
        try {
          device.gatt.disconnect();
        } catch (e) {
          console.error("Error disconnecting BLE GATT:", e);
        }
      }
      setIsPending(false);
    }
  }

  if (step === "success") {
    return (
      <Card className="bg-bg-surface border-border-default max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle2 className="h-12 w-12 text-accent-primary" />
          </div>
          <CardTitle className="text-text-primary text-xl">Device Provisioned!</CardTitle>
          <CardDescription className="text-text-muted">
            The device has received the Wi-Fi credentials and MQTT tokens. It will now restart and connect.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md bg-bg-base border border-border-default p-4 space-y-2 text-sm text-text-primary">
            <div className="flex justify-between">
              <span className="text-text-muted">Serial Number:</span>
              <span className="font-mono">{serialNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Wi-Fi Network:</span>
              <span>{ssid}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Status:</span>
              <span className="text-accent-primary font-semibold flex items-center gap-1">
                <Wifi className="h-4 w-4" /> Connecting...
              </span>
            </div>
          </div>
          <div className="text-center pt-2">
            <Link href={`/workspace?projectId=${projectId}`}>
              <Button className="bg-accent-primary hover:opacity-90 text-black font-medium w-full">
                Go to Workspace Dashboard
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-bg-surface border-border-default max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-text-primary flex items-center gap-2">
          <Bluetooth className="h-6 w-6 text-accent-primary" />
          Provision Device
        </CardTitle>
        <CardDescription className="text-text-muted">
          Configure Wi-Fi and pair with your ESP32 controller.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isBluetoothSupported && (
          <div className="flex gap-3 rounded-md border border-state-warning/20 bg-state-warning/10 p-4 text-sm text-state-warning">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-medium">Browser Not Supported</p>
              <p className="text-xs mt-1 text-text-muted">
                Web Bluetooth is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Opera on Desktop/Android.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ssid" className="text-text-primary">
              Wi-Fi SSID
            </Label>
            <Input
              id="ssid"
              placeholder="e.g., MyHomeWiFi"
              value={ssid}
              onChange={(e) => setSsid(e.target.value)}
              disabled={isPending || !isBluetoothSupported}
              className="bg-bg-base border-border-default text-text-primary"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-text-primary">
              Wi-Fi Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={wifiPassword}
              onChange={(e) => setWifiPassword(e.target.value)}
              disabled={isPending || !isBluetoothSupported}
              className="bg-bg-base border-border-default text-text-primary"
            />
          </div>

          <div className="rounded-md bg-bg-base border border-border-default p-3 text-xs text-text-muted space-y-1">
            <div className="flex justify-between">
              <span>Device Username:</span>
              <span className="font-mono text-text-primary">{serialNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>MQTT Broker:</span>
              <span className="truncate text-text-primary max-w-[200px]" title={brokerUrl}>
                {brokerUrl}
              </span>
            </div>
          </div>

          <Button
            onClick={handleProvision}
            disabled={isPending || !isBluetoothSupported || !ssid}
            className="bg-accent-primary hover:opacity-90 text-black font-medium w-full mt-4"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Pairing & Provisioning...
              </>
            ) : (
              <>
                <Bluetooth className="mr-2 h-4 w-4" />
                Provision via Web Bluetooth
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

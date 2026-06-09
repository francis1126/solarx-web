"use client";

import { useForm, Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  SystemConfigSchema,
  SystemConfigPayload,
} from "@/lib/validations/settings";
import { updateSystemConfig, retrySystemConfigSync } from "@/actions/settings";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { useState, useEffect, startTransition } from "react";
import {
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

// ─── Types ────────────────────────────────────────────────────────────────────

interface HardwareConfigFormProps {
  projectId: string;
  initialData: SystemConfigPayload & {
    publishStatus: "SUCCESS" | "PENDING" | "FAILED";
    version: number;
    lastSyncAttempt?: Date | null;
  };
}

type PublishStatus = "SUCCESS" | "PENDING" | "FAILED";
type WindUnit = "ms" | "kmh";

// ─── Sub-components ───────────────────────────────────────────────────────────

function WindUnitToggle({
  windUnit,
  onChange,
}: {
  windUnit: WindUnit;
  onChange: (unit: WindUnit) => void;
}) {
  return (
    <ToggleGroup
      value={[windUnit]}
      onValueChange={(val) => {
        if (val && val.length > 0) onChange(val[0] as WindUnit);
      }}
      className="bg-bg-base rounded-md border border-border-default p-0.5"
    >
      <ToggleGroupItem
        value="ms"
        className="h-6 px-2 text-[10px] text-text-muted hover:text-text-primary data-[pressed]:bg-border-default data-[pressed]:text-text-primary aria-[pressed=true]:bg-border-default aria-[pressed=true]:text-text-primary transition-colors"
      >
        m/s
      </ToggleGroupItem>
      <ToggleGroupItem
        value="kmh"
        className="h-6 px-2 text-[10px] text-text-muted hover:text-text-primary data-[pressed]:bg-border-default data-[pressed]:text-text-primary aria-[pressed=true]:bg-border-default aria-[pressed=true]:text-text-primary transition-colors"
      >
        km/h
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

function SyncStatusBadge({
  publishStatus,
  version,
  isRetrying,
  onRetry,
}: {
  publishStatus: PublishStatus;
  version: number;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  const badge = {
    SUCCESS: (
      <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 gap-1">
        <CheckCircle2 className="h-3 w-3" /> Synced (v{version})
      </Badge>
    ),
    PENDING: (
      <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 gap-1">
        <Clock className="h-3 w-3" /> Syncing...
      </Badge>
    ),
    FAILED: (
      <Badge className="bg-red-500/10 text-red-500 border-red-500/20 gap-1">
        <AlertCircle className="h-3 w-3" /> Sync Failed
      </Badge>
    ),
  }[publishStatus];

  return (
    <div className="flex flex-col items-end gap-2">
      {badge}
      {(publishStatus === "FAILED" || isRetrying) && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
          className="h-7 text-xs gap-1 border-border-default"
        >
          {isRetrying ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          Retry Sync
        </Button>
      )}
    </div>
  );
}

function WindSpeedField({
  control,
  windUnit,
  onWindUnitChange,
}: {
  control: Control<SystemConfigPayload>;
  windUnit: WindUnit;
  onWindUnitChange: (unit: WindUnit) => void;
}) {
  return (
    <FormField
      control={control}
      name="stowWindSpeed"
      render={({ field }) => (
        <FormItem>
          <div className="flex items-center justify-between">
            <FormLabel className="text-text-primary">Stow Wind Speed</FormLabel>
            <WindUnitToggle windUnit={windUnit} onChange={onWindUnitChange} />
          </div>
          <FormControl>
            <Input
              type="number"
              step="0.01"
              {...field}
              value={
                field.value === null ||
                field.value === undefined ||
                Number.isNaN(field.value)
                  ? ""
                  : parseFloat(
                      (
                        windUnit === "kmh" ? field.value * 3.6 : field.value
                      ).toFixed(2)
                    )
              }
              onChange={(e) => {
                const val = e.target.value;
                if (val === "") {
                  field.onChange(0);
                } else {
                  const parsed = parseFloat(val);
                  if (Number.isNaN(parsed)) {
                    field.onChange(0);
                  } else {
                    // Convert back to m/s for storage when in km/h mode
                    field.onChange(windUnit === "kmh" ? parsed / 3.6 : parsed);
                  }
                }
              }}
              className="bg-bg-base border-border-default text-text-primary"
            />
          </FormControl>
          <FormDescription className="text-text-muted">
            Panels will automatically stow horizontal if wind exceeds{" "}
            {windUnit === "kmh"
              ? `${((field.value || 0) * 3.6).toFixed(1)} km/h`
              : `${(field.value || 0).toFixed(1)} m/s`}
            .
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function BatteryThresholdField({
  control,
}: {
  control: Control<SystemConfigPayload>;
}) {
  return (
    <FormField
      control={control}
      name="lowBatteryLevel"
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-text-primary">
            Low Battery Threshold (%)
          </FormLabel>
          <FormControl>
            <Input
              type="number"
              step="0.1"
              {...field}
              value={
                field.value === null ||
                field.value === undefined ||
                Number.isNaN(field.value)
                  ? ""
                  : field.value
              }
              onChange={(e) => {
                const val = e.target.value;
                if (val === "") {
                  field.onChange(0);
                } else {
                  const parsed = parseFloat(val);
                  field.onChange(Number.isNaN(parsed) ? 0 : parsed);
                }
              }}
              className="bg-bg-base border-border-default text-text-primary"
            />
          </FormControl>
          <FormDescription className="text-text-muted">
            Critical alert level for battery state-of-charge.
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function TrackingModeField({
  control,
}: {
  control: Control<SystemConfigPayload>;
}) {
  return (
    <FormField
      control={control}
      name="trackingMode"
      render={({ field }) => (
        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border-default p-4 bg-bg-base">
          <div className="space-y-0.5">
            <FormLabel className="text-base text-text-primary">
              Automatic Tracking
            </FormLabel>
            <FormDescription className="text-text-muted">
              {field.value
                ? "ESP32 is tracking the sun based on calculated azimuth/elevation."
                : "Manual mode: ESP32 awaits direct orientation commands."}
            </FormDescription>
          </div>
          <FormControl>
            <Switch
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          </FormControl>
        </FormItem>
      )}
    />
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function HardwareConfigForm({
  projectId,
  initialData,
}: HardwareConfigFormProps) {
  const [isPending, setIsPending] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [windUnit, setWindUnit] = useState<WindUnit>("ms");
  const router = useRouter();

  const [publishStatus, setPublishStatus] = useState<PublishStatus>(
    initialData.publishStatus
  );
  const [version, setVersion] = useState<number>(initialData.version);
  const [lastSyncAttempt, setLastSyncAttempt] = useState<
    Date | null | undefined
  >(initialData.lastSyncAttempt);

  const form = useForm<SystemConfigPayload>({
    resolver: zodResolver(SystemConfigSchema),
    defaultValues: {
      stowWindSpeed: initialData.stowWindSpeed,
      lowBatteryLevel: initialData.lowBatteryLevel,
      trackingMode: initialData.trackingMode,
      stowStartTime: initialData.stowStartTime ?? null,
      stowEndTime: initialData.stowEndTime ?? null,
    },
  });

  useEffect(() => {
    startTransition(() => {
      setPublishStatus(initialData.publishStatus);
      setVersion(initialData.version);
      setLastSyncAttempt(initialData.lastSyncAttempt);
      form.reset({
        stowWindSpeed: initialData.stowWindSpeed,
        lowBatteryLevel: initialData.lowBatteryLevel,
        trackingMode: initialData.trackingMode,
        stowStartTime: initialData.stowStartTime ?? null,
        stowEndTime: initialData.stowEndTime ?? null,
      });
    });
  }, [initialData]);

  async function onSubmit(values: SystemConfigPayload) {
    setIsPending(true);
    setPublishStatus("PENDING");
    try {
      const result = await updateSystemConfig(projectId, values);
      if (result.success && result.data !== false) {
        toast.success("Configuration saved and synced to hardware");
        setPublishStatus("SUCCESS");
      } else {
        toast.warning(
          "Configuration saved but MQTT sync failed. You can retry below."
        );
        setPublishStatus("FAILED");
      }
      setVersion((v) => v + 1);
      setLastSyncAttempt(new Date());
    } catch (error) {
      toast.error("Failed to update hardware configuration");
      console.error(error);
      setPublishStatus("FAILED");
    } finally {
      setIsPending(false);
      router.refresh();
    }
  }

  async function handleRetry() {
    setIsRetrying(true);
    setPublishStatus("PENDING");
    try {
      const result = await retrySystemConfigSync(projectId);
      if (result.success && result.data !== false) {
        toast.success("MQTT synchronization successful");
        setPublishStatus("SUCCESS");
      } else {
        toast.error("MQTT synchronization failed again");
        setPublishStatus("FAILED");
      }
      setLastSyncAttempt(new Date());
    } catch (error) {
      toast.error("Retry failed");
      console.error(error);
      setPublishStatus("FAILED");
    } finally {
      setIsRetrying(false);
      router.refresh();
    }
  }

  return (
    <Card className="bg-bg-surface border-border-default">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-text-primary">
            Hardware Configuration
          </CardTitle>
          <CardDescription className="text-text-muted">
            Set safety thresholds and operating modes for the ESP32 controller.
          </CardDescription>
        </div>
        <SyncStatusBadge
          publishStatus={publishStatus}
          version={version}
          isRetrying={isRetrying}
          onRetry={handleRetry}
        />
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <WindSpeedField
                control={form.control}
                windUnit={windUnit}
                onWindUnitChange={setWindUnit}
              />
              <BatteryThresholdField control={form.control} />
            </div>

            <TrackingModeField control={form.control} />

            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent-primary hover:opacity-90 text-black font-medium w-full md:w-auto"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save & Sync Hardware
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

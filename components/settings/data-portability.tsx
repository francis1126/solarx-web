"use client";

import { useState, useTransition } from "react";
import { Download, Upload, AlertCircle } from "lucide-react";
import { importBackup } from "@/actions/data-portability";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface DataPortabilityProps {
  projectId: string;
}

export function DataPortability({ projectId }: DataPortabilityProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleImport = () => {
    if (!file) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append("backupFile", file);

      const result = await importBackup(projectId, formData);

      if (result.success) {
        toast.success(`Successfully imported ${result.data.count} alerts and updated configuration.`);
        setFile(null); // Reset
      } else {
        toast.error(`Import failed: ${result.error}`);
      }
    });
  };

  return (
    <div className="grid gap-6">
      <Card className="bg-bg-surface border-border-default">
        <CardHeader>
          <CardTitle className="text-text-primary">Export Data</CardTitle>
          <CardDescription className="text-text-muted">
            Download your project configuration and maintenance alerts as a JSON backup.
            Telemetry time-series data is excluded to maintain optimal performance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => window.location.href = `/api/data/export?projectId=${projectId}`} className="bg-accent-primary hover:bg-accent-primary/90 text-black">
            <Download className="mr-2 h-4 w-4" />
            Download Backup
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-bg-surface border-border-default">
        <CardHeader>
          <CardTitle className="text-text-primary">Import Data</CardTitle>
          <CardDescription className="text-text-muted">
            Restore your project configuration and maintenance alerts from a JSON backup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-state-warning bg-state-warning/10 text-state-warning">
            <AlertCircle className="h-4 w-4 stroke-state-warning" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription className="text-state-warning/80">
              Importing a backup will overwrite your current configuration. Existing alerts will be merged.
            </AlertDescription>
          </Alert>
          
          <div className="flex items-center gap-4">
            <Input 
              type="file" 
              accept=".json" 
              onChange={handleFileChange}
              className="max-w-sm bg-transparent border-border-default text-text-primary"
            />
            
            <AlertDialog>
              <AlertDialogTrigger render={
                <Button 
                  disabled={!file || isPending}
                  variant="outline"
                  className="border-border-default text-text-primary hover:bg-border-default"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {isPending ? "Importing..." : "Restore"}
                </Button>
              } />
              <AlertDialogContent className="bg-bg-surface border-border-default">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-text-primary">Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription className="text-text-muted">
                    This action will overwrite your current configuration with the data from the uploaded backup file.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="border-border-default text-text-primary hover:bg-border-default">Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleImport}
                    className="bg-accent-primary hover:bg-accent-primary/90 text-black"
                  >
                    Continue
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

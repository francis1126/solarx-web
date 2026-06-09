"use client";

import { useState } from "react";
import { deleteUserAccount } from "@/actions/account";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { toast } from "sonner";
import { Download, Trash2, AlertTriangle } from "lucide-react";

export function AccountSettings() {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleExportData = () => {
    // Open the export endpoint which triggers a download
    window.location.href = "/api/data/export-all";
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteUserAccount();
      if (!res.success) {
        toast.error(res.error || "Failed to delete account");
        setIsDeleting(false);
      } else {
        toast.success("Account deleted successfully.");
        // The action will sign out and redirect
      }
    } catch (err) {
      toast.error("An unexpected error occurred.");
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Download className="w-5 h-5 text-primary" />
            Data Export
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Download a comprehensive backup of all your project configurations, telemetry data definitions, and maintenance alerts in JSON format.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleExportData} variant="outline" className="font-mono text-primary border-primary hover:bg-primary hover:text-primary-foreground">
            Export All Data
          </Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/50 bg-card">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Danger Zone
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Permanently delete your account and all associated projects, telemetry data, and configurations. This action cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger render={
              <Button variant="destructive" className="font-mono">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Account
              </Button>
            } />
            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-destructive">Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription className="text-foreground">
                  This action cannot be undone. This will permanently delete your account,
                  remove your data from our servers, and erase all associated projects and telemetry history from InfluxDB.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-border text-foreground hover:bg-accent hover:text-accent-foreground">Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {isDeleting ? "Deleting..." : "Yes, delete my account"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </>
  );
}

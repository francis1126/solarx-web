"use client";

import { useState } from "react";
import { useCookieConsent } from "./cookie-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export function CookieBanner() {
  const { showBanner, acceptAll, rejectNonEssential, savePreferences, preferences } = useCookieConsent();
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [tempAnalytics, setTempAnalytics] = useState(preferences.analytics);

  if (!showBanner && !isManageOpen) return null;

  const handleSavePreferences = () => {
    savePreferences({ essential: true, analytics: tempAnalytics });
    setIsManageOpen(false);
  };

  return (
    <>
      {showBanner && !isManageOpen && (
        <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6 flex justify-center">
          <div className="bg-card border border-border shadow-lg rounded-xl p-6 max-w-4xl w-full flex flex-col sm:flex-row items-center gap-4 animate-in slide-in-from-bottom-5">
            <div className="flex-1 space-y-1">
              <h3 className="text-lg font-semibold text-foreground">Cookie Preferences</h3>
              <p className="text-sm text-muted-foreground">
                We use cookies to ensure you get the best experience on our platform. Some cookies are essential for authentication (HttpOnly JWT), while others help us improve our telemetry and analytics.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0">
              <Button variant="outline" className="border-border hover:bg-accent" onClick={() => setIsManageOpen(true)}>
                Manage Preferences
              </Button>
              <Button variant="outline" className="border-border hover:bg-accent" onClick={rejectNonEssential}>
                Reject Non-Essential
              </Button>
              <Button onClick={acceptAll} className="bg-primary text-primary-foreground hover:bg-primary/90 font-mono">
                Accept All
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={isManageOpen} onOpenChange={setIsManageOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Manage Cookie Preferences</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Select which cookies you want to accept. Essential cookies cannot be disabled as they are required for the application to function.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="flex items-center justify-between space-x-2">
              <Label htmlFor="essential" className="flex flex-col space-y-1">
                <span className="text-foreground font-semibold">Essential Cookies</span>
                <span className="font-normal text-xs text-muted-foreground">
                  Required for secure authentication and session management.
                </span>
              </Label>
              <Switch id="essential" checked disabled />
            </div>
            <div className="flex items-center justify-between space-x-2">
              <Label htmlFor="analytics" className="flex flex-col space-y-1">
                <span className="text-foreground font-semibold">Analytics Cookies</span>
                <span className="font-normal text-xs text-muted-foreground">
                  Help us understand how you interact with the dashboard to improve performance.
                </span>
              </Label>
              <Switch 
                id="analytics" 
                checked={tempAnalytics} 
                onCheckedChange={setTempAnalytics} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="border-border hover:bg-accent" onClick={() => setIsManageOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePreferences} className="bg-primary text-primary-foreground hover:bg-primary/90">Save Preferences</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

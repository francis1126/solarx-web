"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface CookiePreferences {
  essential: true; // Always true, cannot be disabled
  analytics: boolean;
}

interface CookieContextType {
  hasConsent: boolean;
  preferences: CookiePreferences;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  savePreferences: (prefs: CookiePreferences) => void;
  showBanner: boolean;
  setShowBanner: (show: boolean) => void;
}

const CookieContext = createContext<CookieContextType | undefined>(undefined);

export function CookieProvider({ children }: { children: React.ReactNode }) {
  const [hasConsent, setHasConsent] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true,
    analytics: false,
  });

  useEffect(() => {
    // Check local storage on mount
    const stored = localStorage.getItem("solarx-cookie-consent");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setPreferences(parsed);
        setHasConsent(true);
      } catch (e) {
        // If parsing fails, show banner
        setShowBanner(true);
      }
    } else {
      setShowBanner(true);
    }
  }, []);

  const save = (prefs: CookiePreferences) => {
    localStorage.setItem("solarx-cookie-consent", JSON.stringify(prefs));
    setPreferences(prefs);
    setHasConsent(true);
    setShowBanner(false);
  };

  const acceptAll = () => save({ essential: true, analytics: true });
  const rejectNonEssential = () => save({ essential: true, analytics: false });
  const savePreferences = (prefs: CookiePreferences) => save(prefs);

  return (
    <CookieContext.Provider
      value={{
        hasConsent,
        preferences,
        acceptAll,
        rejectNonEssential,
        savePreferences,
        showBanner,
        setShowBanner,
      }}
    >
      {children}
    </CookieContext.Provider>
  );
}

export function useCookieConsent() {
  const context = useContext(CookieContext);
  if (context === undefined) {
    throw new Error("useCookieConsent must be used within a CookieProvider");
  }
  return context;
}

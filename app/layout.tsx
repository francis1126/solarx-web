import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { CookieProvider } from "@/components/privacy/cookie-provider";
import { CookieBanner } from "@/components/privacy/cookie-banner";

// Terra Design System typography
// Source of truth: templates/context/ui-context.md
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SolarX – Solar Monitoring & Tracking Dashboard",
  description:
    "Real-time solar monitoring and single-axis tracking system. Live telemetry, AI yield analysis, and emergency hardware controls.",
};

/**
 * Application root layout that provides the global HTML/body structure and the global Toaster component.
 *
 * @param children - The page content to render inside the layout
 * @returns The layout element containing the document html/body wrapper with the children and the Toaster
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <CookieProvider>
          {children}
          <CookieBanner />
          <Toaster />
        </CookieProvider>
      </body>
    </html>
  );
}

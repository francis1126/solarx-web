import { Sun, Activity, RotateCw, ShieldAlert } from "lucide-react";

/**
 * Render a responsive two-column authentication layout with a promotional left panel and a right content panel.
 *
 * The left panel (branding and feature list) is hidden below the `lg` breakpoint; the right panel centers `children` inside a constrained container for forms or other auth content.
 *
 * @param children - Content to render in the right panel (typically an authentication form or related UI)
 * @returns The JSX element for the authentication layout
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left Panel - Form */}
      <div className="flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-sm">
          {/* Logo visible only on small screens */}
          <div className="flex items-center gap-2.5 mb-10 lg:hidden justify-center bg-bg-surface/50 border border-border-default/40 rounded-xl px-5 py-3 w-fit mx-auto shadow-sm">
            <Sun className="h-7 w-7 text-accent-primary shrink-0 animate-pulse" />
            <span className="font-mono font-extrabold text-xl text-text-primary tracking-wider uppercase">SolarX</span>
          </div>
          {children}
        </div>
      </div>

      {/* Right Panel - Hidden on small screens */}
      <div className="hidden bg-card p-10 lg:flex flex-col border-l border-border items-left justify-center relative">
        <div className="absolute top-10 left-10 flex items-center gap-2.5">
          <Sun className="h-7 w-7 text-accent-primary shrink-0 animate-pulse" />
          <span className="font-mono font-extrabold text-xl text-text-primary tracking-wider uppercase">SolarX</span>
        </div>

        <div className="w-full max-w-md flex flex-col">
          <h1 className="text-4xl lg:text-4xl top-30 font-bold text-foreground mb-6 tracking-tight leading-tight">
            Solar Monitoring & Tracking Dashboard.
          </h1>
          <p className="text-muted-foreground text-md mb-12 leading-relaxed">
            Real-time telemetry, AI yield analysis, and emergency hardware controls. Protect your assets while maximizing energy output.
          </p>
          <ul className="space-y-8 text-left">
            <li className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-1 p-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-foreground font-semibold mb-1">Live telemetry & metrics</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">Monitor voltage, current, and power output across your entire solar array in real-time.</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-1 p-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                <RotateCw className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-foreground font-semibold mb-1">Single-axis tracking control</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">Optimize daily energy yield with AI-driven single-axis solar tracking algorithms.</p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-1 p-2.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-foreground font-semibold mb-1">Emergency hardware overrides</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">Instantly stow panels to safe angles during high winds and extreme weather conditions.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

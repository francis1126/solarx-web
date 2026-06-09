import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | SolarX",
  description: "Terms of Service and Acceptable Use for SolarX.",
};

export default function TermsOfServicePage() {
  return (
    <div className="max-w-4xl mx-auto py-12 px-6">
      <div className="prose prose-invert prose-green max-w-none">
        <h1 className="font-mono text-primary mb-8 tracking-tight">Terms of Service</h1>
        
        <p className="text-muted-foreground lead">
          Last Updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">1. Acceptance of Terms</h2>
          <p className="text-muted-foreground">
            By accessing or using the SolarX platform, you agree to be bound by these Terms of Service. If you disagree with any part of the terms, you do not have permission to access the service.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">2. Description of Service</h2>
          <p className="text-muted-foreground">
            SolarX provides a web-based dashboard for monitoring and managing single-axis solar tracking hardware. This includes real-time telemetry streaming via MQTT, historical data analysis, and remote hardware controls (such as emergency stow capabilities).
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">3. Acceptable Use of MQTT Broker</h2>
          <p className="text-muted-foreground">
            You are granted access to the SolarX MQTT broker solely for the purpose of connecting your registered hardware. You agree not to:
          </p>
          <ul className="text-muted-foreground space-y-2 list-disc ml-6">
            <li>Exceed reasonable rate limits for telemetry publishing (recommended maximum: 1Hz per device).</li>
            <li>Attempt to access or subscribe to topics belonging to other users or projects.</li>
            <li>Transmit malicious payloads, excessive payload sizes, or use the broker for non-SolarX related data transfer.</li>
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">4. Hardware Controls and Liability</h2>
          <div className="bg-destructive/10 border-l-4 border-destructive p-4 my-4">
            <h3 className="text-destructive font-semibold mt-0 mb-2">Important Disclaimer Regarding Physical Hardware</h3>
            <p className="text-muted-foreground text-sm mb-0">
              The remote hardware control features, including but not limited to the Emergency Stow function and automatic tracking modes, operate over internet and wireless protocols. SolarX cannot guarantee 100% uptime, latency-free transmission, or successful execution of commands.
            </p>
          </div>
          <p className="text-muted-foreground">
            <strong>Limitation of Liability:</strong> Under no circumstances shall SolarX, its creators, or its affiliates be held liable for any physical damage to solar panels, tracking motors, batteries, or associated property resulting from severe weather, hardware failure, network latency, or failure of the emergency stow system. You are solely responsible for ensuring your hardware has appropriate physical failsafes and local weather sensors independent of the SolarX cloud connection.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">5. Data Portability and Account Termination</h2>
          <p className="text-muted-foreground">
            You may terminate your account at any time via your Account Settings. Upon termination, your right to use the service immediately ceases, and your telemetry data and configurations will be permanently deleted in accordance with our Privacy Policy.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">6. Changes to Terms</h2>
          <p className="text-muted-foreground">
            We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will provide reasonable notice of any material changes. By continuing to access or use our service after those revisions become effective, you agree to be bound by the revised terms.
          </p>
        </section>
      </div>
    </div>
  );
}

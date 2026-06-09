import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | SolarX",
  description: "Privacy Policy and Data Governance for SolarX.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto py-12 px-6">
      <div className="prose prose-invert prose-green max-w-none">
        <h1 className="font-mono text-primary mb-8 tracking-tight">Privacy Policy</h1>
        
        <p className="text-muted-foreground lead">
          Last Updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">1. Introduction</h2>
          <p className="text-muted-foreground">
            Welcome to SolarX. We are committed to protecting your personal data and respecting your privacy. 
            This policy explains how we collect, use, process, and protect your information when you use our 
            solar monitoring and tracking dashboard, including IoT telemetry collection and AI analysis features.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">2. Data We Collect</h2>
          <ul className="text-muted-foreground space-y-2 list-disc ml-6">
            <li><strong>Account Data:</strong> Your name, email address, and authentication credentials (securely hashed).</li>
            <li><strong>IoT Telemetry Data:</strong> Information transmitted from your solar installations, including power output (watts), panel angle, wind speed, and battery levels.</li>
            <li><strong>Location Data:</strong> Geographical coordinates (latitude and longitude) of your projects to provide accurate AI weather and yield analysis.</li>
            <li><strong>Analytics:</strong> Aggregated usage data to help us improve the dashboard experience. (Opt-in required)</li>
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">3. How We Use Your Data</h2>
          <p className="text-muted-foreground">
            We use your data primarily to deliver the SolarX core services: tracking solar yield, managing automated hardware stowing during wind hazards, and providing predictive insights. Telemetry data is stored securely in time-series databases to offer you historical performance metrics.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">4. Your Rights (GDPR & CCPA)</h2>
          <p className="text-muted-foreground">
            You maintain full control over your data. Under applicable privacy laws, you have the right to:
          </p>
          <ul className="text-muted-foreground space-y-2 list-disc ml-6">
            <li><strong>Access and Export:</strong> Download a full JSON backup of your configurations, alerts, and telemetry history via your Account Settings.</li>
            <li><strong>Right to be Forgotten:</strong> Permanently delete your account and all associated telemetry data from our systems.</li>
            <li><strong>Manage Consent:</strong> Adjust your cookie and tracking preferences at any time.</li>
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">5. Data Retention and Security</h2>
          <p className="text-muted-foreground">
            We employ industry-standard security measures, including HTTPS/WSS encryption for MQTT data and bcrypt for password hashing. We retain your telemetry data only as long as your account is active or as necessary to provide predictive analysis. Once you delete your account, data is purged from our primary and time-series databases.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-foreground border-b border-border pb-2">6. Contact Us</h2>
          <p className="text-muted-foreground">
            If you have questions about this Privacy Policy or wish to exercise your data rights, please contact our Data Protection Officer at <a href="mailto:privacy@solarx.example.com" className="text-primary hover:underline">privacy@solarx.example.com</a>.
          </p>
        </section>
      </div>
    </div>
  );
}

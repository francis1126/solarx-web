read `AGENTS.md` first before you start.

# Feature 07: AI Maintenance Analysis

Implement the core intelligence layer of SolarX. This feature introduces a deterministic physics engine to analyze system performance by comparing real-time telemetry against predicted yield based on local weather conditions, generating proactive maintenance alerts when physical anomalies are detected.

## Requirements

1. **Weather Intelligence Integration**:
   - Integrate with a weather API (OpenWeatherMap or similar) to fetch real-time solar irradiance, cloud cover (%), and ambient temperature.
   - Use the `latitude` and `longitude` defined in the `Project` model for geo-specific accuracy.
   - **Security**: The API key must be securely accessed via the `WEATHER_API_KEY` environment variable.

2. **Deterministic Yield Prediction Engine**:
   - Implement a physics-based mathematical model to calculate the "Theoretical Max Yield" (Watts).
   - **Cosine Loss:** Calculate the Angle of Incidence (AOI) using current Sun Position (from `suncalc`) vs. Actual Panel Angle (from telemetry).
   - **Cloud Cover Derating:** Apply a non-linear reduction based on API cloud cover percentages.
   - **Temperature Derating:** Apply industry-standard efficiency loss (e.g., -0.4% per degree over 25°C) based on estimated cell temperature.

3. **Anomaly Detection & Alerting**:
   - **Baseline Comparison**: Compare actual `watts` (from PostgreSQL Telemetry) against the physics engine's predicted yield.
   - **Trigger Logic**: If `actual_yield < (predicted_yield * 0.70)` for more than 15 consecutive minutes during peak sun hours, trigger an `EFFICIENCY_DROP` alert.
   - **Spam Prevention (Gatekeeper Logic)**: Before inserting a new alert into PostgreSQL, query for existing alerts of the same type where `resolved == false`. **Do not** create a new alert if an unresolved one is currently active.

4. **AI Insights Dashboard**:
   - Build out the `/workspace/analysis` page.
   - **Visualization**: A dual-line chart showing "Expected Power" vs "Actual Power" over the last 24 hours.
   - **Status Cards**: Display "Current Efficiency (%)" and "Health Score".
   - **Actionable Recommendations**: List active alerts with human-readable advice.

## Technical Implementation

### 1. The Physics Engine (`lib/physics-engine.ts`)
A pure TypeScript utility file containing the mathematical formulas to ensure our prediction logic is deterministic and testable, completely separate from database or API logic.

### 2. Analysis Service (`lib/analysis-service.ts`)
The orchestrator. It fetches the weather using `process.env.WEATHER_API_KEY`, pulls the PostgreSQL average wattage, feeds data into the Physics Engine, and runs the Gatekeeper database check via Prisma to safely generate `MaintenanceAlert` records.

### Implementation Patterns
- **Environment Variables**: Store `WEATHER_API_KEY` in `.env.local` to ensure it is kept out of public version control.
- **Manual Execution**: Use a manual "Run AI Analysis" button on the dashboard that calls a Server Action to perform the heavy lifting. (This avoids Next.js serverless cron complexities during the capstone defense).
- **Caching**: Cache weather API responses for 15 minutes to stay within free-tier rate limits.
- **PostgreSQL Aggregation**: Query the database to get the average wattage over the 15-minute analysis window rather than raw per-second data.

### UI Components
- **Comparison Chart**: An area chart with two layers (Predicted vs. Actual).
- **Health Badge**: A custom component that changes color based on efficiency (Green > 90%, Yellow > 75%, Red < 75%).
- **Maintenance Feed**: A list of `MaintenanceAlert` components with "Mark as Resolved" actions.

## Dependencies
- `date-fns` (for time-window calculations)
- `suncalc` (for calculating sun position/elevation)
- `recharts` (for the analysis visualization)

## Check When Done
- [ ] `WEATHER_API_KEY` is present in `.env.local` and successfully authenticates the weather fetcher.
- [ ] Weather API integration successfully fetches irradiance and temperature for the project location.
- [ ] `physics-engine.ts` correctly applies cosine, cloud, and temperature derating mathematics.
- [ ] The Gatekeeper logic successfully prevents the creation of duplicate `EFFICIENCY_DROP` alerts if one is already unresolved.
- [ ] Analysis dashboard renders real-time comparison chart with dual data series.
- [ ] `npm run build` passes with zero type errors.
read `AGENTS.md` first before you start.

# Feature 06: Data Portability

Implement a robust data portability ecosystem for the SolarX dashboard, allowing users to export their system configuration and maintenance history to JSON and restore it from a backup.

## Requirements

1. **JSON Export**:
   - Generate a single JSON file containing:
     - Project metadata (name, description, location).
     - System configuration (thresholds, tracking mode).
     - Maintenance alert history.
   - File naming convention: `solarx-backup-YYYY-MM-DD.json`.
   - **Security**: Export must be strictly scoped to the authenticated user's session ID.

2. **JSON Import**:
   - Accept a `.json` file upload.
   - **Validation**: Validate the schema using Zod, including compatibility version checks.
   - **Security**: Ignore any `id` fields in the JSON; always map data to the current session's `userId`.
   - **Upsert Logic**: 
     - Update the existing Project and SystemConfig.
     - Append new MaintenanceAlerts (avoiding duplicates based on `type`, `message`, and `createdAt`).

     "update your schema.prisma file to add a composite unique constraint to the MaintenanceAlert model.

     model MaintenanceAlert {
       // ... existing fields ...
       
       @@unique([projectId, type, createdAt]) // Tells Postgres: "No two alerts of the same type can       happen at the exact same millisecond for the same project"
       @@map("maintenance_alerts")
     }"
   - Provide visual feedback (success/error toast) with detailed counts (e.g., "12 alerts imported").

3. **Data Integrity**:
   - Ensure the export includes all relational data defined in `prisma/schema.prisma`.
   - **Atomicity**: The entire import must be wrapped in a Prisma `$transaction`.
   - **Safety**: Show a confirmation dialog before overwriting current configuration.

## Technical Implementation

### Data Service (`lib/data-service.ts`)
Encapsulate logic for serialization and Zod-based validation.

```typescript
// Compatibility version for future-proofing
const BACKUP_VERSION = 1;

interface SolarXBackup {
  version: number; // For migration paths
  timestamp: string;
  project: {
    name: string;
    description?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  config: {
    stowWindSpeed: number;
    lowBatteryLevel: number;
    trackingMode: boolean;
  };
  alerts: Array<{
    type: "WIND_HAZARD" | "BATTERY_CRITICAL" | "EFFICIENCY_DROP" | "HARDWARE_FAULT";
    severity: "INFO" | "WARNING" | "CRITICAL";
    message: string;
    resolved: boolean;
    createdAt: string; // ISO String
  }>;
}
```

### Implementation Patterns
- **Export**: Use an API Route (`GET /api/data/export`) as it is better suited for triggering browser downloads.
- **Import**: Use **Next.js Server Actions** (`actions/data-portability.ts`) to handle the file upload and database transaction. This provides native CSRF protection and seamless integration with `useActionState`.
- **Zod Schema**: Use `.transform()` to convert ISO strings back into `Date` objects for Prisma.

### UI Components
- **Export Section**: A card in the Settings page with a "Download Backup" button and a note about telemetry data.
- **Import Section**: A file upload input with a "Restore" button that triggers an `AlertDialog` for confirmation.
- **Feedback**: Use `sonner` toasts for status updates.

### Notes
- **Telemetry Data**: This feature focuses on **Relational Data** (PostgreSQL metadata). High-frequency time-series telemetry data from the PostgreSQL `Telemetry` table is excluded from this JSON backup to prevent performance degradation and excessive file sizes. Telemetry backups should be handled separately via standard database tooling.

## Dependencies
- `zod` (for schema validation)
- `sonner` (for notifications)
- `lucide-react` (for icons)

## Check When Done
- [ ] Exported JSON contains all fields from `Project`, `SystemConfig`, and `MaintenanceAlert` models.
- [ ] Import ignores `id` fields in JSON and uses the authenticated session `userId`.
- [ ] Import validates the JSON schema and version using Zod.
- [ ] Import process is atomic (wrapped in a Prisma `$transaction`).
- [ ] UI provides a confirmation dialog before starting the restore process.
- [ ] `npm run build` passes with no type errors.

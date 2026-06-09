read `AGENTS.md` first before you start.

# Feature 08: System Configuration UI

Implement the System Configuration interface for the SolarX dashboard. This feature allows users to view and update their project metadata and hardware thresholds (wind speed stow limits, battery levels, and tracking modes). 

## Requirements

1. **Project Details Management**:
   - Create a form to update `name`, `description`, `latitude`, and `longitude`.
   - Update the `Project` model in the PostgreSQL database.

2. **Hardware Thresholds Management**:
    - Create a form to update `stowWindSpeed` (m/s), `lowBatteryLevel` (%), and `trackingMode` (Auto/Manual).
    - Update the `SystemConfig` model in the PostgreSQL database.
    - **Unit Normalization**: Input may be in m/s or km/h but must be normalized to m/s for storage.
    - **MQTT Sync Trigger**: Upon saving `SystemConfig`, publish the updated thresholds to the MQTT broker (topic `solarx/config`). 
    - **Failure Semantics**: If the MQTT publish fails, the system must record the failure, implement a retry strategy (exponential backoff, 3 attempts), and surface the status in the UI with a retry button.
    - **Idempotency**: Every configuration payload must include a `version` or `configId` + `timestamp` to prevent stale updates on the hardware.

3. **Validation & UX**:
    - Use `zod` and `react-hook-form` to validate inputs on the client and server.
      - Latitude: -90 to 90.
      - Longitude: -180 to 180.
      - `lowBatteryLevel`: 0–100 (%) as an integer or decimal (up to 1 place).
      - `stowWindSpeed`: 0.0–60.0 (m/s) with up to 2 decimal places.
    - Provide immediate visual feedback using `sonner` toasts and inline status indicators for MQTT synchronization.
    - Separate the forms into distinct cards on the settings page to match the "Dark Technical" Terra Design System (`bg-surface`, `border-default`).

## Technical Implementation

### Server Data Hydration
- Make `app/(dashboard)/workspace/settings/page.tsx` an asynchronous Server Component.
- Fetch the user's existing `Project` and `SystemConfig` records from Prisma based on the Clerk `userId`.
- Pass this data as `defaultValues` to the client-side form components so inputs are populated on load.

### Server Actions (`actions/settings.ts`)
- `updateProjectDetails(data: ProjectDetailsPayload)`
- `updateSystemConfig(data: SystemConfigPayload)`
- `updateSystemConfig` must:
  - Commit changes to PostgreSQL first.
  - Increment a `version` field.
  - Record `publishStatus` (PENDING/SUCCESS/FAILED).
  - Attempt to publish to `solarx/config`.
  - Handle failures with exponential backoff retries.
- Use `revalidatePath('/workspace/settings')` and `revalidatePath('/workspace')`.

### UI Components
- **Settings Layout**: Integrate forms into `app/(dashboard)/workspace/settings/page.tsx`.
- **Form Components**: `components/settings/project-details-form.tsx` and `components/settings/hardware-config-form.tsx`.
- **Sync Status**: Add a status badge and "Retry Sync" button to `HardwareConfigForm` that appears on `publishStatus === 'FAILED'`.

## Dependencies
- `react-hook-form` 
- `@hookform/resolvers/zod`
- `zod`
- `sonner`

## Check When Done
- [x] Forms for Project Details and Hardware Thresholds render correctly and are hydrated with existing database values.
- [x] `stowWindSpeed` is normalized to `m/s` before storage and validated between 0.0 and 60.0.
- [x] `lowBatteryLevel` is validated between 0 and 100.
- [x] Saving Hardware Thresholds commits to DB and triggers an idempotent MQTT publish with versioning.
- [x] MQTT publish failures are recorded in the DB and surfaced in the UI with a functional retry mechanism.
- [x] `npm run build` passes with zero type errors.

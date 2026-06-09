read `AGENTS.md` first before you start.

# Feature 12: Hardware Controls Panel

Add a collapsible **Hardware Controls** panel to the main workspace dashboard
(`/workspace`), directly below the telemetry bento-grid. The panel centralises
all operator-initiated hardware commands in one place: Emergency Stow, Tracking
Mode toggle (AUTO ↔ MANUAL), Manual Panel Angle, and a Scheduled Stow Window.

---

## Context

The workspace page currently shows live telemetry cards and a live power chart
but provides **no way to command the hardware from the dashboard**. The
`triggerEmergencyStow()` Server Action already exists in `actions/settings.ts`
with a tested MQTT `STOW` command payload, but it is not wired to any UI.
Similarly, `updateSystemConfig()` (also in `actions/settings.ts`) can change
`trackingMode`, but that form lives only in the Settings page — a separate
route the operator must navigate to under time pressure. This feature surfaces
the most critical controls on the dashboard itself, where the operator's eyes
already are.

A Prisma migration is required to add `stowStartTime` and `stowEndTime` as
nullable `String?` fields to `SystemConfig` so the ESP32 can read a scheduled
stow window from the config payload.

---

## Requirements

### 1. Panel Shell

- A `<Card>` titled **Hardware Controls** rendered below the second telemetry
  row in `components/workspace/workspace-client.tsx`.
- The card is **always visible** on the dashboard — it is not behind a sidebar
  nav link or a separate route.
- The card's `<CardHeader>` shows:
  - Title: "Hardware Controls"
  - Description: "Send commands directly to the solar array hardware."
  - A collapsible chevron (`ChevronDown` / `ChevronUp`) that toggles the
    `<CardContent>`. Default state: **expanded**.
- The collapse state persists only for the current session (local `useState`).
  No persistence to `localStorage` required.

### 2. Emergency Stow Button

- A prominent **destructive red** button: `bg-state-error text-white` with a
  `ShieldAlert` icon and label **"Emergency Stow"**.
- On click:
  1. Calls `triggerEmergencyStow(projectId)` — the **existing** Server Action.
  2. While the action is in-flight, shows `Loader2` spinner inside the button
     and `disabled={true}`.
  3. On success: `toast.success("Emergency stow command sent.")`.
  4. On failure: `toast.error(result.error)`.
- The button requires a **confirmation step**: clicking it once opens a
  shadcn `AlertDialog` ("Are you sure? This will immediately flatten all
  panels."). The destructive confirm button inside the dialog triggers the
  action.
- **Do NOT** move or remove the existing Emergency Stow call in settings — this
  is a new UI surface only.

### 3. Tracking Mode Toggle

- A row with:
  - Label: "Tracking Mode"
  - Sub-label: `text-xs text-text-muted` — "AUTO: system follows the sun.
    MANUAL: angle is set by operator."
  - A shadcn `Switch` component, right-aligned.
    - `checked={trackingMode}` (`true` = AUTO, `false` = MANUAL).
    - On toggle: calls `updateSystemConfig(projectId, { ...currentConfig, trackingMode: !trackingMode })`.
    - While the action is in-flight: switch is `disabled`.
    - On success: `toast.success("Tracking mode updated.")`.
    - On failure: `toast.error(result.error)` and revert the optimistic toggle.
- The current `trackingMode` value must be **hydrated server-side** from Prisma
  and passed as a prop to the client component — do not fetch it client-side.

### 4. Manual Panel Angle

- Only interactive when `trackingMode === false` (MANUAL). When `trackingMode`
  is `true` (AUTO):
  - The slider and input field are `disabled`.
  - A `Tooltip` from shadcn wraps them with the message:
    "Switch to MANUAL mode to control the panel angle directly."
- When enabled:
  - A `<Slider>` (from shadcn/ui) ranging **0–180°**, step `1`.
  - A read-only `<Input>` showing the current slider value with a `°` suffix,
    right-aligned next to the slider.
  - A **"Send"** `<Button>` that, on click:
    1. Calls `setAngleAction(projectId, angle)` — a **new** Server Action.
    2. While in-flight: button shows `Loader2`, is `disabled`.
    3. On success: `toast.success("Panel angle command sent.")`.
    4. On failure: `toast.error(result.error)`.
- Default slider value: the current `panelAngle` from the live telemetry
  context (`useTelemetry().data.panelAngle`). Falls back to `0` if telemetry
  is not yet connected.

### 5. Scheduled Stow Window

- Two time inputs: **Stow From** and **Stow Until** (HTML `<input type="time">`
  wrapped in shadcn `<Input>`).
- Below them, a "Save Schedule" `<Button>`.
- The schedule is stored in `SystemConfig.stowStartTime` and
  `SystemConfig.stowEndTime` (nullable `String?` — `"HH:mm"` format, `null`
  means disabled).
- A "Clear" link/button sets both fields to `null` (disabled).
- On save: calls `updateSystemConfig(projectId, { ...currentConfig, stowStartTime, stowEndTime })` — **reuses the existing action**, which already syncs the full config payload (including new fields) to MQTT. The ESP32 uses the schedule locally; no server-side cron is needed.
- Validation (Zod, same schema as Settings):
  - `stowStartTime` and `stowEndTime` must either both be `null` or both be
    valid `"HH:mm"` strings.
  - `stowEndTime` must be after `stowStartTime` (if both are provided).
- On success: `toast.success("Stow schedule saved.")`.
- On failure: `toast.error(result.error)`.
- Current schedule is **hydrated server-side** and passed as a prop.

---

## Technical Implementation

### Prisma Migration

Add two nullable fields to `SystemConfig`:

```prisma
stowStartTime   String?   // "HH:mm" local time, null = disabled
stowEndTime     String?   // "HH:mm" local time, null = disabled
```

Run `prisma migrate dev --name add-stow-schedule` after editing the schema.

### New Server Action

Add `setAngleAction(projectId: string, angle: number)` to `actions/settings.ts`:

```ts
// Validates angle is 0–180 (integer).
// Verifies session + project ownership.
// Publishes: { command: "SET_ANGLE", angle, timestamp }
// to `{PREFIX}/project/{projectId}/commands` (QoS 1, same pattern as STOW).
// Returns ActionResponse<boolean>.
```

Do **not** persist the angle to PostgreSQL — it is a transient hardware
command, not configuration state.

### `updateSystemConfig` & Zod Schema Changes

Extend `SystemConfigSchema` in `lib/validations/settings.ts`:

```ts
stowStartTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
stowEndTime:   z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
```

Add cross-field validation: if one is present both must be, and end > start.

The existing `attemptMQTTSync` helper already serialises all `SystemConfig`
fields in its payload — once the Prisma migration adds the new fields, they
will be included automatically.

### Workspace Page Hydration

Make `app/(dashboard)/workspace/page.tsx` fetch the current project's
`SystemConfig` and pass it as a prop to `WorkspaceClient`:

```ts
const config = await prisma.systemConfig.findUnique({ where: { projectId } });
return <WorkspaceClient config={config} />;
```

### `WorkspaceClient` Changes

- Accept `config: SystemConfig | null` as a prop.
- Add `HardwareControlsPanel` as a new sub-component in
  `components/workspace/hardware-controls-panel.tsx`.
- Render it below the second telemetry row, passing `projectId` and `config`.

### Files to Modify / Create

| File | Change |
|------|--------|
| `prisma/schema.prisma` | Add `stowStartTime String?`, `stowEndTime String?` to `SystemConfig` |
| `prisma/migrations/` | New migration: `add-stow-schedule` |
| `lib/validations/settings.ts` | Extend `SystemConfigSchema` with stow schedule fields + cross-field validation |
| `actions/settings.ts` | Add `setAngleAction()` |
| `app/(dashboard)/workspace/page.tsx` | Fetch `SystemConfig`, pass as prop to `WorkspaceClient` |
| `components/workspace/workspace-client.tsx` | Accept `config` prop, render `HardwareControlsPanel` |
| `[NEW] components/workspace/hardware-controls-panel.tsx` | All four control sections |

---

## Acceptance Criteria

- [ ] The Hardware Controls panel is visible on the `/workspace` page, below the
      telemetry bento-grid, and collapses/expands via the chevron.
- [ ] Clicking **Emergency Stow** opens a confirmation `AlertDialog`. Confirming
      publishes the `STOW` command and shows a success toast. Cancelling does nothing.
- [ ] The **Tracking Mode** toggle reflects the persisted DB value on page load.
      Toggling it calls `updateSystemConfig`, syncs to MQTT via the existing
      retry pipeline, and shows a toast.
- [ ] The **Manual Angle** slider is disabled (with tooltip) when `trackingMode`
      is AUTO, and enabled when MANUAL. Clicking "Send" publishes a `SET_ANGLE`
      command and shows a toast.
- [ ] The **Scheduled Stow** time inputs are pre-filled with the persisted
      `stowStartTime`/`stowEndTime` from the DB. Saving updates both fields
      and syncs the full config payload to MQTT.
- [ ] Saving a stow schedule with `stowEndTime` ≤ `stowStartTime` shows a
      validation error inline — the form does not submit.
- [ ] "Clear" sets both times to `null` and syncs the config.
- [ ] All commands show a Sonner toast on success and on failure.
- [ ] `npm run build` passes with zero TypeScript errors after the Prisma
      migration and generated client regeneration.
- [ ] `npm run test` remains green (no regressions).

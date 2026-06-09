read `AGENTS.md` first before you start.

# Feature 11: Historical Yield Chart

Replace the static mock chart on the AI Maintenance Analysis page with a real
PostgreSQL-backed historical area chart. Users will be able to select a 24 h, 7 d,
or 30 d look-back window and immediately see how actual power output compared
against the physics-engine's predicted yield for that period — alongside three
summary statistics that let them act on the data without mental arithmetic.

---

## Context

The `/workspace/analysis` page currently contains a `generateMock24hData()`
placeholder chart (from `lib/telemetry/mock-chart-data.ts`) that renders static,
randomly-generated data. Feature 07 already wired up the live AI analysis path
(PostgreSQL → physics engine → anomaly detection). Feature 11 closes the loop by
connecting the same PostgreSQL time-series store to the chart, giving users a
real window into historical performance.

---

## Requirements

### 1. Time-Range Quick-Select

- Three mutually exclusive toggle buttons rendered above the chart:
  **24 h** | **7 d** | **30 d**
- Default selection on page load: **24 h**.
- Switching selection fetches fresh data from PostgreSQL without a full page
  reload (client-side transition via `useTransition`).
- No custom date-range picker in this iteration. Keep the UI tight.

### 2. PostgreSQL Query

- Write a new function `getHistoricalYield(projectId, window)` in
  `lib/analysis-service.ts`.
- The `window` parameter is typed as `'24h' | '7d' | '30d'`.
- Use Flux `aggregateWindow()` to bucket the data:
  | Window | Bucket size |
  |--------|-------------|
  | 24 h   | 30 min      |
  | 7 d    | 6 h         |
  | 30 d   | 1 d         |
- Query both `watts` and `panelAngle` per bucket (mean).
- For each time bucket also calculate `expectedWatts` via the existing
  `calculateExpectedYield()` physics engine, using the project's
  `latitude`/`longitude` and the bucket's average `panelAngle`.
- Return an array of `HistoricalYieldPoint`:
  ```ts
  export interface HistoricalYieldPoint {
    time: string;       // ISO 8601, bucket start
    actual: number;     // mean watts for bucket
    expected: number;   // physics-engine prediction for bucket
  }
  ```
- **Graceful empty state**: If PostgreSQL returns no rows,
  return an empty array `[]`. Do **not** fall back to PostgreSQL snapshot data.
  The client renders a "No data available" state instead.

### 3. Server Action

- Add `fetchHistoricalYieldAction(projectId: string, window: '24h' | '7d' | '30d')`
  to `actions/ai-analysis.ts`.
- Follow the standard Server Action pattern already used in this codebase:
  - Validate session via `auth()`.
  - Verify project ownership via `prisma.project.findFirst({ where: { id, userId } })`.
  - Call `getHistoricalYield(projectId, window)`.
  - Return `ActionResponse<HistoricalYieldPoint[]>`.
- **No new API routes.** This action is the sole data-fetching boundary.

### 4. Chart Component

- In `components/analysis/analysis-client.tsx`:
  - Remove the `mockChartData` import and the `generateMock24hData()` call.
  - Add local state `window` (`'24h' | '7d' | '30d'`, default `'24h'`).
  - Add local state `chartData` (`HistoricalYieldPoint[]`, default `[]`).
  - On mount (and whenever `window` changes), call `fetchHistoricalYieldAction`
    inside a `useTransition` and update `chartData`.
  - Render the same Recharts `AreaChart` currently used by the mock chart:
    - X-axis key: `time` (formatted to `HH:mm` for 24 h, `MMM d` for 7 d/30 d).
    - Two `<Area>` series:
      - `expected` — stroke `#8884d8`, fill gradient `colorExpected` (purple).
      - `actual` — stroke `#facc15`, fill gradient `colorActual` (yellow).
    - Preserve existing gradient `<defs>`, `<CartesianGrid>`, `<Tooltip>`,
      `<XAxis>`, and `<YAxis>` styling so chart appearance is unchanged.
  - When `isPending` (transition in flight), show a subtle `opacity-50` overlay
    or `Loader2` spinner inside the chart container — do not unmount the chart.
  - When `chartData` is empty and not pending, show the empty state:
    ```
    <p className="text-text-muted text-sm text-center py-12">
      No telemetry data available for this period.
    </p>
    ```

### 5. Summary Statistics (Stat Chips)

Render three chips in a `flex gap-4` row **above** the chart, inside the same
`<Card>`:

| Chip | Formula | Unit |
|------|---------|------|
| **Total Energy** | `sum(actual_watts * bucket_hours)` | kWh |
| **Peak Power** | `max(actual_watts)` | W |
| **Avg Efficiency** | `mean(actual / expected) * 100` (skip buckets where expected = 0) | % |

- Compute all three values client-side from `chartData` (no extra server call).
- While data is loading show `"—"` as the value.
- Chip anatomy: a small `<Card>` or `<div>` with:
  - Label: `text-xs text-text-muted font-medium`
  - Value: `font-mono text-lg font-bold text-text-primary`
  - Unit: `text-xs text-text-muted`
- Must follow the existing Terra Design System tokens. No hardcoded hex values.

### 6. Time-Range Toggle Buttons

- Three `<Button variant="outline">` components in a `flex gap-2` row aligned
  to the right of the card header.
- Active button uses `bg-accent-primary text-black` to match the "Run AI Analysis"
  button style (already established in the codebase).
- Inactive buttons use `variant="outline"` default styling.
- Buttons are disabled while the transition is pending to prevent double-fetches.

---

## Technical Implementation

### Files to Modify

| File | Change |
|------|--------|
| `lib/analysis-service.ts` | Add `getHistoricalYield()` and export `HistoricalYieldPoint` interface |
| `actions/ai-analysis.ts` | Add `fetchHistoricalYieldAction()` |
| `components/analysis/analysis-client.tsx` | Replace mock chart; add time-range selector, stat chips, data fetching |
| `lib/telemetry/mock-chart-data.ts` | Delete (dead code once chart is live) |

### Implementation Notes

- **PostgreSQL query pattern**: Query the database `Telemetry` table using Prisma, scoped by `projectId` and the `timestamp` look-back boundaries.
  Group or average the data to match the bucket sizes.
- **Physics engine reuse**: `calculateExpectedYield()` already accepts
  `{ latitude, longitude, panelAngle, cloudCover, temperature, timestamp }`.
  For historical buckets, pass `cloudCover: 0` and `temperature: 25` as neutral
  defaults (no per-bucket weather API call — that would exceed rate limits).
  This keeps the expected line a clear *structural* baseline without per-day
  weather variance.
- **X-axis formatting**: Use the native `Date` object and
  `toLocaleTimeString` / `toLocaleDateString`. Do **not** re-add `date-fns`
  (it was removed as dead code in a previous cleanup session).
- **`useTransition` pattern**: Wrap the `fetchHistoricalYieldAction` call in
  `startTransition` so the UI stays responsive. The `isPending` flag from
  `useTransition` drives the loading overlay.

---

## Acceptance Criteria

- [ ] Switching time range to **24 h** fetches and renders real PostgreSQL telemetry data
      bucketed in 30-minute intervals.
- [ ] Switching time range to **7 d** fetches and renders data bucketed in 6-hour
      intervals.
- [ ] Switching time range to **30 d** fetches and renders data bucketed in 1-day
      intervals.
- [ ] The **actual** (yellow) and **expected** (purple) area series are visually
      distinguishable and correctly labelled in the chart tooltip.
- [ ] **Total Energy**, **Peak Power**, and **Avg Efficiency** stat chips display
      correct values derived from the fetched dataset.
- [ ] While data is loading, buttons are disabled and a loading indicator is shown
      inside the chart area.
- [ ] When PostgreSQL telemetry returns no rows, the chart container shows the empty-state
      message — the page does not crash.
- [ ] The static mock data import from `lib/telemetry/mock-chart-data.ts` is
      fully removed.
- [ ] No hardcoded hex values. All colours use `var(--*)` CSS tokens or Tailwind
      utility classes mapped to the Terra Design System.
- [ ] `npm run build` passes with zero TypeScript errors.
- [ ] `npm run test` passes (all existing Vitest suites remain green; no new
      test suite is required for this feature unless `getHistoricalYield` contains
      non-trivial branching logic that warrants unit coverage).

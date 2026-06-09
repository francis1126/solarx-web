read `AGENT.md` before starting.

we're implementing the real-time telemetry service for SolarX. this includes the data pipeline from MQTT, mock data for development, and the live dashboard visualization.

### implement telemetry pipeline

- create `lib/mqtt.ts`:
    - setup a singleton MQTT client using `mqtt` library
    - handle connection to the broker (use env vars for host, port, username, password)
    - subscribe to telemetry topics (e.g., `solarx/telemetry/#`)
    - parse incoming JSON payloads and validate with `zod`
- create a mock data generator:
    - a utility to publish simulated telemetry data to MQTT (or a local emitter) when in development mode
    - simulate realistic sun movement (angle), varying wattage, and gusty wind speeds

### real-time data integration

- create `components/telemetry/telemetry-provider.tsx`:
    - a Client Component providing real-time data via React Context or a custom hook
    - use `useSyncExternalStore` or simple state + `useEffect` to bridge MQTT/Websocket events to React
- update `app/(dashboard)/workspace/page.tsx`:
    - replace bento-grid placeholders with live `TelemetryCard` components
    - show live values for: **Wattage**, **Wind Speed**, **Panel Angle**, and **Battery Level**
    - use the `TelemetryProvider` to supply data

### live visualization

- create `components/telemetry/live-chart.tsx`:
    - implement a real-time line chart for Power Output (Watts) over time
    - use `recharts` (standard with shadcn/ui patterns) or a similar lightweight library
    - ensure it follows the "Dark Technical" theme (electric green lines, muted grids)
- integrate the chart into the main dashboard bento-grid

### connection status

- update `components/layout/top-navbar.tsx`:
    - connect the MQTT status indicator to the actual connection state (Connected, Disconnected, Connecting)
    - use appropriate colors: `state-success` for connected, `state-error` for disconnected

### styling constraints

- ONLY use CSS variables defined in `app/globals.css`
- ensure charts and cards are high-contrast and readable for field use
- maintain the "Dark Technical" aesthetic (no gradients, sharp borders)

### dependencies

- install `mqtt` for client-side/server-side communication
- install `recharts` for data visualization
- install `zod` for payload validation

### check when done

- dashboard shows live-updating numbers from the mock generator
- power chart updates in real-time without full page refreshes
- MQTT status indicator correctly reflects the connection state
- `npm run build` passes with zero errors

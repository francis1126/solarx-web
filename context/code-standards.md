# Code Standards

## General
- Keep modules single-purpose. The code that reads the anemometer should not be the same code that calculates the sun's position.
- Never trust the network. Assume Wi-Fi will drop and MQTT messages will fail.
- Fix root causes. If a motor twitches, fix the signal noise in the hardware, do not write software delays to mask it.

## TypeScript
- **Strict Mode**: Required throughout the Next.js project. No exceptions.
- **Zero-Tolerance for `any`**: The `any` type is strictly forbidden in all source and test files. Instead:
  - Use `unknown` for data boundaries (e.g. JSON parsing, incoming requests, or API responses) and narrow types via Zod parse checks or custom type guards.
  - Never type catch block errors as `any`. Stick to `unknown` (or omit the type annotation which defaults to `unknown` in strict mode), and use `instanceof Error` or type check functions to narrow down your error logs safely before processing them.
  - Type-cast mocks or external objects using strict interfaces (e.g., `Partial<Type>` or `as unknown as Type`) rather than bypassing type-checking.
- **Next.js (App Router)**: Default to Server Components. Use `"use client"` only for real-time or interactive components.
- **Auth Session Access**: Always use `import { auth } from "@/lib/auth/auth"` and `const session = await auth()` to read session state on the server. The legacy `lib/auth/session.ts` has been completely deleted.
- **Validate Data at Boundaries**: All incoming data at system entry points (API payloads, MQTT messages, DB queries) must be validated (e.g., using Zod) before logic execution.
- **Async Signatures**: All stubbed or interface methods that will eventually perform asynchronous I/O (like MQTT publish) MUST return a `Promise` (e.g., `Promise<void>`) even if the current stub is synchronous. This prevents breaking `await` and retry logic in caller functions.

### Type System & Signature Standards

- **Boxed Primitive Types**: Never use the types `Number`, `String`, `Boolean`, `Symbol`, or `Object`. These refer to non-primitive boxed objects that are almost never used appropriately in JavaScript.
  ```typescript
  /* WRONG */
  function reverse(s: String): String;
  
  /* OK */
  function reverse(s: string): string;
  ```
  Instead of `Object`, use the non-primitive `object` type.

- **Generics**: Never declare a generic type parameter that is not used in the type definition or signature.

- **Use of `any`**: In cases where you do not know the type, or when you want to accept anything because you will be blindly passing it through without interacting with it, use `unknown` instead of `any`.

- **Callback return types**: Use the return type `void` (not `any`) for callbacks whose return value will be ignored. This prevents accidental unchecked usage of the return value:
  ```typescript
  /* WRONG */
  function fn(x: () => any) {
    x();
  }
  
  /* OK */
  function fn(x: () => void) {
    x();
  }
  ```

- **Callback parameters**: Do not write optional parameters in callbacks unless required. Write callback parameters as non-optional:
  ```typescript
  /* WRONG */
  interface Fetcher {
    getObject(done: (data: unknown, elapsedTime?: number) => void): void;
  }
  
  /* OK */
  interface Fetcher {
    getObject(done: (data: unknown, elapsedTime: number) => void): void;
  }
  ```

- **Callback Overloads**: Do not write separate overloads that differ only on callback arity. Write a single overload using the maximum arity.

- **Function Overload Ordering**: Sort overloads by putting the more specific signatures before the more general signatures:
  ```typescript
  /* WRONG */
  declare function fn(x: unknown): unknown;
  declare function fn(x: HTMLElement): number;
  declare function fn(x: HTMLDivElement): string;
  
  /* OK */
  declare function fn(x: HTMLDivElement): string;
  declare function fn(x: HTMLElement): number;
  declare function fn(x: unknown): unknown;
  ```

- **Function Overloads vs Optional Parameters**: Do not write several overloads that differ only in trailing parameters. Use optional parameters instead:
  ```typescript
  /* WRONG */
  interface Example {
    diff(one: string): number;
    diff(one: string, two: string): number;
    diff(one: string, two: string, three: boolean): number;
  }
  
  /* OK */
  interface Example {
    diff(one: string, two?: string, three?: boolean): number;
  }
  ```

- **Function Overloads vs Union Types**: Do not write overloads that differ by type in only one argument position. Use union types instead:
  ```typescript
  /* WRONG */
  interface Moment {
    utcOffset(): number;
    utcOffset(b: number): Moment;
    utcOffset(b: string): Moment;
  }
  
  /* OK */
  interface Moment {
    utcOffset(): number;
    utcOffset(b: number | string): Moment;
  }
  ```

## Next.js (App Router)
- Default to Server Components for layouts, standard data fetching, and static UI.
- Use `"use client"` exclusively for components that require real-time state updates (like the live telemetry charts) or browser interactivity (like the "Emergency Stow" button).
- Keep API route handlers focused on a single responsibility (e.g., one route for triggering ML analysis, another for data export). For client-initiated data fetches that require session verification, prefer **Server Actions** over API routes to avoid new HTTP surface area.
- **Server Action Cache Invalidation**: When a Server Action mutates database state, use `revalidatePath` (or `revalidateTag`) directly within the server action to clear the Next.js Data Cache. This automatically pushes updated data to the Client Components without requiring `router.refresh()` or explicit client-side sync logic. For instant UI feedback on slow networks, pair this with React's `useOptimistic` hook.

## Error Handling
- **Standardized Responses:** All REST API routes and Server Actions must return a predictable response shape. Never throw raw errors directly to the client.
    - Use a strict type format: `type ActionResponse<T> = { success: true; data: T } | { success: false; error: string; code?: string }`.
- **Graceful Degradation:** Apply context-specific fallback strategies for database and telemetry query failures:
  - **Live Telemetry Dashboard** (current session data): Fall back to the PostgreSQL `TelemetrySnapshot` table, clearly indicating telemetry is stale rather than crashing the dashboard.
  - **Historical Queries** (time-range chart): Return an empty array `[]` and render an empty-state message in the UI if PostgreSQL telemetry retrieval fails.

## Environment & Configuration
- **Strict Env Validation:** All environment variables (MQTT URIs, DB connection strings, API keys) must be validated at application startup using a Zod schema (e.g., in an `env.ts` file). If a variable is missing or malformed, the build or server startup must fail immediately with a descriptive error.
- **Browser Env Guard:** `lib/env.ts` must check `typeof window === "undefined"` before running any Zod `.parse()` on server-only variables. Omitting this guard will crash the Next.js browser bundle because `process.env.DATABASE_URL` does not exist client-side.

## Testing
- **Core Logic (Unit Tests):** All math, data parsing, and physics engines must have 100% test coverage (e.g., using Vitest). Pure functions are non-negotiable.
- **External Side-Effects:** Never connect to the real MQTT broker or live databases in standard test suites. Enforce strict mocking for external hardware and network interfaces.
- **UI Safety:** Write integration tests targeting accessibility roles for critical UI elements (e.g., verifying the "Emergency Stow" button accurately fires its callback payload).
- **Test Organization**: All unit and integration test files must be centralized under the root `__TEST__/` directory using `@/` path alias imports for clean structure.

## Prisma & Database
- **Atomic Operations**: Always prefer atomic operations over read-then-write patterns to avoid race conditions. Use `prisma...upsert()` instead of `findUnique` followed by `create`.
- **Custom Output Paths**: We use a custom output path for the generated Prisma client (`@/lib/generated/prisma`). When importing generated types (e.g., `SystemConfig`), always import directly from this custom path, NOT from the default `@prisma/client`.

## C++ / ESP32 Firmware (Hardware Standard)
- Never use `delay()`. It blocks the entire processor. Use non-blocking `millis()` timers for all sensor polling and MQTT publishing.
- The wind fail-safe logic must execute in the main loop and have highest priority over Wi-Fi reconnection or data logging.
- Use hardware interrupts for the anemometer if it relies on pulse counting, ensuring you never miss a rotation.
- **Hardware Watchdog:** Mandate the use of the ESP32 Hardware Watchdog Timer (WDT). If the main loop hangs due to an unforeseen memory leak or a blocked network socket, the WDT must automatically trigger a hard reset to restore the system.
- **Memory Management:** Forbid the use of dynamic memory allocation (`new`, `malloc`, or `String` concatenation) in the main loop to prevent heap fragmentation, which will inevitably crash long-running firmware. Use static buffers and `char` arrays instead.

## Styling
- Use Tailwind CSS utility classes. Avoid writing custom CSS files unless strictly necessary for complex animations.
- **CSS Variables & Theming**: Never use arbitrary value syntax with CSS variables (e.g., `bg-[var(--bg-surface)]`). Instead, rely on Tailwind v4's native integration by defining your variables in the `@theme inline` block in `globals.css` and using standard utility classes (e.g., `bg-bg-surface`).
- Use shadcn/ui components for consistent, accessible UI elements. Do not reinvent standard buttons or modals.
- Define a consistent color palette directly in your `globals.css` using the Tailwind v4 `@theme` block (e.g., map `--color-destructive` for the stow button, `--color-success` for normal operation).

## API Routes & MQTT Communication

### General
- Validate and parse all incoming MQTT payloads before the backend processes them.
- Enforce authentication and role checks before executing the "Emergency Stow" command via MQTT.
- Ensure the Next.js backend handles MQTT connection drops gracefully without crashing the web server.

### Isomorphic MQTT Rules (Feature 10)
- **No module-level connections**: `lib/mqtt.ts` must never connect to the broker at import time. All connections are created at call time to avoid stale singletons across serverless function invocations.
- **Server actions → short-lived publish**: `updateSystemConfig`, `triggerEmergencyStow`, and any other write action must follow the pattern: `connect → publish (QoS 1) → await ack → disconnect`. Do not cache the connection.
- **Browser → persistent subscription**: `TelemetryProvider` creates one persistent client per `projectId`. The client must reconnect with exponential backoff starting at 1 000 ms, capped at 10 000 ms.
- **Credentials via Server Action only**: The browser must never read `MQTT_*` env vars directly. Call `getMqttCredentials()` (a session-verified Server Action in `actions/mqtt.ts`) once on mount, then pass the returned `{ url, username, password }` into the `mqtt.connect()` call.
- **Stable Client ID**: The browser client ID must be `solarx-client-{projectId}-{uuid}` where the UUID is generated once and persisted in `localStorage`. `clean: false` must be set so the broker remembers subscriptions across brief disconnects.
- **Topic namespace**: Always use the configured `MQTT_TOPIC_PREFIX` env var (default `solarx`) as the root. Format: `{PREFIX}/project/{projectId}/{channel}`. Valid channels: `telemetry`, `commands`, `status`.

## Data and Storage
- Time-Series Data: Historical sensor telemetry (watts, wind speed, panel angle, battery SOC) is stored directly in the `Telemetry` table in PostgreSQL.
- Relational Data: User accounts, system configuration, projects, and maintenance alerts are stored in PostgreSQL.
- Optimization: Always query telemetry data with strict indexing on `[projectId, timestamp]`. Limit raw telemetry lookbacks to prevent query performance degradation.

## File Organization
- `app/` — Next.js pages, layouts, and API routes.
- `components/` — Reusable UI elements (charts, buttons, cards).
- `lib/` — Shared utilities, Prisma client instantiation, and the MQTT backend client logic.
- `firmware/` — The complete ESP32 C++ codebase (e.g., main.cpp, sensor headers).
- `prisma/` — PostgreSQL database schema and migration files.
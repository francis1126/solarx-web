## Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

**Phase 10: Completed — Database Consolidation (Drop InfluxDB)**

## Current Goal

- Remove InfluxDB and migrate telemetry data storage entirely to PostgreSQL.

## In Progress
- None.

## Next Up
- System integration testing and staging deployment verification.

- **Hardware Configuration Card Accessibility & Usability Fixes** (2026-06-09) — Addressed accessibility, color contrast, and UX alignment on the settings forms:
  - Updated all action buttons utilizing `bg-accent-primary` (electric green) — including "Save & Sync Hardware", "Save Changes", "Claim & Provision", and "Re-provision Device" — to use high-contrast `text-black` instead of low-contrast `text-white` to meet visibility standards.
  - Corrected `WindUnitToggle` styling to ensure unselected toggle options use a legible `text-text-muted` color that transitions to `text-text-primary` on hover, and selected option states clearly stand out with `bg-border-default` and `text-text-primary`.
  - Refactored the Wind Speed Field helper text to dynamically update and display the threshold in the active unit (`m/s` or `km/h`) selected by the user.

- **Code Standards Compliance & Security Hardening** (2026-06-09) — Addressed all code standard violations, security vulnerabilities, and firmware inefficiencies:
  - Hashed MQTT device credentials in the database using bcrypt (`Device.mqttPasswordHash`) and ensured plaintext credentials are never read back or logged.
  - Implemented non-blocking WiFi and MQTT reconnection logic using `millis()` in ESP32 firmware to prevent blocking wind safety override routines.
  - Enforced TLS verification for Prisma database connections by default and enabled local self-signed certificate overrides.
  - Wrapped non-atomic verification token database operations in Prisma transaction.
  - Implemented Zod boundary validations for settings commands, device provisioning, and data export endpoints.
  - Resolved React linter warnings and improved BLE GATT disconnection safety.
  - Deleted legacy dead files (`lib/auth/session.ts` and `components/ui/separator.tsx`) and pruned unused package dependencies (`@supabase/ssr` and `@supabase/supabase-js`).

- **TypeScript Code Standards Enhancement** (2026-06-09) — Integrated advanced TypeScript type system, callback, and overload guidelines from `update-code-standard.md` into [code-standards.md](file:///c:/solarx/SolarX-web/templates/context/code-standards.md) as a new `### Type System & Signature Standards` sub-section (complete with WRONG vs. OK code examples).

- **Zero-Tolerance for any Refactor** (2026-06-09) — Refactored all `as any` type-casts in test files [device-auth.test.ts](file:///c:/solarx/SolarX-web/__TEST__/api/device-auth.test.ts) and [device.test.ts](file:///c:/solarx/SolarX-web/__TEST__/actions/device.test.ts) to strict Prisma type-casts (`as unknown as Device` / `Project`) in alignment with the Zero-Tolerance for `any` code standard.

- **Supabase Environment Mapping for Deployment** (2026-06-09) — Configured the PostgreSQL connection parameters in [.env](file:///c:/solarx/SolarX-web/.env) to conform with Prisma + Supabase best practices. Swapped the values to assign the Supabase transaction connection pooler URL to `DATABASE_URL` for runtime serverless functions, and the direct database URL to `DIRECT_URL` for migration/schema generation commands. Verified connectivity and schema synchronization using `npx prisma db push`.

- **Database SSL Self-Signed Certificate Fix** (2026-06-09) — Fixed database TLS connection failures by modifying [prisma.ts](file:///c:/solarx/SolarX-web/lib/prisma.ts) to disable unauthorized certificate rejection (`rejectUnauthorized: false`), allowing the Next.js runtime connection pool to work with self-signed certificate chains on Supabase/Neon. Removed deprecated `url` and `directUrl` properties from the `datasource` block in [schema.prisma](file:///c:/solarx/SolarX-web/prisma/schema.prisma) and upgraded development dependency `prisma` package version to `7.8.0` to resolve Prisma version mismatch issues.

- **Deployment Guide & MQTT Port Fix** (2026-06-09) — Created [deployment-guide.md](file:///c:/solarx/SolarX-web/templates/context/deployment-guide.md) to detail hosting configurations for Next.js (Vercel), PostgreSQL (Supabase/Neon), MQTT (HiveMQ Cloud), and ESP32 PlatformIO firmware flashing. Fixed an issue in `actions/mqtt.ts` where browser WebSocket connections timed out (`connack timeout`) because the raw MQTTS TCP port (`8883`) was used in WebSockets instead of the secure WebSockets port (`8884`).

- **Hardware Blueprint & Wiring Schematic** (2026-06-08) — Created the hardware blueprint [hardware-blueprint.drawio](file:///c:/solarx/SolarX-web/templates/context/testing-methodology/hardware-blueprint.drawio) containing both a high-level System Block Diagram and a detailed Pinout Wiring Schematic (mapping ESP32-S3, Buck Converter, 12V Battery, Relays, RTC, SD Module, and Voltage Dividers). Documented the specifications, power rails, truth tables, and voltage divider calculations in [hardware-blueprint.md](file:///c:/solarx/SolarX-web/templates/context/testing-methodology/hardware-blueprint.md), including interactive view/edit URLs.

- **Hardware List Specification** (2026-06-08) — Compiled and saved the initial Bill of Materials (BOM) and technical specification for the ESP32 tracking hardware at [hardware-list.md](file:///c:/solarx/SolarX-web/templates/context/hardware-list.md), detailing the microcontroller, relay, actuation, sensors, and structural components.

- **Prisma Major Upgrade to 7.8.0** (2026-06-08) — Updated the `prisma` CLI and development dependencies to `7.8.0` to match `@prisma/client`. Adjusted the `schema.prisma` file to remove the deprecated `url` property from the `datasource` block, delegating connection settings entirely to `prisma.config.ts` per Prisma 7 standards. Generated client code, verified all 34 unit tests pass, and ran a clean production build successfully.

- **System Specifications & Evaluation Documents** (2026-06-07) — Created two core specification and methodology documents under `templates/context/testing-methodology/`:
  1. [system-specifications.md](file:///c:/solarx/SolarX-web/templates/context/testing-methodology/system-specifications.md): Covers System Requirements (hosting, client, developer, and ESP32 hardware), Quality Plan (ISO/IEC 25010 Software Quality alignment), and Implementation Plan (pre-deployment, infrastructure, firmware, and staging test cases).
  2. [evaluation-and-analysis.md](file:///c:/solarx/SolarX-web/templates/context/testing-methodology/evaluation-and-analysis.md): Details the Evaluation Plan (expert review by a professional solar technician/installer, technical tests), Ethical Considerations (safety overrides, consent, RA 10173 compliance), Data Analysis (procedure, outlier filtering, kWh integrals), and Statistical Treatments (Weighted Mean, MAPE for yield predictions, and response latency statistics).

- **Database Schema & Data Dictionary Split Documents** (2026-06-07) — Created separate database documentation under `templates/context/flowchart/` using `/drawio-skill`:
  1. [database-schema.drawio](file:///c:/solarx/SolarX-web/templates/context/flowchart/database-schema.drawio): A styled, grid-aligned, and color-coded Entity-Relationship (ER) diagram representing all PostgreSQL tables and relationships.
  2. [database-schema.md](file:///c:/solarx/SolarX-web/templates/context/flowchart/database-schema.md): Schema document providing interactive Diagrams.net edit and view URLs.
  3. [database-dictionary.md](file:///c:/solarx/SolarX-web/templates/context/flowchart/database-dictionary.md): Data Dictionary detailing types, keys, constraints, nullability, and index optimizations for all 9 core tables.

- **Code Concepts Guide Update** (2026-06-08) — Updated [CONCEPTS.md](file:///c:/solarx/SolarX-web/CONCEPTS.md) to align with database consolidation: replaced the obsolete InfluxDB async iteration section (2.8) with the Prisma Custom Output Path concept (`@/lib/generated/prisma`) and updated the Cheat Sheet table.

- **Split Actor Use Case Diagrams** (2026-06-08) — Separated the monolithic `usecase-diagram.drawio` into two actor-specific diagrams in the `usecase updated` directory:
  1. [operator-usecases.drawio](file:///c:/solarx/SolarX-web/templates/context/flowchart/usecase%20updated/operator-usecases.drawio): Centered on Operator-initiated operations, showing the ESP32 Controller as a secondary actor where relevant.
  2. [esp32-usecases.drawio](file:///c:/solarx/SolarX-web/templates/context/flowchart/usecase%20updated/esp32-usecases.drawio): Centered on ESP32 Controller autonomous activities, showing the Operator as a secondary actor where relevant.
  Both diagrams are fully nested inside the system boundary element to eliminate layout conflicts and verified using the linter script (`validate.py`).

- **Wind Stow Fail-Safe Fishbone & Use Case Diagrams & Report** (2026-06-07) — Created two core system diagrams and a detailed report under `templates/context/flowchart/` using `/drawio-skill`:
  1. [wind-stow-fail-safe.drawio](file:///c:/solarx/SolarX-web/templates/context/flowchart/wind-stow-fail-safe.drawio): An Ishikawa/Fishbone diagram analyzing potential root causes of panel stow failures during high wind events.
  2. [usecase-diagram.drawio](file:///c:/solarx/SolarX-web/templates/context/flowchart/usecase-diagram.drawio): A system boundary Use Case diagram mapping standard operational and autonomous interactions for the User/Operator and ESP32 Controller.
  3. [usecase-report.md](file:///c:/solarx/SolarX-web/templates/context/flowchart/usecase-report.md): A comprehensive use case report detailing narratives, preconditions, detailed flows of events, postconditions, and exceptions for all 8 system use cases.

- **Documentation & Spec Synchronization** (2026-06-07) — Updated all system and architectural context specifications under `templates/context/` to reflect the deletion of InfluxDB (migrated to PostgreSQL), Next.js 16/Prisma 6 tech stack upgrades, unified NextAuth `auth()` session tracking, centralized test suite under root `__TEST__/`, and simplified PostgreSQL-only cascading GDPR hard-deletion behaviors. Affected files: `architecture.md`, `project-overview.md`, `code-standards.md`, `06-data-portability.md`, `07-ai-analysis.md`, `11-historical-yield-chart.md`, and `13-privacy-and-compliance.md`.

- **Software Flowchart & Architecture Diagram Update** (2026-06-06) — Created/updated the architecture and telemetry pipeline flowcharts (`architecture.drawio` and `telemetry-pipeline.drawio`). Refactored `architecture.drawio` into a clean, 3-tier vertical column layout (User Auth, Ingestion API, Config Sync, Emergency Stow, AI Analysis) to eliminate line crossings and improve readability. Upgraded `telemetry-pipeline.drawio` to use native UML lifelines (`shape=umlLifeline`), integrating header boxes and dashed lines cleanly without overlaps. Refactored all four `.drawio` files to use a high-contrast, clean light theme ("Terra Light" palette) to ensure full readability and compatibility when viewed in browsers using dark mode or Dark Reader extensions. Generated `templates/context/structural-flowcharts.md` containing the corresponding Mermaid code blocks and interactive viewer/editor URLs.

- **ResponsiveContainer Warning Resolution** (2026-06-06) — Fixed the recurring console warning `The width(-1) and height(-1) of chart should be greater than 0` in Next.js/Turbopack browser logs by adding `minWidth={0}` and `minHeight={0}` props to `<ResponsiveContainer>` in:
  - `components/telemetry/live-chart.tsx`
  - `components/analysis/yield-analysis-chart.tsx`
  - Verified that all 34 unit tests pass and the production build completes successfully.

- **Fallow Complexity Refactor (Phase 2)** (2026-06-06) — Resolved complexity hotspots in the top three remaining high-CRAP files identified by Fallow:
  - `proxy.ts` (Middleware): Extracted the redirection evaluation engine into a pure synchronous helper `determineRedirect()`. Created `proxy.test.ts` unit tests covering all 8 route protection pathways.
  - `actions/mqtt.ts` (Server Action): Extracted broker URL parsing and WS protocol translation into `resolveWssBrokerUrl()` in a standalone utility module `lib/mqtt-utils.ts` to prevent Server Action build errors. Created `actions/mqtt.test.ts` validating standard, secure, IPv6, and override URL configurations.
  - `components/analysis/use-analysis-client.ts` (React Hook): Extracted all derived metric computations (kWh energy integrals, peak power, and efficiency averaging) and badge color mappings into a pure helper `computeAnalysisStats()` in `components/analysis/analysis-utils.ts`. Created `components/analysis/use-analysis-client.test.ts` covering calculation accuracy, time-window multipliers, and style thresholds.
  - Centralized all 6 unit test files in a root `__TEST__/` directory, cleaning up legacy test files and mapping imports to `@/` aliases.
  - Verified that all 34 Vitest unit tests pass and `npm run build` succeeds with zero errors.

- **Fallow Complexity Refactor (Phase 1)** (2026-06-06) — Reduced function-level complexity in high-LOC files identified by Fallow:
  - Deleted 100% dead legacy file `lib/auth/session.ts` (replaced by NextAuth.js v5 config).
  - `components/telemetry/telemetry-provider.tsx`: Extracted `useMockTelemetry` and `useMqttTelemetry` hooks, reducing component size and nested side-effects.
  - `components/workspace/hardware-controls/use-hardware-controls.ts`: Extracted `useManualAngle` and `useScheduledStow` custom hooks, separating angle override and scheduled stow state loops.
  - Verified `npm run build` and all Vitest unit tests pass successfully.

- **Secondary Pages Mobile Layout Optimization** (2026-06-06) — Reorganized System Health and Current Efficiency cards on the AI Analysis page to display side-by-side in a 2-column grid on mobile (applying compact padding, text sizes, and truncated labels). Configured the Latitude and Longitude coordinates fields on the Project Details form to render side-by-side in a permanent 2-column grid on all viewports, including mobile. Fixed a layout bug on the Maintenance Feed where the "Mark Resolved" button overlapped the alert header/badge on mobile by wrapping the card element in a flex-column that stacks on narrow viewports.

- **Mobile Layout & Live Operations Hub Optimization** (2026-06-06) — Reorganized telemetry cards into a compact 2x2 grid on mobile viewports and a single 4-column row on desktop, moving Battery SOC to the main grid. Applied fluid typography and spacing adjustments to TelemetryCard for small screens, and configured the Hardware Controls panel to default to collapsed on viewports narrower than 768px.

- **Emergency Stow Close & Backup Form Restore Fixes** (2026-06-06) — Fixed two UI bugs: (1) Wrapped `AlertDialogAction` inside `AlertDialogPrimitive.Close` in `components/ui/alert-dialog.tsx` so that confirming emergency stow or backup restore immediately closes/minimizes the dialog card. (2) Added React Hook Form reset effects (`form.reset(initialData)`) inside both `ProjectDetailsForm` and `HardwareConfigForm` to ensure that form inputs automatically populate with new project details and configuration coordinates when a JSON backup is imported and the database state refreshes.

- **Mock Data Mode Toggle & Simulators** (2026-06-06) — Added a dedicated "Mock Data Mode" toggle switch and MQTT connection status badge inside the UserMenu dropdown above the Sign Out button. When mock mode is toggled, it writes/removes a browser cookie (`solarx-mock-mode`) and refreshes the page. TelemetryProvider intercepts this cookie to run a 2-second simulation loop feeding realistic telemetry data (watts, wind speed, panel angle, battery SOC) to bento cards and charts. The `getHistoricalYield` and `runAIAnalysis` functions in `lib/analysis-service.ts` read the cookie dynamically (safeguarded against static builds/unit tests) to return organic mock comparison graphs and trigger test alerts.

- **Resend 403 Verification Email Fix** (2026-06-06) — Resolved a Resend email delivery failure (403 error) due to testing domain restrictions. Wrapped the email sending logic in a try-catch block inside `lib/auth/email-verification.ts` to capture sending failures, outputting a clear `DEVELOPMENT VERIFICATION LINK` to the server console. If in a development environment or using the onboarding testing domain, the signup or resend email flow now gracefully proceeds instead of failing, making development testing frictionless.

- **Mobile OAuth, Logo, and Layout Optimization** (2026-06-06) — Resolved multiple mobile UX bugs: fixed Google OAuth sign-in and sign-up on mobile by using a form action calling the Server Action `signInWithGoogle` directly; enhanced the SolarX logo/text visibility on small screens with a bordered surface container and green accent styling; and corrected the Emergency Stow and Tracking Mode card heights to use `min-h-[120px]` to prevent overlapping on narrow viewports.

- **Stale Session Database Drift Fix** (2026-06-05) — Resolved a runtime `PrismaClientKnownRequestError` foreign key constraint violation on stale browser sessions (e.g. after database wipes) by querying user existence in `requireActiveProject()` and using a `stale=true` query param redirection hook to clear cookies in the `proxy` middleware.

## Completed Features

| Feature | Status | Notes |
| :--- | :--- | :--- |
| **Feature 15: Drop InfluxDB** | ✅ Done | Consolidated database architecture by migrating telemetry storage and analysis service querying to PostgreSQL, removing InfluxDB library/environment variables, and adding a POST telemetry endpoint. |
| **Codebase Issue Cleanup** | ✅ Done | Resolved various type safety, React Hook Form dependency, verify-email countdown cleanup, and weather-card/auth optimization bugs identified in `current-issue.md`. |
| **Feature 14: OAuth & Verification** | ✅ Done | NextAuth.js v5 (Auth.js) upgrade with Prisma Adapter. Added Google OAuth provider and Resend magic link email verification. Set `allowDangerousEmailAccountLinking: true` for Google OAuth and propagated `emailVerified` through JWT/session tokens to resolve the `OAuthAccountNotLinked` error and prevent routing redirect loops in the middleware. |
| **Feature 13: Privacy & Compliance** | ✅ Done | Global `/account` route with profile management, data export, and GDPR account deletion (via PostgreSQL cascading); cookie consent banner; `/privacy` and `/terms` legal pages using Terra design typography. |
| **Feature 13: Weather Card** | ✅ Done | Collapsible full-width bento card on the Workspace page. Collapsed by default — shows weather icon + condition + temperature + city name (from OWM `name` field) at a glance. Click anywhere to expand/collapse with a smooth `max-height` CSS transition revealing 7 stat chips (Temperature, Humidity, Cloud Cover, Wind, Pressure, Sunrise, Sunset). Handles loading, no-location (link to Settings), and retryable error states. Uses project `latitude`/`longitude` — zero new config required. |
| **Feature 12: Hardware Controls Panel** | ✅ Done | Collapsible controls panel below the bento-grid. Integrated Emergency Stow override (AlertDialog-guarded), Tracking Mode (AUTO/MANUAL Switch), Manual Angle control (Slider + Input), and Scheduled Stow window inputs. Syncs directly via Server Actions to HiveMQ MQTT. |
| **Feature 11: Historical Yield Chart** | ✅ Done | Replaced mock analysis chart with InfluxDB-backed historical chart, added range quick-select (24h/7d/30d), loading indicators, and three summary stat chips (Total Energy, Peak Power, Avg Efficiency). |
| **TypeScript Type Safety** | ✅ Done | Resolved all `any` type violations across the codebase, conforming to the strict TypeScript guidelines in `code-standards.md`. |
| **10.1: MQTT Refinements & Security**| ✅ Done | Hardened topic prefixes to be project-scoped with tenancy checks, refactored URL parser using URL API to handle IPv6/ports/paths, and converted client-side telemetry connection to ephemeral UI-safe subscriptions. |
| **10: Isomorphic Production MQTT**| ✅ Done | Implemented isomorphic MQTT connection. Client WSS + Server actions short-lived TCP/TLS publishing. Session stability with project-specific stable client ID caching. Dynamic topic prefixes. |
| **Logical Multi-Tenancy**| ✅ Done | Refactored database to 1-to-many, secured all query routines, scoped MQTT TelemetryBus, and propagated projectId parameters throughout the UI. |
| **P2/3: Refactor & Reliability**| ✅ Done | Standardized Server Actions with `ActionResponse`, implemented atomic `upsert` patterns, and added robust Vitest suites. |
| **P1: Foundation** | ✅ Done | Implemented Zod env validation, `ActionResponse` type, and removed `any` from settings actions. |

| **09: Mobile Responsiveness** | ✅ Done | Refactored layout shell to be mobile-first with a slide-out drawer navigation and fluid data grids. |
| **08: System Configuration UI** | ✅ Done | Implemented Project/Hardware forms with MQTT sync and fixed NaN input warnings. |
| **07: AI Maintenance Analysis** | ✅ Done | Integrated physics engine and weather analysis logic. |
| **06: Data Portability** | ✅ Done | JSON backup/restore implemented with unique alert constraints. |
| **05: Prisma (Metadata)** | ✅ Done | Implemented multi-model schema with indexing. |
| **04: Telemetry Service** | ✅ Done | MQTT integration with real-time charting. |
| **03: Layout Shell** | ✅ Done | Sidebar, TopNav, and Bento foundation. |
| **02: Authentication** | ✅ Done | Replaced Clerk with custom JWT auth (bcryptjs + jose). Same layout/aesthetic preserved. |
| **01: Design System** | ✅ Done | Shadcn/ui configured with Terra theme. |
- **Strict TypeScript type-safety (Removing `any`)** (2026-06-05) — Eliminated all 8 remaining custom occurrences of the `any` type across source files (`session.ts`, `analysis-service.ts`, and server actions), fully conforming to the strict rules in `code-standards.md` regarding error typing (`unknown`), JWT interfaces, and database mapping.

- **Complexity Refactor** (2026-06-04) — Reduced function-level complexity in the 3 highest-impact source files identified by `fallow health`:
  - `components/settings/hardware-config-form.tsx`: Extracted 5 co-located private sub-components (`WindUnitToggle`, `SyncStatusBadge`, `WindSpeedField`, `BatteryThresholdField`, `TrackingModeField`), reducing `HardwareConfigForm`'s JSX body from 264 LOC to ~60 LOC.
  - `components/layout/emergency-stow.tsx`: Extracted `useEmergencyStow` custom hook to isolate the two-step confirm/pending state machine from the presentational component. Also added missing `disabled={isPending}` to the button.
  - `lib/telemetry/mock-chart-data.ts` *(new)*: Moved `generateMock24hData` out of `analysis-client.tsx` into its own typed, documented module (`MockChartPoint` interface + JSDoc), making it independently importable and testable.
  - Verified `npm run build` passes with zero TypeScript errors and `npm run test` 5/5 tests pass.

- **Fallow Configuration and Path Alias Restoration** (2026-06-04) — Fixed `"File is not reachable from any entry point"` errors by removing the incorrect `"entry": ["src/..."]` override from `.fallowrc.json`. This restored standard `@/` path alias imports in Next.js pages, layouts, and components across the codebase.
  - Verified compilation build and Vitest suite pass successfully.


- **MQTT Credentials Empty Project ID Fix** (2026-06-04) — Resolved a console error that occurred during initial render or redirect when `projectId` was empty:
  - Added an early exit check in `TelemetryProvider`'s mount effect to prevent calling `getMqttCredentials("")` and attempting to connect to MQTT with a blank project ID.
  - Verified compilation build and Vitest suite pass successfully.

- **Codebase Dead Code Cleanup** (2026-06-04) — Ran fallow static analysis and resolved all dead code issues:
  - Deleted unused files `components/ui/progress.tsx`, `components/ui/table.tsx`, and `lib/telemetry/mock-generator.ts`.
  - Removed unused dependency `date-fns` and moved `dotenv` from dependencies to devDependencies in `package.json`.
  - Restricted scope of unused exports (`navItems` and `NavItem` in `components/layout/nav-links.tsx`; `buttonVariants` in `components/ui/button.tsx`; `badgeVariants` in `components/ui/badge.tsx`; `useFormField` in `components/ui/form.tsx`; `AlertDialogMedia`, `AlertDialogOverlay`, `AlertDialogPortal` in `components/ui/alert-dialog.tsx`; `AlertAction` in `components/ui/alert.tsx`; `CardAction` in `components/ui/card.tsx`; `DropdownMenuPortal`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuShortcut`, `DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent` in `components/ui/dropdown-menu.tsx`; and `SheetClose`, `SheetFooter`, `SheetDescription` in `components/ui/sheet.tsx`) to be module-internal by removing the `export` keyword.
  - Made MQTT types `TelemetryListener`, `StatusListener` and interface `MqttModuleShape` internal.
  - Verified compilation build and Vitest suite pass successfully.

- **Feature 10: Isomorphic Production MQTT Integration** — `npm run build` compilation successful. All deliverables implemented:
  - `lib/env.ts`: Added `MQTT_TOPIC_PREFIX` env validation and guarded parsing via `typeof window === "undefined"` to prevent client-side build crashes.
  - `actions/mqtt.ts`: Created `getMqttCredentials()` server action to securely expose constructed WSS endpoint url, username, password, and topic prefix to authenticated client sessions.
  - `lib/mqtt.ts`: Upgraded `TelemetryBus` class with server-side dynamic TCP/TLS (`mqtts://`) connect-publish-disconnect cycle to avoid memory/socket leaks in serverless runtimes.
  - `actions/settings.ts`: Configured publish calls to use namespaced topics with configurable topic prefix.
  - `components/telemetry/telemetry-provider.tsx`: Replaced mock simulation with browser-side dynamic WSS connection client, subscribing to telemetry and status topics using project-scoped stable UUIDs cached in `localStorage`.
  - `lib/mqtt.test.ts`: Added robust Vitest unit tests verifying raw payload ingestion, schema parsing checks, and connect-publish-disconnect lifetime cycles.

- **TypeScript Type Safety Refactor** — `npm run build` compilation successful. All deliverables implemented:
  - `lib/mqtt-connect.ts`: Created a new module housing the typed `getMqttConnectFn` helper, resolving bundler interop dynamically without any raw type casts.
  - `lib/mqtt.ts`: Refactored to leverage `getMqttConnectFn` for dynamic module resolution.
  - `lib/env.ts`: Bypassed `as any` casting in client-side env fallback by assigning the defaults directly, relying on TypeScript's type compatibility.
  - `components/telemetry/telemetry-provider.tsx`: Replaced custom module resolutions with the `getMqttConnectFn` helper, typed the client as `MqttClient | null` with helper local variable closures, and explicitly typed connection/subscription callback signatures.
  - `lib/mqtt.test.ts`: Replaced loose mock `any` casts with type-casts (`as unknown as MqttClient`) ensuring test suite robustness.

- **Logical Multi-Tenancy Refactor** — `npm run build` compilation successful. All deliverables implemented:
  - `prisma/schema.prisma`: Changed `User` relation to `projects Project[]` and removed the `@unique` constraint on `Project.userId` for a 1-to-many relations database layout.
  - `lib/mqtt.ts`: Updated `TelemetryBus` to accept and emit namespaced events keyed by `projectId` (`data:${projectId}`), updating subscription wildcard listeners.
  - `actions/settings.ts`, `actions/alerts.ts`, `actions/ai-analysis.ts`, `actions/data-portability.ts` & `app/api/data/export/route.ts`: Updated all backend query actions and endpoints to enforce strict data tenancy using scoped project-to-user path filters (`project: { userId }`).
  - `components/telemetry/telemetry-provider.tsx`, `components/layout/dashboard-shell.tsx`, `components/layout/emergency-stow.tsx` & `components/layout/nav-links.tsx`: Scoped UI components to read active `projectId` from URL search parameters, subscribing to namespaced telemetry events and routing tabs with query parameter preservation.
  - `app/(dashboard)/workspace/page.tsx`, `settings/page.tsx` & `analysis/page.tsx`: Refactored to Server Component pages that handle search parameter parsing, project verification/ownership checks, and auto-initialize a default project when none exist.
  - `app/layout.tsx`: Integrated the global `<Toaster />` component from `@/components/ui/sonner` inside `RootLayout` body to ensure client-side form validation/error alerts are visible to users.
  - `proxy.ts`: Assigned verified JWT payload back to middleware `session` variable, resolving authentication redirect-loops on protected workspace routes.

- **Feature 02: Authentication (Replacement)** — `npm run build` compilation successful. All deliverables implemented:
  - `prisma/schema.prisma`: Introduced `User` model, updated `Project` model with `userId` unique relation, CUID primary keys, and regenerated client.
  - `lib/auth/password.ts` & `lib/auth/session.ts`: Built password hashing helpers via `bcryptjs` and session managers with signed Edge-compatible HS256 JWTs using `jose`.
  - `actions/auth.ts`: Implemented `signUp`, `signIn`, and `signOut` Server Actions with transactional resource initialization and Next.js cookie injection.
  - `app/(auth)/sign-in/page.tsx` & `app/(auth)/sign-up/page.tsx`: Created credentials forms with custom validation feedback via React 19 `useActionState` and `sonner` toast messaging.
  - `proxy.ts` (Next.js 16 Middleware): Substituted Clerk's middleware with custom session token extraction, JWT validation, and redirection logic for protected routes.
  - `components/layout/user-menu.tsx` & `components/layout/top-navbar.tsx`: Implemented dropdown initials button replacing Clerk's `<UserButton />` and propagated metadata down the layout hierarchy. Resolved the Base UI `MenuGroupRootContext` runtime error by wrapping `DropdownMenuLabel` inside `<DropdownMenuGroup>`.
  - `lib/env.ts` & `.env.local`: Validated `SESSION_SECRET` (Zod string, minimum 32 chars) and uninstalled `@clerk/nextjs`, `@clerk/themes`, and `@clerk/ui`.

- **Feature 09: Mobile Responsiveness** — `npm run build` compilation successful. All deliverables implemented:
  - `components/layout/nav-links.tsx`: Extracted shared navigation logic into a DRY reusable component.
  - `components/layout/sidebar.tsx`: Updated to be responsive (`hidden md:flex`) and use shared `NavLinks`.
  - `components/layout/mobile-nav.tsx`: Implemented slide-out mobile drawer using `shadcn/ui` `Sheet` and Hamburger menu. Fixed `SheetTrigger` rendering for `@base-ui/react`.
  - `components/layout/top-navbar.tsx`: Refactored to full-width on mobile (`left-0 md:left-64`) with integrated `MobileNav`.
  - `components/layout/dashboard-shell.tsx`: Adjusted main content padding (`pl-0 md:pl-64`) for mobile-first experience.
  - `app/(dashboard)/workspace/page.tsx`: Improved bento-grid fluid columns and ensured chart minimum heights.
  - `components/layout/emergency-stow.tsx`: Updated fixed positioning to be responsive.
  - `app/globals.css`: Added Terra design tokens to Tailwind theme for utility class consistency.
  - Verified Next.js compilation and type safety for new components.

- **Feature 08: System Configuration UI** — `npm run build` exits 0. All deliverables implemented:
  - `actions/settings.ts`: Implemented `updateProjectDetails` and `updateSystemConfig` Server Actions with Clerk authentication and revalidation.
  - `components/settings/project-details-form.tsx`: Client-side form for project metadata (name, description, latitude, longitude) with Zod validation and `sonner` feedback.
  - `components/settings/hardware-config-form.tsx`: Client-side form for hardware thresholds (wind speed, battery level, tracking mode) with MQTT synchronization and fix for NaN input warnings.
  - `lib/mqtt.ts`: Added `publish()` method to `TelemetryBus` to support hardware configuration sync to the ESP32 controller.
  - `app/(dashboard)/workspace/settings/page.tsx`: Converted to async Server Component, fetching and hydrating project/config data via Prisma (upserting defaults if missing).
  - Verified full UI integration with Terra Design System CSS variables.

- **Feature 07: AI Maintenance Analysis** — `npm run build` exits 0. All deliverables implemented:
  - `lib/physics-engine.ts`: Pure TypeScript deterministic physics engine calculating expected yield with cosine, cloud cover, and temperature derating mathematics.
  - `lib/analysis-service.ts`: Orchestrator fetching OpenWeatherMap API data (with 15m caching), querying InfluxDB for actual wattage, predicting anomalies, and executing Gatekeeper logic via Prisma to create `EFFICIENCY_DROP` alerts safely.
  - `actions/ai-analysis.ts` & `actions/alerts.ts`: Server Actions to manually execute the AI analysis and mark generated alerts as resolved.
  - `app/(dashboard)/workspace/analysis/page.tsx` & `components/analysis/analysis-client.tsx`: Server and Client components building the Analysis Dashboard, complete with real-time responsive 24h AreaChart, health scoring logic, and a dynamic Maintenance Feed rendering actionable alert items.
  - Required dependencies `date-fns`, `suncalc`, `recharts`, `@influxdata/influxdb-client` installed.

- **Feature 06: Data Portability** — `npm run build` exits 0. All deliverables implemented:
  - `prisma/schema.prisma`: Added `@@unique([projectId, type, createdAt])` constraint to `MaintenanceAlert` to support atomic `createMany` upserts without duplicates. Run `npx prisma db push`.
  - `lib/data-service.ts`: Created `SolarXBackup` Zod schema and `BACKUP_VERSION` for strict import validation. Exported types.
  - `app/api/data/export/route.ts`: Built a secure GET endpoint returning a JSON download of `Project`, `SystemConfig`, and `MaintenanceAlert` data for the authenticated `userId`.
  - `actions/data-portability.ts`: Created Server Action `importBackup(formData)` that parses JSON, validates schema/version, and performs an atomic Prisma `$transaction` to upsert project, system configuration, and maintenance alerts (with `skipDuplicates: true`).
  - `components/settings/data-portability.tsx`: Created responsive UI matching Terra Design System for exporting data (Anchor link) and importing data (`<input type="file">` wrapped in `AlertDialog` confirmation with `sonner` toasts for success/error handling).
  - `app/(dashboard)/workspace/settings/page.tsx`: Updated placeholder to render `<DataPortability />`.


- **Feature 05: Prisma (Metadata)** — `npm run build` passes. All deliverables implemented:
  - `prisma/schema.prisma` configured for PostgreSQL.
  - Implemented `Project`, `SystemConfig`, and `MaintenanceAlert` models with required relations.
  - Added AI weather analysis location data (`latitude`, `longitude`) to `Project`.
  - Added tracking and threshold config (`stowWindSpeed`, `lowBatteryLevel`, `trackingMode`) to `SystemConfig`.
  - Used typed enums `AlertType` and `AlertSeverity` for `MaintenanceAlert`.
  - Removed deprecated `url` and `directUrl` from `schema.prisma` to support Prisma v7 configuration (`prisma.config.ts`).
  - Added `lib/prisma.ts` as a cached singleton for the Prisma client, using `@prisma/adapter-pg` with `DATABASE_URL`.
  - Ran `npx prisma migrate dev` and `npx prisma generate`.
  - Client generated explicitly at `../app/generated/prisma`.

- **Feature 04: Telemetry Service** — `npm run build` exits 0. All deliverables implemented:
  - `lib/mqtt.ts`: singleton `TelemetryBus` event emitter with Zod-validated `ingestRaw()` boundary, `MqttStatus` type (`connected` | `disconnected` | `connecting`), and pub/sub listeners for telemetry data and connection status.
  - `lib/telemetry/schemas.ts`: Zod v4 `TelemetryPayloadSchema` validating `watts`, `windSpeed`, `panelAngle`, `batterySoc`, and ISO 8601 `timestamp`. Exports `TelemetryPayload` and `ChartDataPoint` types.
  - `lib/telemetry/mock-generator.ts`: development data simulator — realistic sine-curve sun tracking, random-walk gusty wind, correlated battery SOC charge/discharge.
  - `components/telemetry/telemetry-provider.tsx`: Client Component providing real-time telemetry via React Context. Uses `useSyncExternalStore` for MQTT status and a 2 s mock interval. Maintains rolling 60-point chart history.
  - `components/telemetry/live-chart.tsx`: Recharts `LineChart` rendering power-over-time with CSS variable theming (accent-primary line, border-default grid, bg-surface tooltip).
  - `app/(dashboard)/workspace/page.tsx`: replaced static placeholder cards with live `TelemetryCard` components reading from `useTelemetry()`. Cards show contextual status colors (power/wind/battery thresholds). Chart placeholder replaced by `LiveChart`.
  - `components/layout/top-navbar.tsx`: MQTT status indicator now reads from `TelemetryProvider` context. Supports three visual states: connected (green/Wifi), connecting (warning/Loader2 spinner), disconnected (red/WifiOff). Removed `mqttConnected` prop.
  - `components/layout/dashboard-shell.tsx`: converted to `"use client"`, wraps entire shell in `<TelemetryProvider>` so both TopNavbar and workspace pages share telemetry context.
  - Dependencies added: `mqtt`, `recharts`.

- **Feature 03: Layout Shell** — `npm run build` exits 0. All deliverables implemented:
  - `components/layout/sidebar.tsx`: fixed `w-64` sidebar, nav links (Live Telemetry, AI Analysis, System Settings) with Lucide icons and active-link highlighting.
  - `components/layout/top-navbar.tsx`: fixed top bar, dynamic page title from route, MQTT connection status badge, Clerk `<UserButton />`.
  - `components/layout/dashboard-shell.tsx`: assembles Sidebar + TopNavbar + `<main>` content area.
  - `components/layout/emergency-stow.tsx`: floating fixed-position two-click-confirm Emergency Stow button.
  - `app/(dashboard)/layout.tsx`: wraps all workspace routes with `DashboardShell` + global `EmergencyStow`.
  - `app/(dashboard)/workspace/page.tsx`: bento-grid with Wattage, Wind, Angle, Battery telemetry card slots and a chart placeholder.
  - `app/(dashboard)/workspace/analysis/page.tsx` + `settings/page.tsx`: stub pages so all nav links resolve.

- **Feature 02: Authentication** — Clerk integration (sign-in, sign-up, middleware, protected routes) complete. Fixed `Appearance` TypeScript errors in `ClerkProvider`.
- **CSS Design Tokens** — `app/globals.css` defines all Terra Design tokens (bg-base, bg-surface, text-primary, text-muted, accent-primary, border-default, state-error, state-success, state-warning, font-sans, font-mono).


- **Feature 01: Design System** — shadcn/ui installed and configured. All required components added. `lib/utils.ts` with `cn()` helper created. `lucide-react` installed. Root layout updated to Inter + JetBrains Mono. `npm run build` passes with zero TypeScript errors.
  - `components/ui/`: button, card, badge, progress, alert-dialog, switch, sonner, alert, dropdown-menu, form, input, label, table
  - `lib/utils.ts`: `cn()` helper via clsx + tailwind-merge
  - `app/layout.tsx`: Inter + JetBrains Mono fonts, `dark` class on `<html>`, updated SEO metadata
  - `app/globals.css`: shadcn semantic variables remapped to Terra Design tokens (dark-only)

## Next Steps
- System integration testing and staging deployment verification.


## Open Questions
- None.

## Session Notes
- **Custom JWT Auth**: Replacing Clerk with a self-contained auth system. `bcryptjs` hashes passwords at storage; `jose` signs/verifies JWTs at login/request-time. The JWT payload `{ userId, email }` is stored in an HttpOnly cookie (browser JS cannot access it). `lib/auth/session.ts` is the single auth entry point, replacing every `auth()` call from Clerk across the codebase. The `User` model (added to Prisma) owns `passwordHash`; `Project.userId` is a FK to `User.id`.
- **Tailwind CSS v4 + shadcn/ui (new-york style)**: shadcn's semantic CSS variables (`--background`, `--foreground`, `--primary`, etc.) are remapped to Terra Design token hex values. Both `:root` and `.dark` define the same dark values — app is dark-only, `dark` class set statically on `<html>`.
- **No `.dark` toggle needed**: Since SolarX is strictly a dark-mode dashboard for field use, the `dark` class is hardcoded on `<html>` in `layout.tsx`.
- **TelemetryBus pattern**: A lightweight event emitter (`lib/mqtt.ts`) decouples data sources (mock generator now, real MQTT broker later) from React consumers. The bus validates payloads with Zod at the boundary before emitting. This allows swapping mock → real MQTT without changing any UI components.

- Stack: Next.js 16.2.4 (App Router, Turbopack) + TypeScript strict mode + Tailwind CSS v4 + shadcn/ui v4.6.0.
- Do NOT modify `components/ui/*` files — they are managed by the shadcn CLI.
- `npm run build` passes clean (exit code 0) as of Feature 08 completion.
- **Auth Stack (post-Clerk)**: `bcryptjs` for password hashing (pure JS, no native bindings), `jose` for JWT signing/verification (Edge-compatible). Session stored as a signed JWT in an HttpOnly cookie. `SESSION_SECRET` env var (min 32 chars) is required at startup.
- **Fixed Runtime Error**: Resolved "Invalid input: not a Zod schema" by moving Zod schemas from Server Action files to `lib/validations/settings.ts`, ensuring correct serialization and identity when imported into Client Components.
- **Database Sync (Post-Feature 08)**: Resolved `PrismaClientKnownRequestError` by running `npx prisma db push` and `npx prisma generate`. This synchronized the database with the `version` and `publishStatus` fields required by the System Configuration forms and MQTT sync logic.
- **P2025 Error Handling**: Updated `updateProjectDetails` in `actions/settings.ts` to check for Prisma error code `P2025` and return standard `NOT_FOUND` shape.
- **Verification**: Confirmed `actions/settings.ts` correctly handles unit normalization and idempotent MQTT publishing as per spec.
- **Phased Refactor (Phase 1-3)**: 
  - Standardized all Server Actions (`settings.ts`, `alerts.ts`, `ai-analysis.ts`, `data-portability.ts`) to return `ActionResponse<T>` and use `try-catch` blocks.
  - Replaced `findFirst` -> `update` chains with atomic `upsert` calls to prevent race conditions.
  - Implemented exponential backoff for MQTT synchronization retries in `settings.ts`.
  - Hardened `analysis-service.ts` with last-known-good snapshots from PostgreSQL for graceful degradation when InfluxDB is unavailable.
  - Achieved 100% pass rate on 99 tests, including new suites for `physics-engine.ts` and hardware form interactions.
  - Fixed rounding edge cases in Zod validation schemas and Vitest environment mocks for `next/navigation`.
- **Feature 10 — Isomorphic MQTT Design Decisions**:
  - **Topic namespace** uses singular `project/` (not `projects/`) to match existing `actions/settings.ts` implementation: `{PREFIX}/project/{projectId}/{channel}`.
  - **Browser ClientId** format: `solarx-client-{projectId}-{uuid}` — UUID generated once and stored in `localStorage` for session persistence across page reloads.
  - **Credential delivery** via `getMqttCredentials()` Server Action (`actions/mqtt.ts`). Action verifies session, builds `wss://host:8884/mqtt` URL server-side, returns `{ url, username, password }` to browser. No `NEXT_PUBLIC_` vars.
  - **Server publish pattern**: Short-lived — `connect → publish QoS 1 → await connack/puback → end()`. Prevents resource leaks in serverless environments.
  - **Reconnect strategy**: `reconnectPeriod` starts at 1 000 ms, compounds exponentially, capped at 10 000 ms.
  - **Env guard**: `lib/env.ts` validation wrapped in `typeof window === "undefined"` to prevent browser bundle crash.
  - **TypeError Resolution**: Fixed `TypeError: mqtt.connect is not a function` occurring in Turbopack browser bundle environments by adding a robust ES module/CommonJS wrapper resolver.
  - **Stale spec files removed** (2026-06-03): `02-auth.md`, `03-layout-shell.md`, `05-prisma.md`, `auth-clerk-removal.md`, `current-issue.md` — all described Clerk-era or already-completed work.
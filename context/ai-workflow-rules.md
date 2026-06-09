# AI Workflow Rules

## Approach

Build this project incrementally using a strictly spec-driven, decoupled workflow. Hardware (ESP32) and Software (Next.js) must be developed as isolated layers and tested independently before any MQTT integration. Context files (project-overview.md, architecture.md) define what to build and how to build it. Always implement against these specs—do not infer or invent hardware logic or product behavior from scratch.

## Scoping Rules

- Work on one feature unit at a time
- Prefer small, verifiable increments over large speculative changes
- Do not combine unrelated system boundaries in a single implementation step

## When to Split Work

Split an implementation step if it combines:

-Firmware vs. Web Contexts: C++ code changes for the ESP32 must never be bundled with TypeScript changes for the Next.js application.

- Protocol vs. UI: Changes to the MQTT broker configuration or data parsing must be separated from frontend React component styling.

- Database Migrations vs. Logic: Changing the Prisma schema must be handled and verified before writing the API routes that consume the new schema.

- If a change cannot be verified locally and quickly (e.g., testing firmware without needing the web app running), the scope is too broad—split it.

## Handling Missing Requirements

- Do not invent product behavior or hardware fail-safes not defined in the context files.
- If a requirement is ambiguous (e.g., the exact wind speed threshold for stow mode), resolve it in the relevant context file before implementing.
- If a requirement is missing, add it as an open question in `progress-tracker.md` before continuing.

## Protected Files

Do not modify the following unless explicitly instructed:

- `components/ui/*` — Generated shadcn/ui library components.
- `prisma/migrations/*` — Generated database migration histories (never edit these manually).
- `firmware/lib/*` — Third-party C++ dependencies and hardware driver libraries.
- `.env / .env.local` — Environment variable configurations.

## Keeping Docs in Sync

Update the relevant context file whenever implementation
changes:

- System architecture or boundaries
- Storage model decisions
- Code conventions or standards
- Feature scope

## Before Moving to the Next Unit

1. The current unit works end-to-end within its defined scope (e.g., the ESP32 fail-safe triggers correctly via serial monitor).
2. No invariant defined in `architecture.md` was violated (e.g., no blocking delay() calls added to C++).
3. `progress-tracker.md` reflects the completed work.
4. For web tasks: `npm run build` passes with zero TypeScript errors.
5. For hardware tasks: The C++ firmware compiles successfully with zero fatal errors.
read @AGENTS.md before you start

# Feature 13: Privacy & Compliance

Add comprehensive privacy, data governance, and GDPR/CCPA compliance features to the SolarX-web application. This ensures that users have full control over their telemetry and profile data, and that legal requirements regarding tracking and terms of service are fully met.

---

## Context

As the SolarX platform handles continuous telemetry data (IoT sensors) and runs AI predictive analysis, user data privacy is critical. Under GDPR, users must be informed about what data is collected, give consent for non-essential tracking, have a right to access their data, and a right to be forgotten (hard deletion).

Currently, the app lacks:
1. Legal pages (Privacy Policy and Terms of Service).
2. Cookie consent mechanisms.
3. User-level account settings (a global route outside the project-specific workspace).
4. An automated hard-deletion pipeline that purges a user's data across PostgreSQL.

This feature introduces these missing elements, utilizing the Terra Design System to ensure the compliance UI feels native and premium rather than like an afterthought.

---

## Requirements

### 1. Global User Settings Route (`/account`)

- Create a new route independent of the workspace (`app/(dashboard)/account`).
- The page will contain sections for:
  - **Profile Management**: Display user email and name.
  - **Data Export**: Provide a button to export all project data (can integrate with the existing `data-portability.ts` backup logic).
  - **Account Deletion**: A "Danger Zone" with a destructive button to permanently delete the account.

### 2. Account Deletion Pipeline (Right to be Forgotten)

- Add a new server action `deleteUserAccount()` in `actions/account.ts`.
- **PostgreSQL**: Hard delete the User. Thanks to Prisma's `onDelete: Cascade` rules, this will cascade and delete all `Projects`, `SystemConfigs`, `MaintenanceAlerts`, `TelemetrySnapshots`, and `Telemetry` records associated with the user.
- **Flow**:
  1. User clicks "Delete Account" -> `AlertDialog` prompts for confirmation (e.g., typing their email or "DELETE" to confirm).
  2. Action triggers and deletes the User from PostgreSQL, which automatically deletes all cascading project and telemetry data.
  3. User's session is cleared and they are redirected to the homepage or login screen.

### 3. Cookie Consent Banner

- A persistent bottom banner (or floating modal at the bottom) that intercepts the user upon first visit.
- Options:
  - **Accept All**: Enables all cookies including mocked analytics.
  - **Reject Non-Essential**: Keeps only the `HttpOnly` auth JWT cookie.
  - **Manage Preferences**: Opens a dialog to toggle specific categories (e.g., Analytics).
- The consent state should be saved in `localStorage` or a client-side cookie so the banner doesn't appear on subsequent visits.
- Ensure that the UI clearly explains that the session auth cookie is essential and cannot be disabled.

### 4. Legal Pages (`/privacy` and `/terms`)

- **`/privacy`**: A beautifully styled, realistic Privacy Policy detailing IoT telemetry collection, AI analysis processing, and data retention rules.
- **`/terms`**: Terms of Service outlining the acceptable use of the MQTT broker, remote hardware controls, and limitation of liability regarding physical hardware damage.
- Both pages should use a dedicated public layout (or standard dashboard layout if logged in) and leverage Terra Design System typography (`prose` classes, clear headings, dark technical aesthetic).

---

## Technical Implementation

### Files to Modify / Create

| File | Change |
|------|--------|
| `actions/account.ts` | **[NEW]** Server actions for `deleteUserAccount` |
| `app/(dashboard)/account/page.tsx` | **[NEW]** Global account management page |
| `app/(public)/privacy/page.tsx` | **[NEW]** Privacy Policy page |
| `app/(public)/terms/page.tsx` | **[NEW]** Terms of Service page |
| `components/privacy/cookie-banner.tsx` | **[NEW]** Persistent bottom cookie consent banner |
| `components/privacy/cookie-provider.tsx` | **[NEW]** Context provider to manage consent state |
| `app/layout.tsx` | Mount the `CookieBanner` globally |

---

## Acceptance Criteria

- [ ] Global `/account` route is accessible and displays user info, data export, and deletion options.
- [ ] Account Deletion prompts for confirmation. Upon confirmation, the user is deleted from Postgres (cascading to projects and all telemetry data) and logged out.
- [ ] Cookie Consent Banner appears on the first visit. Accepting or rejecting updates local state and dismisses the banner.
- [ ] `/privacy` and `/terms` routes exist, contain tailored legal text, and are styled with the Terra Design System.
- [ ] All forms, dialogues, and buttons use standard shadcn/ui and Terra components.
- [ ] `npm run build` completes successfully.

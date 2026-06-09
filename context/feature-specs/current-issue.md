# Code Standards Violations Report

This document outlines all instances where the codebase does not follow the established standards defined in [code-standards.md](file:///c:/solarx/SolarX-web/templates/context/code-standards.md).

---

## 1. General & Architecture Standards

### Legacy Auth Session Module
* **Standard**: "The legacy `lib/auth/session.ts` has been completely deleted."
* **Violation**: The file [session.ts](file:///c:/solarx/SolarX-web/lib/auth/session.ts) still exists on disk, even though NextAuth v5 is now configured as the system's auth driver.
* **File Location**: [lib/auth/session.ts](file:///c:/solarx/SolarX-web/lib/auth/session.ts)

### Unused Dependencies & Files (Fallow Cleanup)
* **Standard**: Clean codebase with strict module boundaries.
* **Violations**:
  * Unused packages in `package.json`: `@supabase/ssr` and `@supabase/supabase-js`.
  * Unused UI components: [components/ui/separator.tsx](file:///c:/solarx/SolarX-web/components/ui/separator.tsx).
  * Duplicate exports: `signOut` is exported in both [actions/auth.ts](file:///c:/solarx/SolarX-web/actions/auth.ts) and [lib/auth/auth.ts](file:///c:/solarx/SolarX-web/lib/auth/auth.ts).
  * Unlisted transitive dependency imported: `@auth/core` is used in [types/next-auth.d.ts](file:///c:/solarx/SolarX-web/types/next-auth.d.ts) but is not explicitly declared as a dependency in `package.json`.

---

## 2. TypeScript & System Boundaries

### Input Validation at Boundaries (Zod)
* **Standard**: "Validate Data at Boundaries: All incoming data at system entry points (API payloads, MQTT messages, DB queries) must be validated (e.g., using Zod) before logic execution."
* **Violations**:
  * **Device Auth Webhook API Route**: [app/api/devices/auth/route.ts](file:///c:/solarx/SolarX-web/app/api/devices/auth/route.ts#L10-L24) parses body/form payload but validates manually using simple `if (!username || !password)` logic instead of a strict Zod schema parse.
  * **Settings - Set Angle Server Action**: [actions/settings.ts](file:///c:/solarx/SolarX-web/actions/settings.ts#L232-L240) validates `angle` using simple integer and range checks (`Number.isInteger(angle) || angle < 0 || angle > 180`) instead of Zod.
  * **Data Export API Route**: [app/api/data/export/route.ts](file:///c:/solarx/SolarX-web/app/api/data/export/route.ts#L13-L18) does not use Zod to validate search parameter queries like `projectId`.
  * **Device Server Actions**: [actions/device.ts](file:///c:/solarx/SolarX-web/actions/device.ts) methods `getDeviceProvisioningData` and `unclaimDevice` do not validate input arguments with Zod.

---

## 3. Prisma & Database Transactions

### Non-Atomic Verification Token Operations
* **Standard**: "Atomic Operations: Always prefer atomic operations over read-then-write patterns to avoid race conditions. Use `prisma...upsert()` instead of `findUnique` followed by `create`."
* **Violation**: [lib/auth/email-verification.ts](file:///c:/solarx/SolarX-web/lib/auth/email-verification.ts#L25-L31) performs `deleteMany` and then `create` sequentially. If concurrent sign-ups occur or the email is clicked in rapid succession, a race condition can cause duplicate key errors.
* **Proposed Fix**: Wrap the operations in a Prisma transaction, or construct a upsert-based pattern if schema uniquely allows.

---

## 4. ESP32 firmware (Hardware Standard)

### Blocking Delays in Main Loop
* **Standard**: "Never use `delay()`. It blocks the entire processor. Use non-blocking `millis()` timers for all sensor polling and MQTT publishing." and "The wind fail-safe logic must execute in the main loop and have highest priority over Wi-Fi reconnection or data logging."
* **Violations**:
  * **WiFi Reconnection Loop**: [firmware/src/main.cpp](file:///c:/solarx/SolarX-web/firmware/src/main.cpp#L241-L260) blocks the main execution loop for up to 10 seconds (20 attempts * `delay(500)`) if WiFi drops.
  * **MQTT Reconnection Loop**: [firmware/src/main.cpp](file:///c:/solarx/SolarX-web/firmware/src/main.cpp#L262-L284) blocks the main loop for up to 6 seconds (3 attempts * `delay(2000)`) if the MQTT broker is down.
  * **Consequence**: When WiFi or MQTT drops, the high-priority anemometer wind safety check (which must run every 500ms to trigger emergency stow) is blocked from executing, leaving the tracker vulnerable to wind damage.

### Anemometer Polling instead of Interrupts
* **Standard**: "Use hardware interrupts for the anemometer if it relies on pulse counting, ensuring you never miss a rotation."
* **Violation**: [firmware/src/main.cpp](file:///c:/solarx/SolarX-web/firmware/src/main.cpp#L286-L290) polls the anemometer state using analog reads (`analogRead(ANEMOMETER_PIN)`) inside `handleWindSafety()` instead of configuring a hardware interrupt.


Verify each finding against current code. Fix only still-valid issues, skip the
rest with a brief reason, keep changes minimal, and validate.



In `@actions/mqtt.ts`:
- Line 89: The console.log on the MQTT config line prints the full broker URL
via host (which is urlObj.href) and can leak userinfo/credentials; update the
logging to avoid logging urlObj.href — instead log safe components like
urlObj.hostname and urlObj.port or the existing hostWithoutPort/cleanHost (or
redact userinfo) and keep the other values (wssUrl, scopedPrefix,
telemetryTopic, statusTopic) unchanged; locate the console.log in
actions/mqtt.ts and replace the host interpolation with a sanitized value
(hostname/port or masked string).

In `@app/api/devices/auth/route.ts`:
- Around line 17-23: The handler currently assigns username/password from
formData.get(...) or request.json() without type-checking, which can pass
non-string values into the Prisma lookup and cause 500s; update the logic around
username and password (the variables assigned after formData.get and
request.json(), and the branch that handles the JSON body) to validate that both
are strings (e.g., typeof === "string") before proceeding, and return a 400
response for malformed types; apply the same checks where username/password are
used later (the other occurrence around lines 32-34) so only validated string
values are sent to Prisma queries and authentication logic.

In `@components/devices/device-add-wizard.tsx`:
- Around line 142-153: The JSX string "Since standard ESP32-S3 boards don't have
printed serial numbers," in the details block of the DeviceAddWizard component
triggers react/no-unescaped-entities; fix it by escaping the apostrophe—either
replace "don't" with "do not", use an HTML entity (&apos;), or wrap the string
as {"don't"}—so update that text node in device-add-wizard.tsx (inside the
details/paragraph containing the ESP32-S3 sentence) to remove the unescaped
single quote.

In `@components/devices/provisioning-card.tsx`:
- Around line 81-129: The BLE GATT connection may remain open on exceptions
because device.gatt?.disconnect() is only called on the success path; update the
flow so the discovered device (from nav.bluetooth.requestDevice) is declared in
an outer scope and always disconnected in the finally block (or in the catch
before rethrowing) if device.gatt?.connected or device.gatt exists.
Specifically, keep the existing calls to nav.bluetooth.requestDevice,
device.gatt?.connect(), and service/characteristic usage but ensure you call
device.gatt?.disconnect() in finally (or check device.gatt?.connected) so any
error thrown during getPrimaryService, getCharacteristic, writeValue, etc. will
still disconnect the device; preserve setIsPending(false) and
setStep("configure"/"success") behavior.

In `@components/settings/device-settings-card.tsx`:
- Line 36: The toast.error call uses result.error which may be undefined and
produce a blank toast; update the error handling in the DeviceSettingsCard
component to guard and provide a fallback message (e.g., "Failed to save
settings") when result.error is falsy—replace the raw toast.error(result.error)
usage with a guarded expression (result?.error || '<fallback message>') so users
always see a meaningful error string.

In `@firmware/src/main.cpp`:
- Line 334: The code currently sets doc["timestamp"] = "" which publishes an
empty timestamp and breaks downstream parsing; change the logic in main.cpp to
only add the "timestamp" key to doc when the device clock/time is valid (i.e.,
when your RTC/timecheck indicates a synced time) instead of assigning an empty
string. Locate the doc["timestamp"] assignment and wrap it in a conditional that
verifies a valid timestamp (or omit the key entirely) so no empty string is
emitted to telemetry consumers.
- Line 237: Replace the incorrect Preferences write call
preferences.setBool("provisioned", true) with the correct ESP32 Arduino API
method preferences.putBool(...) so the boolean is persisted; update the call
site where preferences.setBool is used (the preferences object and key
"provisioned") to preferences.putBool("provisioned", true).
- Line 133: Remove the insecure TLS override by deleting the call to
secureClient.setInsecure() and instead configure server certificate validation:
load the broker root CA into the TLS client using secureClient.setCACert(...) or
secureClient.setCACertBundle(...), and optionally enable client authentication
(mTLS) if required; also ensure the device clock is set before connecting so
certificate validity checks succeed and replace any remaining uses of
secureClient.setInsecure() in main() with the validated CA-based setup.
- Around line 136-145: The mqttClient.setServer call is being passed
host.c_str() from a local String (host) in setup(), which will dangle after
return and cause connection failures; also the current parsing of brokerUrl
misparses IPv6 literals and nonstandard schemes. Fix by parsing brokerUrl in a
robust way inside the same scope: strip the optional scheme, detect IPv6
bracketed hosts (if host starts with '[' take content until ']'), otherwise take
host up to the last ':' for port separation, default port to 8883 if absent, and
store the resulting hostname in a persistent buffer or class/global String
(e.g., a static char[] or a member String) so that
mqttClient.setServer(persistentHost.c_str(), port) is given a stable pointer;
update code locations that use brokerUrl, mqttClient.setServer, host, and
setup() accordingly.

In `@lib/prisma.ts`:
- Around line 9-11: The code currently sets ssl.rejectUnauthorized = false in
the pg Pool config (the ssl.rejectUnauthorized setting inside the new Pool
configuration), which disables TLS certificate verification; change this to a
secure pattern by removing rejectUnauthorized:false (or set
rejectUnauthorized:true) and instead provide a trusted CA when needed (e.g.,
pass ssl: { rejectUnauthorized: true, ca: process.env.DATABASE_SSL_CA } or
similar), and only allow skipping verification in local/dev behind an explicit
env flag (e.g., if process.env.DB_ALLOW_SELF_SIGNED === 'true') so production
always enforces TLS verification; update the Pool/new Pool config accordingly
where ssl.rejectUnauthorized is currently set.

In `@prisma/schema.prisma`:
- Around line 174-181: The Device model currently persists a reversible MQTT
secret in the mqttPassword field; change storage to a non-reversible hash and
update provisioning flows to never read raw secrets back from the DB.
Specifically: rename or replace Device.mqttPassword with mqttPasswordHash (store
a salted hash using a strong KDF like Argon2/Bcrypt), update code paths that
create/provision devices to generate and return the plaintext token once at
provisioning (then only persist the hash), and modify authentication logic to
verify presented tokens against mqttPasswordHash instead of retrieving a
plaintext secret; also add a data migration to rotate existing secrets and
update tests and any functions that reference mqttPassword accordingly.

---

Outside diff comments:
In `@actions/mqtt.ts`:
- Around line 50-56: When handling an explicit MQTT_BROKER_WS_URL (variable
wsEnv) the code currently logs parse errors but continues using the invalid
value; update the wsEnv handling in the block that sets wssUrl and urlObj so
that if new URL(wsEnv) throws, you fail fast: throw a clear Error (or call
process.exit with a helpful message) indicating MQTT_BROKER_WS_URL is invalid
rather than continuing. Reference the wsEnv/wssUrl/urlObj logic where the URL is
parsed and ensure the thrown error or exit includes the original wsEnv value for
diagnostics.

---

Nitpick comments:
In `@__TEST__/actions/device.test.ts`:
- Around line 26-147: Add unit tests covering the new unclaimDevice action
(success path and negative cases) and expand getDeviceProvisioningData tests to
cover NOT_FOUND and UNAUTHORIZED/ownership denial; specifically, write tests
that mock auth to return no session and a different user, mock
prisma.device.findUnique to return null for NOT_FOUND and a device owned by
another user for ownership errors, and mock prisma.device.update (or whichever
persistence method unclaimDevice uses) to assert it is called with the expected
data when unclaimDevice succeeds (e.g., clearing projectId/userId or updating
status) and that unclaimDevice returns the proper error messages when
unauthorized or when the device does not exist; reference the functions
unclaimDevice and getDeviceProvisioningData and the prisma calls
(prisma.device.findUnique, prisma.device.update) to locate where to add these
tests.

In `@__TEST__/api/device-auth.test.ts`:
- Around line 18-83: Add a test that sends application/x-www-form-urlencoded
credentials to the POST handler to verify form parsing; construct a Request to
"http://localhost/api/devices/auth" with header
"content-type":"application/x-www-form-urlencoded" and body
"username=SN-ESP32-999&password=secure-token-xyz", mock prisma.device.findUnique
(same as other tests) and assert response.status is 200, body.authenticated is
true, and that prisma.device.findUnique was called with where: { serialNumber:
"SN-ESP32-999" }; you can mirror the JSON-success test but change the
content-type, body format, and keep using the POST function and
prisma.device.findUnique mock.

In `@package.json`:
- Line 31: Update the package.json dependency so eslint-config-next matches the
installed Next.js minor/patch: change the "eslint-config-next" entry to the same
version as "next" (16.2.7) to avoid mismatched lint rules; then reinstall/update
the lockfile (npm/yarn install) and run the linter to ensure rules reflect the
updated Next.js version.
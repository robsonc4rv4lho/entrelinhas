# Android build baseline — Entrelinhas

## Confirmed from the live Floot project
- Android application ID: `com.robsoncarvalho.entrelinhas`.
- Display name: `Entrelinhas`.
- Android system-bar background: `#0f0e17`, with light icons.
- The app is a React 19 application using React Router 6 and TanStack Query.
- The original login/register screens and password forms are present in the Floot source.
- The login screen includes ten locally referenced illustrations, plus CVV 188 and SAMU 192 links.
- The Floot dependency manifest and Android manifest have been mirrored into this repository as reference files.

## Important migration constraints
1. The mirrored Android manifest is a reference, not a drop-in manifest. The Floot-only `FlootLinkRouterActivity` must not be used by the standalone app.
2. The React source depends on Floot's generated runtime, routing conventions, endpoint transport, database and session helpers. Copying TSX files alone does not create a runnable web build.
3. Existing password hashes are bcrypt-based. Keep verification in a trusted server-side endpoint; never ship database credentials, Supabase secret/service-role keys, JWT signing secrets or bcrypt data in the APK.
4. The `/_cdn/static/` image paths must be copied to app-owned static assets and rewritten before the Floot CDN can be removed.
5. Supabase schema/RLS has been created, but no account or diary data has been migrated. The original Floot app and database remain the source of truth until a verified migration is completed.

## Build readiness
**Not yet buildable.** The GitHub repository currently has no root `package.json`, web bundler entry point, Capacitor configuration, Gradle wrapper or Android `app/` module. The old Floot APK is not a substitute for the source project.

## Required next implementation sequence
1. Complete the source mirror: application entry point, route map, every used component/helper/endpoint, and all referenced static assets.
2. Identify and replace Floot-specific runtime imports and endpoint transport with a small standalone API client.
3. Implement server-side auth/session and data endpoints against the new database without exposing privileged credentials.
4. Add a reproducible web build and verify all routes and assets locally/CI.
5. Add Capacitor/Android Gradle project and GitHub Actions APK build.
6. Install and test the APK on Android 16 before considering the migration complete.

## Verified status
- Supabase project exists and the initial 11-table schema has RLS enabled.
- No Supabase user/data migration has been performed.
- No standalone APK has been compiled from this repository.

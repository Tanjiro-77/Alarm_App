# ByDrop Alarm — Deployment & Release Guide

This guide covers everything needed to ship ByDrop Alarm from this repository. Items marked **MANUAL** require accounts, domain ownership, store credentials or physical devices that cannot be completed from code.

## 1. Prerequisites

- Node.js 22+ and npm
- Expo account with access to the project owner `arnav5569` (or override with `EXPO_OWNER`)
- EAS CLI: `npm install -g eas-cli` (or use `npx eas-cli`)
- Apple Developer Program membership and an App Store Connect app record
- Google Play Console account with the `com.bydrop.alarm` app record
- A domain you control (examples use `bydropalarm.app`; replace with your real domain)

## 2. Verify app identity and EAS project

`app.json` currently contains:

- iOS bundle identifier: `com.bydrop.alarm`
- Android package: `com.bydrop.alarm`
- URL scheme: `bydropalarm`
- `owner: "arnav5569"` and `extra.eas.projectId: "aad8c00a-b344-42a6-8bd3-0511a6ac45fc"`

**MANUAL:** Confirm you own these identifiers and the EAS project:

```bash
eas login
eas whoami
eas project:info
```

If the project ID or owner differs, run `eas init` / `eas update:configure`, or override with `EXPO_OWNER` and `EAS_PROJECT_ID` environment variables (`app.config.js` layers them over `app.json`).

## 3. Environment configuration

Copy `.env.example` to `.env.local` for local builds. In EAS, create environment variables per profile (`development`, `preview`, `production`) with `eas env:create` or the Expo dashboard.

| Variable | Required | Notes |
|---|---|---|
| `EXPO_PUBLIC_APP_DOMAIN` | For Universal/App Links | Host only, e.g. `bydropalarm.app`. Adds `ios.associatedDomains` and an auto-verify Android App Link intent filter in `app.config.js`. |
| `EXPO_PUBLIC_OPENWEATHER_API_KEY` | Optional | Without it weather uses deterministic demo data. |
| `EXPO_PUBLIC_SENTRY_DSN` | Optional | Crash reporting. Install `@sentry/react-native` first (see below). Nothing sends unless the user enables anonymous diagnostics in Settings. |
| `EXPO_PUBLIC_ANALYTICS_ENDPOINT` | Optional | Receives privacy-sanitized usage events only when the user opts in. |
| `EXPO_OWNER`, `EAS_PROJECT_ID` | Optional | Override the values in `app.json`. |

### Sentry / analytics activation

The telemetry facade (`src/services/telemetry.js`) lazily requires `@sentry/react-native`; the package is intentionally not installed by default so tests and Expo Go work without native modules. To enable crash reporting:

```bash
npx expo install @sentry/react-native
npx expo config --type public   # confirm the Sentry config plugin is present if added
```

Set `EXPO_PUBLIC_SENTRY_DSN` in the EAS environment. Events are stripped of emails, phone numbers and long identifiers before sending; alarm labels and personal data are never sent. Users must explicitly enable **Anonymous diagnostics** in Settings (default off).

**MANUAL:** Provide a real DSN and analytics endpoint (or leave blank to keep telemetry disabled).

## 4. Development build

Camera, NFC, notifications, app shortcuts and native config plugins are best verified in a development build:

```bash
npx eas-cli build --profile development --platform all
```

Install the resulting build on a simulator/emulator or physical device, then run `npx expo start --dev-client`.

`eas.json` profiles:

- `development` — development client, internal distribution, Android APK
- `indus-apk` — store-distributed APK (internal testing)
- `production` — auto-incrementing version/build, Android App Bundle (`.aab`)

**MANUAL:** Run the build (requires Expo login/token and network) and verify startup, alarms, notifications, camera, NFC, shake and shortcuts on real hardware.

## 5. Domain, Universal Links and App Links

The website lives in `website/` (Next.js 14, App Router). Every page is statically prerendered and served by Vercel's native Next.js pipeline — do **not** re-enable `output: 'export'` in `website/next.config.js`, because Vercel's framework preset requires `.next/routes-manifest.json`, which a static export never generates (the deployment then fails with "routes-manifest.json couldn't be found"). Build locally with:

```bash
cd website
npm ci
NEXT_PUBLIC_SITE_URL=https://bydropalarm.app npm run build
# connect the repo to Vercel (root directory: website/) or deploy .next/ per your host
```

The site contains templates under `website/public/.well-known/` which are served from the site root:

- `apple-app-site-association` — replace `TEAMID` with your Apple Developer Team ID (`TEAMID.com.bydrop.alarm`). Must be served over HTTPS at `/.well-known/apple-app-site-association` with `Content-Type: application/json` and no redirects.
- `assetlinks.json` — replace `REPLACE_WITH_ANDROID_SHA256_FINGERPRINT` with the SHA-256 signing certificate fingerprint (Play App Signing certificate from Play Console → Setup → App signing, or `keytool -list -v -keystore <keystore>` for local upload keys).

**MANUAL steps:**

1. Buy/configure the domain and point DNS at your host (A/CNAME records for apex/www; HTTPS certificate).
2. Replace the two placeholders above and deploy the site.
3. Verify `https://<domain>/.well-known/apple-app-site-association` and `https://<domain>/.well-known/assetlinks.json` return valid JSON with HTTP 200.
4. Set `EXPO_PUBLIC_APP_DOMAIN=<domain>` in EAS, rebuild, and test links on physical devices (`https://<domain>/alarms`, `/timer`, `/focus`, `/stats`; notes: these paths are declared in the AASA template and map to the app's routes).
5. Configure website env vars (`.env.example`): store URLs, support/privacy/legal emails, optional social links and Google Search Console verification.
6. Configure hosting rewrites only if needed; do not rewrite or redirect `/.well-known/*`.

## 6. Release builds, submission and CI

CI (`.github/workflows/ci.yml`) runs lint, typecheck, Jest with coverage, `expo-doctor` and the website lint/build on PRs and pushes to `main`.

Tag-driven build (`.github/workflows/eas-build.yml`): push a `v*` tag (or dispatch manually) to run `eas build --platform all --profile production --non-interactive --no-wait`.

Required GitHub secret:

- `EXPO_TOKEN` — create at https://expo.dev/settings/access-tokens

Manual release steps:

```bash
# Build production artifacts
npx eas-cli build --platform all --profile production

# Submit latest builds (after store credentials are configured in EAS)
npx eas-cli submit --platform ios --profile production --latest
npx eas-cli submit --platform android --profile production --latest
```

`.github/workflows/eas-submit.yml` is a manual-dispatch wrapper around the same submit commands. Store credentials (App Store Connect API key / Apple ID app-specific password, Google Play service account JSON) must be configured with `eas credentials` or EAS dashboard before submission.

**MANUAL:** Complete the store forms, upload screenshots/video/feature graphic and submit for review using [`STORE_SUBMISSION_CHECKLIST.md`](./STORE_SUBMISSION_CHECKLIST.md).

## 7. Website legal pages

Privacy Policy (`/privacy`) and Terms of Service (`/terms`) are implemented in `website/src/app/privacy/page.tsx` and `website/src/app/terms/page.tsx`. After deployment, use these hosted URLs in App Store Connect and Play Console:

- `https://<domain>/privacy/`
- `https://<domain>/terms/`

`next.config.js` uses `trailingSlash: true`, so trailing slashes are canonical.

## 8. Current limitations / not done from code

- No home-screen widgets, Live Activities, Dynamic Island or StandBy widgets — the experimental widget code/assets were removed. Home-screen **app shortcuts** are implemented.
- No real EAS build, TestFlight/Play upload, physical-device test, accessibility audit or performance profile has been performed.
- Website dependencies/build and deployment must be validated in your environment.
- Weather requires an OpenWeatherMap key for live data; otherwise demo data is shown.

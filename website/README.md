# ByDrop Alarm - Website

Marketing site for ByDrop Alarm built with Next.js 14 (App Router), TypeScript and CSS variables. Every page is statically prerendered and served through Vercel's native Next.js pipeline (no `output: 'export'` — Vercel's framework preset requires `.next/routes-manifest.json`, which static export does not produce).

## Pages

- `/` - Hero, features, download section
- `/privacy` - Privacy Policy
- `/terms` - Terms of Service
- `/robots.txt` and `/sitemap.xml` - generated from `NEXT_PUBLIC_SITE_URL`

## Getting started

Requires Node.js 18+ (CI uses Node 22).

```bash
cd website
npm install
npm run dev
```

Open http://localhost:3000.

### Environment

Copy `.env.example` to `.env.local` and adjust values. Nothing is a secret: all variables are `NEXT_PUBLIC_*`.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical site origin used in metadata, sitemap and robots |
| `NEXT_PUBLIC_IOS_APP_STORE_URL` | iOS listing URL (blank shows "coming soon") |
| `NEXT_PUBLIC_ANDROID_PLAY_STORE_URL` | Google Play listing URL |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional Search Console token |
| `NEXT_PUBLIC_PRIVACY_EMAIL`, `NEXT_PUBLIC_LEGAL_EMAIL`, `NEXT_PUBLIC_SUPPORT_EMAIL` | Contact addresses shown in legal pages and footer |
| `NEXT_PUBLIC_TWITTER_URL`, `NEXT_PUBLIC_GITHUB_URL` | Optional social links (hidden when blank) |

The default domain in examples is `bydropalarm.app`; replace it with your real domain in `.env.local` and in the app's `EXPO_PUBLIC_APP_DOMAIN`.

## Build and deploy

```bash
npm run lint
npm run build   # writes static output to out/
```

Deploy the `out/` directory (Vercel, Netlify, Cloudflare Pages, S3 + CloudFront, etc.). `next.config.js` sets `trailingSlash: true`, so legal URLs are `/privacy/` and `/terms/`.

## Universal Links / Android App Links

Templates live in `public/.well-known/` and are copied into `out/.well-known/` by the build:

- `public/.well-known/apple-app-site-association` - replace `TEAMID` with your Apple Developer Team ID.
- `public/.well-known/assetlinks.json` - replace `REPLACE_WITH_ANDROID_SHA256_FINGERPRINT` with your Android signing certificate SHA-256 fingerprint.

Serve these files over HTTPS at `/.well-known/...` as JSON with no redirects. See [`../docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md) for the full checklist.

## Project structure

```
website/
  src/app/            App Router pages, layout, sitemap, robots
  src/components/     Header, Hero, Features, Download, Footer
  public/             og-image, .well-known templates
  next.config.js      Static export configuration
  vercel.json         Vercel headers/configuration
```

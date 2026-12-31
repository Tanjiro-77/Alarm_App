# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| `1.1.x` | Yes |
| `< 1.1.0` | No — please upgrade |

## Reporting a Vulnerability

If you discover a security or privacy vulnerability in **Mornix** (app or website), please **do not** open a public issue.

Instead, email **`arnavkhari.77@gmail.com`** with:
- A clear description of the issue and potential impact
- Steps to reproduce (device model, Android version, app version)
- Any relevant screenshots or logs (remove personal data)

We aim to acknowledge reports within **48 hours** and ship a fix as soon as verified.

## Privacy & Security Design

- All alarms, routines, wake history, mood check-ins, and exam countdowns stay **locally on device**.
- `android.permission.RECORD_AUDIO` is explicitly **blocked** in `app.json`.
- Optional crash diagnostics stay **off** unless explicitly enabled in Settings.
- Optional weather requests send only coordinates/city to Open-Meteo (no account, no tracking ID).

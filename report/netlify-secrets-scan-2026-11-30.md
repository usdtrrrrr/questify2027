# Netlify Secrets Scanner Remediation Report

- **Date**: 2026-11-30
- **Overall Status**: **PASS**
- **Note on Netlify Build Log**: No remote Netlify build log file is present in this workspace, so the exact variable name printed on Netlify's `"Secret env var ... value detected"` line could not be read directly from Netlify. Instead, every environment variable declared in `.env.example`, runtime process environment, `next.config.ts`, repository source files, and compiled `.next` build artifacts was audited and remediated.

---

## 1. Root Causes Found & Fixed

### A. Build-time inlining of `NEXTAUTH_URL` / `APP_URL` into `.next` (`next.config.ts`)
- **Before fix**: `next.config.ts` contained:
  ```ts
  env: {
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || process.env.APP_URL || 'http://localhost:3000',
  },
  ```
- **Why this failed Netlify Secrets Scanner**: Next.js `env` config uses Webpack `DefinePlugin` to inline literal env values directly into both client chunks and server bundles. Pre-fix scan of `.next` confirmed:
  ```text
  [HIT in .next] var=NEXTAUTH_URL (runtime, len=21) -> .next/server/vendor-chunks/next-auth.js, .next/static/chunks/app/layout.js, .next/static/chunks/app/page.js, .next/static/chunks/main-app.js
  ```
- **Fix**: Removed `env: { NEXTAUTH_URL: ... }` from `next.config.ts`. Client-side `SessionProvider` (`app/providers.tsx`) already uses relative `basePath="/api/auth"`, while server-side `next-auth`, `middleware.ts`, and dynamic `app/sitemap.ts` (`export const dynamic = 'force-dynamic'`) read `process.env.NEXTAUTH_URL` at request time only.

### B. Hardcoded fallback cron secret (`app/api/admin/attempts/cron/route.ts`)
- **Before fix**: Line 23 fell back to a hardcoded string `'questify_cron_secret'`, and line 28 allowed `x-vercel-cron: 1` bypass when `CRON_SECRET` was unset.
- **Fix**: Removed `'questify_cron_secret'` and the unauthenticated header bypass; `CRON_SECRET` / `ADMIN_SECRET` must be non-empty server-side env vars to authorize bearer/query cron requests.

### C. Hardcoded deployment URL in `.env.example`
- **Before fix**: `.env.example` line 13 contained a real Cloud Run URL in `NEXTAUTH_URL="..."`.
- **Fix**: Replaced with placeholder `NEXTAUTH_URL="https://your-domain.example.com"`.

### D. Public & short env vars vs. true secrets (`NEXT_PUBLIC_*` audit)
- Confirmed only one `NEXT_PUBLIC_` variable exists in the codebase: `NEXT_PUBLIC_SERVER_LIST` (public HTTPS gateway URLs in `components/GoGateway.tsx`).
- Confirmed zero secrets use `NEXT_PUBLIC_` (`MONGODB_URI`, `DATABASE_URL`, `NEXTAUTH_SECRET`, `GEMINI_API_KEY`, `CRON_SECRET`, `ADMIN_SECRET`, `TEST_AUTH_SECRET` are strictly server-only).
- Identified short/public variables whose values legitimately appear in the repo or `.next` (e.g., `MONGODB_DB="questify"` matching app name `"questify"`, `NEXT_PUBLIC_SERVER_LIST` in client bundle, `ENABLE_TEST_AUTH="false"`, `BUILD_LOW_MEMORY="true"`, `NODE_ENV="production"`).

---

## 2. `netlify.toml` Configuration (`PASS`)

Created `/netlify.toml` with `SECRETS_SCAN_OMIT_KEYS` scoped strictly to non-secret public URLs, database names, and short boolean/mode flags (all true secrets remain scanned):

```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  # Omit only non-secret public URLs, database names, and short boolean/mode flags.
  # True secrets (MONGODB_URI, DATABASE_URL, NEXTAUTH_SECRET, GEMINI_API_KEY,
  # CRON_SECRET, ADMIN_SECRET, TEST_AUTH_SECRET) remain scanned by Netlify.
  SECRETS_SCAN_OMIT_KEYS = "NEXT_PUBLIC_SERVER_LIST,NEXTAUTH_URL,APP_URL,MONGODB_DB,MONGODB_DB_TEST,ENABLE_TEST_AUTH,BUILD_LOW_MEMORY,ALLOW_PROD_SCRIPT,DISABLE_HMR,NODE_ENV"
```

---

## 3. Clean Production Build & Literal Grep Verification (`PASS`)

Ran a clean build (`rm -rf .next && npm run build`) with real runtime env vars (`MONGODB_URI`, `NEXTAUTH_SECRET`, `APP_URL`) plus synthetic canary values for `GEMINI_API_KEY`, `CRON_SECRET`, `ADMIN_SECRET`, `TEST_AUTH_SECRET`, and `NEXTAUTH_URL`:

### Production Build Output (literal)

```text
   Collecting page data ...
   Generating static pages (0/51) ...
   Generating static pages (12/51)
   Generating static pages (25/51)
   Generating static pages (38/51)
 ✓ Generating static pages (51/51)
   Finalizing page optimization ...
   Collecting build traces ...
+ First Load JS shared by all                         102 kB
ƒ Middleware                                         56.6 kB
BUILD_EXIT=0
```

### Literal Grep Verification Output

```text
=== 1. GREP .next FOR CANARY SECRETS & BUILD-TIME NEXTAUTH_URL ===
NO_MATCHES (exit=1)

=== 2. GREP REPO & .next FOR REAL RUNTIME SECRETS (REDACTED) ===
APP_URL (len=70): .next matches=0 (none) | repo matches=0 (none)
NEXTAUTH_SECRET (len=13): .next matches=0 (none) | repo matches=0 (none)
MONGODB_URI (len=100): .next matches=0 (none) | repo matches=0 (none)

=== 3. GREP REPO FOR NEXT_PUBLIC_ VARS ===
components/GoGateway.tsx:15:const RAW_SERVER_LIST = process.env.NEXT_PUBLIC_SERVER_LIST || '';
lib/gateway.ts:34: * Parses NEXT_PUBLIC_SERVER_LIST:
.env.example:33:# NEXT_PUBLIC_SERVER_LIST: Comma-separated HTTPS server URLs for the /go gateway redirector
.env.example:34:NEXT_PUBLIC_SERVER_LIST=""
netlify.toml:9:  SECRETS_SCAN_OMIT_KEYS = "NEXT_PUBLIC_SERVER_LIST,NEXTAUTH_URL,APP_URL,MONGODB_DB,MONGODB_DB_TEST,ENABLE_TEST_AUTH,BUILD_LOW_MEMORY,ALLOW_PROD_SCRIPT,DISABLE_HMR,NODE_ENV"

=== 4. GREP REPO FOR HARDCODED FALLBACKS / REAL DEPLOY URL ===
NO_MATCHES (exit=1)
```

---

## 4. Next Step on Netlify

Re-run the Netlify deploy with these changes. If Netlify still flags a variable name on `"Secret env var <NAME> value detected"`, verify in Netlify Site Settings -> Environment Variables whether `<NAME>` is a short/non-secret custom var (if so, add it to `SECRETS_SCAN_OMIT_KEYS`), or if it is a secret whose value is too short (e.g. a 4-character `CRON_SECRET` that collides with common English/JS substrings in bundles), rotate it to a high-entropy 32+ character random value.

# QUAD CSE — Phase 4, Step 08: Supabase Authentication & Protected Routes

**Authentication Provider:** Supabase Auth (`@supabase/ssr` + `@supabase/supabase-js`)  
**Session Transport:** HTTP-only / SSR cookie-based sessions refreshed via Next.js 16 [`src/proxy.ts`](../../src/proxy.ts)  
**Status:** Implemented, built, and verified against local Next.js production server.

---

## 1. Implemented Authentication Flows

| Flow | UI / Page | Server Endpoint / Handler | Security Controls |
| :--- | :--- | :--- | :--- |
| **Email Sign-In** | [`LoginForm`](../../src/components/forms/login-form.tsx) (`/login`) | [`POST /api/auth/login`](../../src/app/api/auth/login/route.ts) | Zod validation, IP+email sliding-window rate limit (5 attempts / 15 min), email verification check (`email_confirmed_at`), MFA `aal1`/`aal2` check, non-enumerating `401` errors. |
| **Sign-Out** | [`SignOutButton`](../../src/components/auth/sign-out-button.tsx) | [`POST /api/auth/logout`](../../src/app/api/auth/logout/route.ts) | Server-side `supabase.auth.signOut()` clearing SSR session cookies. |
| **Password Reset Request** | [`ForgotPasswordForm`](../../src/components/forms/forgot-password-form.tsx) (`/forgot-password`) | [`POST /api/auth/forgot-password`](../../src/app/api/auth/forgot-password/route.ts) | Rate-limited (3 requests / 15 min), PKCE callback redirect (`/auth/callback?next=/reset-password`), generic non-enumerating `200` response. |
| **Password Update** | [`ResetPasswordForm`](../../src/components/forms/reset-password-form.tsx) (`/reset-password`) | [`POST /api/auth/reset-password`](../../src/app/api/auth/reset-password/route.ts) | Requires active verified reset session (`supabase.auth.getUser()`), rate-limited, Zod password policy (`min 8`). |
| **PKCE Auth Callback** | — | [`GET /auth/callback`](../../src/app/auth/callback/route.ts) | Exchanges PKCE `code` for SSR cookie session (`exchangeCodeForSession`), validates relative `next` path to prevent open redirects. |
| **Restricted Registration** | [`RegisterForm`](../../src/components/forms/register-form.tsx) (`/register`) | [`POST /api/auth/register`](../../src/app/api/auth/register/route.ts) | **Verification-controlled:** blocks registration (`403`) unless `ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS` is explicitly configured; requires email confirmation; **never** assigns staff or admin roles. |

---

## 2. Session Persistence, Server Validation & Protected Routes

- **Proxy Session Refresh & Route Guard:** [`src/lib/supabase/proxy.ts`](../../src/lib/supabase/proxy.ts) refreshes session claims on incoming requests and redirects unauthenticated requests for `/dashboard`, `/student`, and `/admin` to `/login?redirectTo=...`.
- **Server-Side Session Validation:** [`src/lib/supabase/auth.ts`](../../src/lib/supabase/auth.ts) validates sessions via `supabase.auth.getUser()` (`getCurrentUser()`, `requireAuthenticatedUser()`, `isEmailVerified()`, `getUserAccessContext()`).
- **Student Portal Guard:** [`src/app/(student)/layout.tsx`](../../src/app/(student)/layout.tsx) rejects unauthenticated or unverified-email users (`redirect("/login?error=...")`) before rendering [`/dashboard`](../../src/app/(student)/dashboard/page.tsx).
- **Staff/Admin Portal Guard & MFA Readiness:** [`src/app/(admin)/layout.tsx`](../../src/app/(admin)/layout.tsx) requires:
  1. Authenticated session + verified email (`isEmailVerified`).
  2. Active, non-revoked, non-expired privileged role in `user_role_assignments` (`PRIVILEGED_STAFF_ROLES`).
  3. Checks `getMfaStatus()` (`aal1`/`aal2` + verified TOTP factors) and surfaces an MFA enrollment notice on [`/admin`](../../src/app/(admin)/admin/page.tsx) when TOTP MFA is not yet enrolled.

---

## 3. Rate Limiting & Abuse Protections

- [`src/lib/auth/rate-limit.ts`](../../src/lib/auth/rate-limit.ts) implements a sliding-window rate limiter keyed by client IP and normalized email (`429 Too Many Requests` + `Retry-After` header) across `/api/auth/login`, `/api/auth/forgot-password`, `/api/auth/reset-password`, and `/api/auth/register`.
- Complements Supabase Auth's built-in rate limits (and can be paired with Upstash Redis / Vercel Firewall for distributed multi-region enforcement in production).

---

## 4. Verification & Test Results

1. **Lint, Typecheck & Build:**
   - `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0` (`31` routes compiled, `ƒ Proxy (Middleware)` active).
2. **Live Production Server Flow Tests (`next start -p 3005`):**
   - `GET /dashboard` (unauthenticated) → `307 /login?redirectTo=%2Fdashboard`
   - `GET /admin` (unauthenticated) → `307 /login?redirectTo=%2Fadmin`
   - `POST /api/auth/register` (no `ALLOWED_INSTITUTIONAL_EMAIL_DOMAINS` configured) → `HTTP 403` (restricted registration notice)
   - `POST /api/auth/login` (invalid credentials, attempts 1–5) → `HTTP 401 {"error":"Invalid email or password."}`
   - `POST /api/auth/login` (attempt 6) → `HTTP 429 {"error":"Too many sign-in attempts. Please wait before trying again."}`
   - `POST /api/auth/forgot-password` → `HTTP 200` (generic non-enumerating message)
   - `POST /api/auth/logout` → `HTTP 200 {"ok":true,"redirectTo":"/login"}`

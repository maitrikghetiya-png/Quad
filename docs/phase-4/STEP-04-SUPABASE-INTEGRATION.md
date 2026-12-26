# QUAD CSE — Phase 4, Step 04: Supabase Next.js App Router Integration

**Framework:** Next.js `16.5.3` (App Router)  
**Packages Installed:** `@supabase/supabase-js`, `@supabase/ssr` (official SSR approach; no deprecated auth-helpers packages)

---

## 1. Architecture & Implemented Files

| File | Purpose |
| :--- | :--- |
| `src/types/database.ts` | Central TypeScript `Database` schema types and core enums (`campus_code`, `user_role`, `drive_tier`, `trust_standing`). |
| `src/lib/supabase/env.ts` | Validated environment variable accessors supporting `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SECRET_KEY` (with legacy fallbacks). |
| `src/lib/supabase/client.ts` | Singleton browser Supabase client (`createBrowserClient<Database>`) for Client Components. |
| `src/lib/supabase/server.ts` | Cookie-aware server Supabase client (`createServerClient<Database>`) for Server Components, Server Actions, and Route Handlers. |
| `src/lib/supabase/admin.ts` | Server-only admin client (`createAdminClient`) with browser-environment guard. |
| `src/lib/supabase/proxy.ts` | `updateSession(request)` helper refreshing Supabase JWT claims and cookies safely. |
| `src/proxy.ts` | Next.js 16 request proxy (replacing legacy `middleware.ts`) invoking `updateSession(request)`. |
| `src/lib/supabase/auth.ts` | Server-side auth helpers: `getCurrentUser()`, `requireAuthenticatedUser()`, and `getUserClaims()`. |
| `src/lib/supabase/errors.ts` | Centralized `SupabaseServiceError` class and `normalizeSupabaseError()` helper. |
| `src/lib/supabase/queries.ts` | Reusable `executeSupabaseQuery()` wrapper with consistent error normalization. |
| `src/lib/supabase/index.ts` | Barrel exports for standard client/server/auth/query helpers (admin client kept isolated in `admin.ts`). |

---

## 2. Security & Session Refresh Design

- **Cookie-Based SSR Sessions:** Auth tokens are stored in HTTP cookies managed by `@supabase/ssr`, never in `localStorage` or `sessionStorage`.
- **Next.js 16 `proxy.ts`:** Refreshes session claims via `supabase.auth.getClaims()` on matched requests without caching private auth state.
- **Secret Isolation:** `createAdminClient()` is separated from `src/lib/supabase/index.ts` and throws if invoked in a browser context.

---

## 3. Verification

- `npm run lint` — Passed with exit code `0`.
- `npx tsc --noEmit` — Passed with exit code `0`.
- `npm run build` — Passed with exit code `0` (including Next.js 16 `proxy.ts` compilation).

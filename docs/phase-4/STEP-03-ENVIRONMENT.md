# QUAD CSE — Phase 4, Step 03: Environment Configuration

This document describes the environment variable configuration for the QUAD CSE Supabase integration. **Actual credentials are never stored in Git or printed in documentation.**

---

## 1. Environment Variables

| Variable | Visibility | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client & Server) | Base HTTPS URL of the `quad-cse` Supabase project (`https://<project-ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public (Client & Server) | Supabase Publishable API key (`sb_publishable_...`), safe for browser use when Row-Level Security (RLS) is enabled. *(Legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported as a fallback in `src/lib/supabase/env.ts`.)* |
| `SUPABASE_SECRET_KEY` | **Server-Only (Secret)** | Supabase Secret API key (`sb_secret_...`) that bypasses RLS. **Never** prefix with `NEXT_PUBLIC_`, never import in Client Components, and never commit. *(Legacy `SUPABASE_SERVICE_ROLE_KEY` is also supported as a fallback.)* |
| `NEXT_PUBLIC_SITE_URL` | Public (Client & Server) | Base URL for metadata, canonical links, and auth redirects (`http://localhost:3000` locally; `https://quadcse.com` in production). |

---

## 2. Files & Git Exclusion

- **Template:** [`.env.example`](../../.env.example) contains placeholder variable names only and is safe to commit.
- **Local Secrets:** `.env.local` stores local development keys and is excluded from Git by `.gitignore` (line 34: `.env*`).
- **Production Secrets:** Configured directly in **Vercel → Project Settings → Environment Variables** (Production & Preview scopes), never in repository files.

---

## 3. Where to Obtain Credentials in Supabase Dashboard

1. Open your `quad-cse` project in the Supabase Dashboard.
2. Navigate to **Project Settings (gear icon) → API Keys** (or **Data API**).
3. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - **Secret key** (`sb_secret_...`) → `SUPABASE_SECRET_KEY`
4. Paste these values into `.env.local` (locally) or Vercel Environment Variables (deployments).

---

## 4. Key Rotation & Safety

- If `SUPABASE_SECRET_KEY` is ever exposed, immediately revoke/rotate it in **Supabase Dashboard → Project Settings → API Keys**.
- Never log `process.env.SUPABASE_SECRET_KEY` or pass it to client components.

# QUAD CSE — Phase 4, Step 02: Supabase Infrastructure Setup

> **Manual Action Required:** The `supabase` CLI is not installed in this environment and no Supabase account/MCP integration is connected. You must create the **`quad-cse`** Supabase project manually in the Supabase Dashboard using the steps below.

---

## 1. Project Setup (Manual Dashboard Steps)

Create **one** production-oriented Supabase project (do not create duplicate projects):

1. Sign in to the Supabase Dashboard (`https://supabase.com/dashboard`) and select your **Quad AI** organization (or create one if not yet created).
2. Click **New project**.
3. Fill in the project settings:
   - **Name:** `quad-cse`
   - **Database Password:** Generate a strong random password and store it in your team password manager (never in source code or Git).
   - **Region:** Select **South Asia (Mumbai)** (`ap-south-1`) for optimal latency for Bengaluru, Patna, and Mangalore users.
   - **Compute / Plan:** Choose your target tier (Pro recommended for production daily backups, PITR, and higher limits; Free/Starter can be used initially during Bengaluru pilot preparation).
4. Click **Create new project** and wait for provisioning to complete (~1–2 minutes).

---

## 2. Database Configuration

Once the `quad-cse` project is provisioned:

1. **PostgreSQL & Extensions:**
   - Open **Database → Extensions** in the left sidebar.
   - Ensure `pgcrypto` (for UUIDs/hashing) and `uuid-ossp` are enabled (usually enabled by default).
2. **Connection Pooling (Supavisor):**
   - Open **Project Settings → Database** (or **Connect** in the top bar) to verify Transaction / Session pooling is available for serverless Next.js / Vercel functions.
3. **Row-Level Security (RLS):**
   - Every table created in Phase 4 migrations will have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` enabled by default.
4. **Storage Buckets (Private):**
   - Open **Storage** and prepare private buckets (created via migration or dashboard) with **Public bucket** turned **OFF**:
     - `student-documents`
     - `attendance-evidence` (30-day medical evidence deletion lifecycle per Policy Section 21.3–21.4)
     - `governance-evidence`
     - `approved-policy-pdfs`

---

## 3. Authentication Services Configuration

1. Open **Authentication → Providers**:
   - Ensure **Email** provider is **Enabled** (for Email + Password sign-in).
   - Keep **Confirm email** enabled for production security.
2. Open **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (during development; update to `https://quadcse.com` in Phase 16 production cutover).
   - **Redirect URLs:** Add:
     - `http://localhost:3000/**`
     - `https://quadcse.com/**` (for production)
3. **MFA for Privileged Staff (Required by Policy/Security Spec):**
   - Open **Authentication → Multi-Factor** (or **Providers / Security** settings) and ensure **TOTP (App Authenticator)** MFA is enabled so privileged staff roles (`Super Admin`, `Conduct Panel`, `Appeals Committee / Director`, `Head of Partnerships`, `Placement Coordinator`, `Student Success`, `Faculty`) can enforce MFA in Phase 5.

---

## 4. Development vs. Production Environments

Use one of these practical patterns without duplicating unnecessary projects:

- **Recommended Pattern (Single Project + Local Dev / Vercel Environments):**
  - **Local Development:** Run local Next.js against `.env.local` (or local `supabase start` via Docker if you install Supabase CLI later) using non-production test data.
  - **Preview / Staging:** Use Vercel Preview environment variables (or Supabase Database Branching on Pro plan) before merging to `main`.
  - **Production:** Configure Vercel **Production** environment variables pointing to the `quad-cse` Mumbai (`ap-south-1`) project with `NEXT_PUBLIC_SITE_URL=https://quadcse.com`.
- **If Strict Isolation Is Required Later:** Create a separate `quad-cse-dev` project on the Free tier for destructive schema experiments while keeping `quad-cse` clean for pilot and production.

---

## 5. Required Credentials & Where to Find Them

In the Supabase Dashboard, open **Project Settings (gear icon) → API** (or **API Keys**):

| Environment Variable | Where to Find in Supabase Dashboard | Exposure |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → API → Project URL** (`https://<project-ref>.supabase.co`) | Public (safe for browser) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project Settings → API → Project API keys → `anon` / `publishable` key** | Public (safe for browser; protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Project Settings → API → Project API keys → `service_role` / `secret` key** | **Server-only (NEVER expose to client or commit)** |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` (local) / `https://quadcse.com` (production) | Public |

Copy [`.env.example`](../../.env.example) to `.env.local` and paste these values locally. `.env*` is already ignored by `.gitignore`.

---

## 6. Security Recommendations

1. **Never commit credentials:** Keep `.env.local` out of Git; store production keys only in Vercel Environment Variables.
2. **Protect `SUPABASE_SERVICE_ROLE_KEY`:** Never prefix it with `NEXT_PUBLIC_`; use it only in server-only admin/audit/storage helpers because it bypasses RLS.
3. **Enforce RLS Everywhere:** Never leave a table with RLS disabled in `public` schema.
4. **Private Storage Only:** Never enable public bucket access for student documents, medical proofs, or governance evidence; use short-lived expiring signed URLs.
5. **Backups & PITR:** Enable automated daily backups and Point-in-Time Recovery (PITR) before the Bengaluru pilot launch.
6. **Monthly Access Reviews:** Review Supabase Dashboard team members and staff role assignments monthly per Policy Section 21.7.

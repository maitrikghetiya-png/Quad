# QUAD CSE — Phase 4, Step 07: Campus Configuration

**Seed Script:** [`supabase/seed.sql`](../../supabase/seed.sql)  
**Application Config:** [`src/config/campuses.ts`](../../src/config/campuses.ts)  
**Topology:** Single central PostgreSQL database & single Next.js application serving Bengaluru, Patna, and Mangalore.

---

## 1. Seeded Campuses

| Campus | Stable UUID | Unique `code` | `rollout_status` | `is_active` | `timezone` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bengaluru** | `11111111-1111-4111-8111-111111111101` | `bengaluru` | `pilot` | `true` | `Asia/Kolkata` |
| **Patna** | `11111111-1111-4111-8111-111111111102` | `patna` | `planned` | `false` | `Asia/Kolkata` |
| **Mangalore** | `11111111-1111-4111-8111-111111111103` | `mangalore` | `planned` | `false` | `Asia/Kolkata` |

> **Scope Guard:** No campus street addresses, official email domains, staff assignments, or academic schedules are invented or seeded here. Those are configured by authorized administrators once institutionally confirmed.

---

## 2. Multi-Campus & Governance Architecture

- **Unique Constraints & Idempotency:** `public.campuses.code` (`public.campus_code` ENUM) has a `UNIQUE` constraint. [`supabase/seed.sql`](../../supabase/seed.sql) uses `ON CONFLICT (code) DO UPDATE` so re-running the seed script never creates duplicate campus records.
- **Active / Inactive Lifecycle:** `is_active` (`BOOLEAN`) and `rollout_status` (`pilot | planned | active`) allow Bengaluru to operate immediately for the pilot while Patna and Mangalore remain provisioned in the central schema and can be activated later without creating separate databases or deployments.
- **Campus-Specific Calendars & Schedules:** `public.academic_terms` and `public.campus_schedules` (Migration `002`) carry `campus_id NOT NULL REFERENCES public.campuses(id)` so each campus maintains its own terms, deadlines, and schedules.
- **Centrally Governed Policies:** `public.policy_versions` and `public.policy_acknowledgements` (Migration `004`) are global across all campuses, ensuring consistent institutional policy governance.

---

## 3. How to Run the Seed Script

### Local PostgreSQL (`psql`)
```bash
psql -d quad_cse_dev -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

### Remote Supabase Project
- **Supabase CLI (when linked):** `supabase db reset` (locally) or run `supabase/seed.sql` against the target database via `psql` / **Supabase Dashboard → SQL Editor**.
- **Supabase Dashboard SQL Editor:** Paste and execute [`supabase/seed.sql`](../../supabase/seed.sql) after migrations `001`–`008` have been applied.

---

## 4. Development Database Verification

Executed [`supabase/seed.sql`](../../supabase/seed.sql) twice consecutively against `quad_cse_dev` (`ON_ERROR_STOP=1`), followed by:

```sql
SELECT id, code, name, rollout_status, timezone, is_active
FROM public.campuses
ORDER BY id;
```

**Verified Output (3 rows, zero duplicates):**
- `11111111-1111-4111-8111-111111111101` | `bengaluru` | `Bengaluru` | `pilot` | `Asia/Kolkata` | `t`
- `11111111-1111-4111-8111-111111111102` | `patna` | `Patna` | `planned` | `Asia/Kolkata` | `f`
- `11111111-1111-4111-8111-111111111103` | `mangalore` | `Mangalore` | `planned` | `Asia/Kolkata` | `f`

# QUAD CSE — Phase 4, Step 12: Student Registry Backend

**Migration:** [`supabase/migrations/20261226160500_012_student_registry_backend.sql`](../../supabase/migrations/20261226160500_012_student_registry_backend.sql)  
**Validation:** [`src/lib/validations/registry.ts`](../../src/lib/validations/registry.ts)  
**API Endpoints:** [`GET/POST /api/registry`](../../src/app/api/registry/route.ts), [`GET/PATCH /api/registry/[id]`](../../src/app/api/registry/[id]/route.ts)  
**Synthetic Bengaluru Test Seed:** [`supabase/seeds/002_synthetic_bengaluru_registry.sql`](../../supabase/seeds/002_synthetic_bengaluru_registry.sql)

---

## 1. Architecture & Requirements Coverage

1. **Unique Institutional Student IDs & Duplicate Prevention:**
   - `student_registry` enforces `(campus_id, roll_number)`, `(campus_id, official_email)`, and case-insensitive unique indexes `uq_student_registry_campus_roll_lower` and `uq_student_registry_campus_email_lower`.
   - `POST /api/registry` and `PATCH /api/registry/[id]` return `409 Conflict` on duplicate roll numbers or emails.
2. **Campus, Programme & Batch Linking:**
   - Every `student_registry` row requires `campus_id`, `programme_id`, and `batch_id` foreign keys (`ON DELETE RESTRICT`).
3. **Verification States & Audit History:**
   - `verification_status` supports `pending`, `verified`, `rejected`, and `inactive` (with `verified_by` and `verified_at`).
   - `student_registry_verifications` maintains an **append-only** (`trg_srv_immutable`) history of every `created`, `verified`, `rejected`, `deactivated`, `reactivated`, and `corrected` action, recording `previous_status`, `new_status`, `changed_fields`, `notes`, `acted_by`, and `acted_at`.
4. **Separation from Editable Profile Data:**
   - Institutional records remain in `student_registry`; student self-editable personal fields remain isolated in `student_profiles`.
5. **Server-Side Search, Filtering & Student Self-Only Isolation:**
   - **Students:** `GET /api/registry` returns `scope: "self"` with **only** their own registry record (`user_id = auth.uid()`), never exposing the full registry.
   - **Authorized Campus Staff (`students.read`):** `GET /api/registry` supports server-side search (`q` across `roll_number`, `full_name`, `official_email`) and filtering (`campusId`, `programmeId`, `batchId`, `verificationStatus`, `enrollmentStatus`) with pagination (`limit`, `offset`), enforced by both RBAC checks and PostgreSQL RLS.

---

## 2. Synthetic Bengaluru Test Records

[`supabase/seeds/002_synthetic_bengaluru_registry.sql`](../../supabase/seeds/002_synthetic_bengaluru_registry.sql) seeds 4 clearly synthetic Bengaluru records using placeholder names (`Synthetic Student One`–`Four`), synthetic IDs (`SYNTH-BLR-001`–`004`), and RFC 2606 `.example.invalid` emails covering all 4 verification states (`verified`, `pending`, `rejected`, `inactive`).

```bash
psql -d quad_cse_dev -v ON_ERROR_STOP=1 -f supabase/seeds/002_synthetic_bengaluru_registry.sql
```

---

## 3. Verification Results

- **Migration `012` Repeatability (`quad_cse_dev`):** Applied twice consecutively (`ON_ERROR_STOP=1`, exit code `0`); `46` of `46` tables have RLS enabled.
- **Synthetic Bengaluru Seed (`quad_cse_dev`):** Verified 4 synthetic rows (`SYNTH-BLR-001` through `SYNTH-BLR-004`) across `verified`, `pending`, `rejected`, and `inactive`.
- **Tests & Build:** `npm test` (`15` passed, `0` failed), `npm run lint`, `npx tsc --noEmit`, and `npm run build` all passed with exit code `0`.

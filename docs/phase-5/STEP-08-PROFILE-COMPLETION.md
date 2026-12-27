# QUAD CSE — Phase 5, Step 08: Student Profile Completion System

**Shared Completion Engine:** [`src/lib/profile/completion.ts`](../../src/lib/profile/completion.ts)  
**Server Persistence:** [`PATCH /api/profile`](../../src/app/api/profile/route.ts)  
**UI Integration:** [`StudentDashboardView`](../../src/components/student/dashboard-view.tsx), [`StudentProfileView`](../../src/components/student/student-profile-view.tsx)  
**Tests:** [`tests/profile-completion.test.ts`](../../tests/profile-completion.test.ts)

---

## 1. Configurable Field Rules (`DEFAULT_PROFILE_COMPLETION_CONFIG`)

| Field Key | Label | Type | Verification Required | Action Link |
| :--- | :--- | :--- | :---: | :--- |
| `institutionalVerification` | Verified Institutional Record | **Required** | Yes (`verificationStatus === 'verified'`) | `/student/academics` |
| `contactPhone` | Contact Phone | **Required** | No | `/student/profile` |
| `bio` | Career Bio | **Required** | No | `/student/profile` |
| `linkedinUrl` | LinkedIn URL | **Required** | No | `/student/profile` |
| `skillsSummary` | Skills | **Required** | No | `/student/profile` |
| `activeCvStorageKey` | Resume / CV | **Required** | No | `/student/documents` |
| `careerInterests` | Career Interests | Optional | No | `/student/profile` |
| `githubUrl` | GitHub URL | Optional | No | `/student/profile` |
| `portfolioUrl` | Portfolio URL | Optional | No | `/student/profile` |

---

## 2. Consistency & Integrity Guarantees

- **Identical Frontend & Backend Calculation:** Both `PATCH /api/profile`, `getStudentDashboardData()`, and `StudentProfileView` call `calculateStudentProfileCompletion()`.
- **No Unverified Credit:** Unverified institutional records (`pending`, `rejected`, `inactive`) do **not** count toward completion.
- **Required vs. Optional Separation:** Optional fields are surfaced under `missingOptionalFields` for student guidance and never inflate or deflate the required completion percentage.
- **Never Invented:** Percentage is computed deterministically as `Math.round((completedRequiredCount / totalRequiredCount) * 100)`.

---

## 3. Verification Results

- `npm test` — `37` passed, `0` failed (including 3 new `tests/profile-completion.test.ts` tests).
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

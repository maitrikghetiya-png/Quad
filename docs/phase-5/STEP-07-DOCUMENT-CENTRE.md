# QUAD CSE — Phase 5, Step 07: Student Document Centre

**Portal Page:** [`/student/documents`](../../src/app/(student)/student/documents/page.tsx)  
**UI Component:** [`DocumentCentreView`](../../src/components/student/document-centre-view.tsx)  
**Storage Security & APIs:** [`private-storage.ts`](../../src/lib/storage/private-storage.ts), [`POST /api/storage/upload`](../../src/app/api/storage/upload/route.ts), [`POST /api/storage/signed-url`](../../src/app/api/storage/signed-url/route.ts)

---

## 1. Supported Document Categories

| Category Key | Label | Private Bucket | Allowed Formats |
| :--- | :--- | :--- | :--- |
| `student_cv` | Resume / CV | `student-cvs` | `.pdf`, `.docx` |
| `certificate` | Academic Certificate | `student-certificates` | `.pdf`, `.png`, `.jpg`, `.jpeg` |
| `academic_document` | Mark Sheet / Academic Document | `student-academic-docs` | `.pdf`, `.png`, `.jpg`, `.jpeg` |
| `identity_document` | Identity Document (when institutionally required) | `student-academic-docs` | `.pdf`, `.png`, `.jpg`, `.jpeg` |
| `placement_document` | Approved Placement Document | `placement-documents` | `.pdf`, `.docx` (student download-only) |

---

## 2. Implemented Features & Security

- **Upload & Replace:** Supports uploading new documents and replacing existing student-owned documents (`replaceDocumentId`), removing the superseded private object and resetting `verification_status` to `pending`.
- **Preview & Download:** Uses `POST /api/storage/signed-url` with a `60`-second TTL to preview PDFs/images inline and download authorized files.
- **Metadata Display:** Shows category, MIME type, size, upload date (`Asia/Kolkata`), and staff verification status (`pending`, `verified`, `rejected`).
- **Validation & Isolation:** Validates extension, MIME type, `10 MB` max size, and binary magic bytes; stores files under non-guessable UUID keys; enforces self-only RLS (`student_id = public.current_student_id()`); and logs uploads, replacements, and signed-URL issuances to `audit_logs`.

---

## 3. Verification Results

- `npm test` — `34` passed, `0` failed.
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0`.

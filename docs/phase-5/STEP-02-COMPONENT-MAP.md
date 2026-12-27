# QUAD CSE — Phase 5, Step 02: Student Portal Component Map

---

## 1. Reused Existing Components

| Existing Component | Path | Portal Reuse |
| :--- | :--- | :--- |
| `BrandLogo` | `src/components/navigation/brand-logo.tsx` | Portal sidebar & mobile header branding |
| `SignOutButton` | `src/components/auth/sign-out-button.tsx` | Portal top bar & Account Settings sign-out |
| `Card`, `Button`, `Badge`, `Table`, `Tabs`, `Dialog`, `Sheet`, `Select`, `Input`, `Textarea`, `Checkbox`, `Skeleton`, `Sonner`, `Tooltip`, `Avatar`, `DropdownMenu` | `src/components/ui/*` | All module cards, tables, forms, modals, mobile drawer, and loading states |

---

## 2. New Portal Shell & Shared State Components (`src/components/student/`)

| Component | Purpose |
| :--- | :--- |
| `StudentPortalShell` | Responsive layout: persistent desktop sidebar, mobile `Sheet` drawer, campus badge, unread notification indicator, and `SignOutButton` |
| `StudentSidebarNav` | Data-driven navigation for all 15 modules (`STUDENT_PORTAL_NAV_ITEMS` in `src/config/navigation.ts`) with active route highlighting |
| `PortalPageHeader` | Consistent page title, subtitle, campus context badge, and primary action slot |
| `PortalEmptyState` | Reusable empty state card with icon, explanation, and optional CTA link/button |
| `PortalErrorState` | Safe error boundary card with retry action (never exposes internal errors) |
| `PortalAccessDenied` | Explicit `403` / unverified registry state explaining next steps |
| `PortalTableSkeleton` / `PortalCardSkeleton` | Reusable loading skeletons for `loading.tsx` files |
| `IstTimestamp` | Formats UTC `TIMESTAMPTZ` values into `Asia/Kolkata` (`IST`) consistently |

---

## 3. Feature Modules (`src/features/student-portal/` & `src/components/student/`)

| Module | Feature Components |
| :--- | :--- |
| **Dashboard** | `DashboardSummaryGrid`, `UpcomingScheduleList`, `RecentNotificationsCard`, `ProfileCompletionCard` |
| **My Profile & Academics** | `PersonalProfileForm`, `InstitutionalChangeRequestDialog`, `AcademicRecordCard`, `VerificationStatusBadge` |
| **Documents & Achievements** | `PrivateDocumentUploadDialog`, `StudentDocumentsTable`, `SignedDownloadButton`, `ShowcaseConsentCard` |
| **Trust Score** | `TrustStandingCard`, `TrustLedgerTable`, `TrustStatementsList`, `RecoveryPlanCard` |
| **Opportunities, Applications & Offers** | `CampusDrivesExplorer`, `DriveApplyDialog`, `ApplicationsTable`, `InterviewsScheduleList`, `OffersList`, `OfferDecisionDialog` |
| **Events, Attendance & Disputes** | `CampusEventsList`, `AttendanceRecordsTable`, `AttendanceDisputeDialog` |
| **Concerns, Appeals & Policy** | `WelfareConcernForm`, `ConductNoticesList`, `AppealSubmissionDialog`, `PolicyVersionsList`, `PolicyAcknowledgeButton` |
| **Notifications & Settings** | `NotificationsInbox`, `AccountSecurityCard` |

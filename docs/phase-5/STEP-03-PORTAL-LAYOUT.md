# QUAD CSE — Phase 5, Step 03: Student Portal Application Shell

**Layout & Shell:** [`src/app/(student)/layout.tsx`](../../src/app/(student)/layout.tsx), [`StudentPortalShell`](../../src/components/student/student-portal-shell.tsx)  
**Navigation Config:** [`STUDENT_NAV_ITEMS`](../../src/config/navigation.ts)  
**Status:** Built, typechecked, and verified across desktop (`lg+`), tablet (`md`), and mobile (`<md`) responsive breakpoints.

---

## 1. Implemented Shell Components

| Component | Path | Purpose |
| :--- | :--- | :--- |
| **Sidebar Navigation** | [`student-portal-nav.tsx`](../../src/components/student/student-portal-nav.tsx) | Renders all 12 accessible navigation links (`Overview`, `My Profile`, `Documents`, `Trust Score`, `Opportunities`, `Applications`, `Events & Attendance`, `Achievements`, `Offers & Placements`, `Concerns & Disputes`, `Policy Centre`, `Settings`) with `aria-current="page"` highlighting. |
| **Top Header & Mobile Drawer** | [`student-portal-header.tsx`](../../src/components/student/student-portal-header.tsx) | Sticky top bar with mobile `Sheet` drawer (`lg:hidden`), campus indicator `Badge`, notification bell indicator, and `DropdownMenu` profile menu (`Avatar` + `My Profile` + `Settings` + `Sign out`). |
| **Breadcrumbs** | [`student-breadcrumbs.tsx`](../../src/components/student/student-breadcrumbs.tsx) | Accessible `<nav aria-label="Breadcrumb">` shown in the top bar on `sm+` viewports and above main content on mobile. |
| **Application Shell** | [`student-portal-shell.tsx`](../../src/components/student/student-portal-shell.tsx) | Persistent `w-64` desktop sidebar (`hidden lg:flex`), sticky header, and `max-w-6xl` main content container. |
| **Loading, Empty, Error & Access States** | [`student-portal-states.tsx`](../../src/components/student/student-portal-states.tsx), [`loading.tsx`](../../src/app/(student)/loading.tsx), [`error.tsx`](../../src/app/(student)/error.tsx) | Reusable `PortalLoadingSkeleton`, `PortalEmptyState`, `PortalErrorState`, and `PortalAccessDenied` using existing `Skeleton`, `Card`, and `Button` primitives. |

---

## 2. Security & Privacy Verification

- **Route Protection:** `src/proxy.ts` and `src/app/(student)/layout.tsx` enforce authenticated + email-verified sessions before rendering the shell.
- **No Private Data in Navigation:** Navigation config and shell props contain zero roll numbers, CGPA, Trust Score, or conduct case data.

---

## 3. Desktop & Mobile Layout Verification

- `npm test` — `28` passed, `0` failed.
- `npm run lint && npx tsc --noEmit && npm run build` — passed with exit code `0` (verified `/dashboard` and `/student` compiled cleanly).
- Responsive layout classes verified:
  - **Desktop (`lg+`):** Persistent `w-64` sidebar (`hidden lg:flex`), top bar breadcrumbs (`hidden sm:block`), and `max-w-6xl` main area.
  - **Tablet / Mobile (`<lg`):** Sidebar collapses into `Sheet` drawer (`lg:hidden`), mobile breadcrumbs render inside `<main>` (`sm:hidden`), and profile name hides cleanly on narrow screens (`hidden md:inline`).

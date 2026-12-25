# QUAD CSE — Branding & Visual Design Guidelines

> **Placeholder Notice:** Official Quad AI brand assets (logos, exact hex colour values, and licensed/official typefaces) have not yet been supplied. All brand tokens, logo slots, and font definitions below are structured placeholders. **Do not invent or finalize official brand colours, logos, or fonts until official Quad AI assets are provided.**

---

## 1. Brand Identity

- **Product Name:** QUAD CSE
- **Domain:** `quadcse.com`
- **Institutional Identity:** Quad AI (*Quad AI School of Technology & Business*)
- **Tagline:** **One platform. Three campuses.** *(Extended: "One platform. Three campuses. Every student. Every opportunity.")*
- **Campuses:** Bengaluru, Patna, Mangalore

---

## 2. Visual Direction

- **Tone:** Professional, modern, trustworthy, and clear — suitable for university/higher-education placement operations, corporate recruiters, and student workflows.
- **Clarity Over Decoration:** High-density operational dashboards (ATS, Trust Score, Governance, Administration) must prioritize legibility, clear hierarchy, and low visual noise.
- **Consistent Multi-Campus Experience:** All three campuses share one cohesive design system, with clear campus context indicators (badges/selectors) where staff operate across campuses.

---

## 3. Logo Usage (Placeholder)

Official logo files are pending upload to `/public/brand/` or `/design/assets/`.

- **Required Asset Variants (`BRAND ASSET REQUIRED`):**
  - Primary horizontal lockup (QUAD CSE + Quad AI institutional mark) — light & dark backgrounds.
  - Compact icon / monogram mark (for collapsed sidebars, favicons, and mobile headers).
  - Monochrome / single-colour mark (for formal PDF exports, notices, and offer/placement reports).
- **Usage Rules (Once Supplied):**
  - Maintain minimum clear space around the logo equal to the height of the mark's primary icon.
  - Never stretch, skew, recolour outside approved tokens, or place on low-contrast backgrounds.

---

## 4. Colour Token Requirements (Placeholder)

All UI components must reference **semantic CSS/Tailwind tokens** rather than hardcoded hex values so the official Quad AI palette can be swapped in cleanly once confirmed.

| Token Name | Semantic Purpose | Status |
| :--- | :--- | :--- |
| `--brand-primary` | Primary brand actions, active navigation, key highlights | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--brand-secondary` | Secondary institutional accents | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--surface-bg` / `--surface-card` | Page background and elevated card surfaces | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--text-primary` / `--text-muted` | Primary body copy and secondary labels | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--status-trusted` | `Quad Trusted` standing / positive indicators | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--status-good` | `Good standing` / neutral-positive indicators | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--status-caution` | `Caution` standing / warning notices | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--status-restricted` | `Restricted` standing / pause alerts | `BRAND ASSET REQUIRED` *(Placeholder)* |
| `--status-suspended` | `Suspended` / critical governance alerts | `BRAND ASSET REQUIRED` *(Placeholder)* |

*Note: Status indicators must never rely on colour alone; always pair with text labels or icons.*

---

## 5. Typography Requirements (Placeholder)

- **Primary Sans-Serif (`--font-sans`):** `BRAND ASSET REQUIRED` — Use system UI / neutral sans-serif fallback stack until the official Quad AI display and body fonts are supplied.
- **Monospace (`--font-mono`):** Used for Trust Score figures, policy version numbers, timestamps, student/drive IDs, and audit log entries.
- **Type Scale & Hierarchy:**
  - Clear distinction between page titles, section headers, table headers, body text (minimum 14px–16px readable base), and metadata captions.
  - Tabular numerals (`tabular-nums`) required for Trust Scores, CTC figures, percentages, and countdowns.

---

## 6. Responsive Design

- **Mobile-First Student Portal:** Students frequently check announcements, attendance codes, interview slots, and notifications on mobile devices. All Student Portal views must work cleanly from `320px`–`375px` mobile viewports upward.
- **Desktop-Optimized Staff & Admin Views:** Data-heavy modules (ATS boards, Company CRM, Governance case files, Audit Logs, Imports) must support responsive tables, horizontal scroll containers, or adaptive card layouts on smaller screens without clipping actions.
- **Breakpoints:** Follow standard Tailwind CSS responsive breakpoints (`sm`, `md`, `lg`, `xl`, `2xl`).

---

## 7. Accessibility

QUAD CSE must target **WCAG 2.1 Level AA** compliance across both the Public Website and Authenticated Modules:

- **Colour Contrast:** Minimum `4.5:1` contrast ratio for normal text and `3:1` for large text and UI components.
- **Keyboard Navigation:** Full keyboard operability for all forms, modals, tables, dropdowns, and navigation menus with visible focus indicators.
- **Screen Reader Support:** Semantic HTML landmarks, descriptive `aria-label` attributes, accessible form error messages, and `aria-live` announcements for dynamic status updates (e.g., attendance check-in, offer responses).
- **Non-Colour Signalling:** Standing categories, attendance states, and form validations must use explicit text labels and icons alongside colour.
- **Reduced Motion:** Respect `prefers-reduced-motion` for transitions and animations.

# QUAD CSE — Design System

**Source Implementation:** [src/app/globals.css](../src/app/globals.css)  
**Brand Reference:** [design/BRANDING.md](./BRANDING.md)  
**Official Brand Asset Status:** Inspected `design/` and `public/` — no official Quad AI logo files, brand hex colours, or custom typefaces have been supplied yet. All brand tokens use neutral semantic placeholders (`--brand-primary`, `--brand-secondary`) until official assets are provided.

---

## 1. Colour Variables

Defined as CSS custom properties in `:root` (light) and `.dark` (dark) and mapped into Tailwind v4 via `@theme inline`:

### Surface & Ink Tokens
- `--background` / `--foreground`
- `--card` / `--card-foreground`
- `--popover` / `--popover-foreground`
- `--primary` / `--primary-foreground`
- `--secondary` / `--secondary-foreground`
- `--muted` / `--muted-foreground`
- `--accent` / `--accent-foreground`
- `--destructive`, `--border`, `--input`, `--ring`
- `--sidebar*` (navigation sidebar surface, border, and active item tokens)

### Brand Placeholder Tokens
- `--brand-primary` / `--brand-primary-foreground` (mapped to `--primary` until official Quad AI colours are supplied)
- `--brand-secondary` / `--brand-secondary-foreground` (mapped to `--secondary` until official Quad AI colours are supplied)

### Trust Standing Semantic Status Tokens
- `--status-trusted` / `--status-trusted-foreground` (`Quad Trusted`: 110–120)
- `--status-good` / `--status-good-foreground` (`Good standing`: 85–109)
- `--status-caution` / `--status-caution-foreground` (`Caution`: 65–84)
- `--status-restricted` / `--status-restricted-foreground` (`Restricted`: 45–64)
- `--status-suspended` / `--status-suspended-foreground` (`Suspended`: 0–44)

*(Status indicators must always pair colour with a text label or icon.)*

---

## 2. Typography Scale, Headings & Body Text

### Font Families
- `--font-sans`: `var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif`
- `--font-heading`: `var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif`
- `--font-mono`: `var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace` (used for Trust Scores, IDs, timestamps, policy versions; pair with `tabular-nums`)

### Heading Styles (Base Layer)
- `h1`: `text-3xl sm:text-4xl font-semibold leading-tight tracking-tight`
- `h2`: `text-2xl sm:text-3xl font-semibold leading-snug tracking-tight`
- `h3`: `text-xl font-semibold leading-snug tracking-tight`
- `h4`: `text-base font-semibold leading-snug tracking-tight`

### Body Text Styles
- **Default body:** `text-sm leading-relaxed antialiased` (`14px` base)
- **Muted/helper text:** `text-sm text-muted-foreground`
- **Dense table/metadata:** `text-xs text-muted-foreground`

---

## 3. Spacing, Border Radius & Shadows

### Spacing System
Uses Tailwind v4's `0.25rem` (`4px`) base unit (`--spacing(n)`):
- Component internal padding: `2.5`–`4` (`10px`–`16px`)
- Card spacing (`--card-spacing`): `--spacing(4)` (`16px`) default, `--spacing(3)` (`12px`) for `size="sm"`
- Section rhythm: `6`–`12` (`24px`–`48px`)

### Border Radius System (`--radius: 0.625rem` / `10px`)
- `--radius-sm`: `calc(var(--radius) * 0.6)` (`6px`)
- `--radius-md`: `calc(var(--radius) * 0.8)` (`8px`)
- `--radius-lg`: `var(--radius)` (`10px`)
- `--radius-xl`: `calc(var(--radius) * 1.4)` (`14px`)
- `--radius-2xl` to `--radius-4xl`: `1.8×` to `2.6×`

### Shadows (`--elevation-*`)
- `--shadow-xs` (`--elevation-xs`): Subtle surface separation
- `--shadow-sm` (`--elevation-sm`): Elevated cards and dropdowns
- `--shadow-md` (`--elevation-md`): Popovers and floating menus
- `--shadow-lg` (`--elevation-lg`): Modals, dialogs, and drawers

---

## 4. Component Variants (Token-Driven)

### Button ([src/components/ui/button.tsx](../src/components/ui/button.tsx))
- **Variants:** `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`
- **Sizes:** `default` (`h-8`), `xs` (`h-6`), `sm` (`h-7`), `lg` (`h-9`), `icon`, `icon-xs`, `icon-sm`, `icon-lg`

### Input ([src/components/ui/input.tsx](../src/components/ui/input.tsx))
- **Variants:** `default` (bordered transparent), `filled` (`bg-muted` transitioning to `bg-background` on focus)
- **Sizes (`inputSize`):** `default` (`h-8`), `sm` (`h-7`), `lg` (`h-9`)

### Card ([src/components/ui/card.tsx](../src/components/ui/card.tsx))
- **Variants:** `default` (`bg-card` + subtle ring), `elevated` (`bg-card` + `shadow-sm`), `outline` (transparent + `border-border`), `muted` (`bg-muted/50`)
- **Sizes:** `default`, `sm`

---

## 5. Responsive Breakpoints & Accessibility

### Breakpoints (Tailwind v4 Standard)
- `sm`: `640px` (mobile landscape / compact tablets)
- `md`: `768px` (tablets)
- `lg`: `1024px` (desktops / staff sidebars)
- `xl`: `1280px` (wide data tables / ATS boards)
- `2xl`: `1536px` (large displays)

### Focus & Accessibility States
- **Keyboard Focus:** Global `:focus-visible` rule applies `outline-2 outline-offset-2 outline-ring`, plus `ring-3 ring-ring/50` on interactive form/button controls.
- **Validation States:** `aria-invalid` automatically styles borders and focus rings with `--destructive`.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables non-essential animations, transitions, and smooth scrolling.
- **Contrast Target:** WCAG 2.1 Level AA (`4.5:1` normal text, `3:1` large text and UI components).

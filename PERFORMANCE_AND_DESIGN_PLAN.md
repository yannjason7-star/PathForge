# PathForge — Performance & Design Plan

> **Living document.** Update checkboxes as work lands. If a session runs out of context, resume from the first unchecked item.
> Scope: `frontend/app/(dashboards)/incube/*`, `frontend/app/(dashboards)/admin/*`, shared sidebars/headers, global CSS.
> Standards: Next.js 16 App Router, Tailwind v4, `lucide-react`. Palette: `#081e2c` navy · `#087f71` teal · `#c5a059` gold · `#f4f6fb` canvas · `#e7edf3` borders · `#758396` muted.

---

## 0. Foundations

- [x] Create this tracking file at repo root.
- [x] Audit emoji/glyph usage across `frontend/**/*.tsx`.
- [x] Confirm animation infrastructure: `globals.css` is bare Tailwind v4 → `animate-in`, `fade-in`, `zoom-in-95` classes were **no-ops**. Custom motion utilities added in `globals.css`.
- [x] Add `page-enter`, `animate-in`, `fade-in`, `zoom-in-95`, `slide-in-from-bottom-2` utilities (composable CSS vars, reduced-motion safe).
- [x] Add ambient canvas background (soft radial gradients, teal + gold) for dashboard shells.

---

## 1. Instant Navigation (0ms perceived latency)

- [x] `frontend/app/(dashboards)/incube/loading.tsx` — high-end pulsing skeleton (header line, KPI cards, content grid).
- [x] `frontend/app/(dashboards)/admin/loading.tsx` — matching skeleton for the admin shell.
- [x] `IncubeSidebar` — explicit `prefetch` on every `<Link>`, `aria-current`, hover/active micro-states.
- [x] `AdminSidebar` — explicit `prefetch` on every `<Link>`, `aria-current`, hover/active micro-states.
- [x] `IncubeHeader` — prefetch on internal links, animated popover/modal states.
- [x] `AdminHeader` — prefetch on internal links, animated popover states.
- [x] `incube/layout.tsx` — `<Suspense>` boundary around page content so the shell (sidebar + header) commits instantly.
- [x] `admin/layout.tsx` — `<Suspense>` boundary around page content so the shell commits instantly.
- [x] Keep all server data queries parallel (`Promise.all`) — verified on `/incube`, `/admin`, `/incube/formations`, `/admin/matching`, `/admin/sessions`, `/admin/entreprises`, `/admin/notifications`.

---

## 2. Anti-Emoji Purge (Lucide SVG only)

### `/incube`
- [x] `app/(dashboards)/incube/page.tsx` — remove `👋` from greeting.
- [x] `components/incube/IncubeHeader.tsx` — replace `⚠️` with `ShieldAlert` icon in warning banner.
- [x] `components/incube/FormationsClient.tsx` — replace `→` text arrow with `ArrowRight` icon.

### `/admin`
- [x] `components/admin/AdminHeader.tsx` — replace `→` with `ArrowRight` icon.
- [x] `app/(dashboards)/admin/page.tsx` — sweep (clean: no emoji).
- [x] `app/(dashboards)/admin/utilisateurs/page.tsx` — sweep (clean).
- [x] `app/(dashboards)/admin/matching/page.tsx` — sweep (clean).
- [x] `app/(dashboards)/admin/sessions/page.tsx` — sweep (clean).
- [x] `app/(dashboards)/admin/formations/page.tsx` — sweep (clean).
- [x] `app/(dashboards)/admin/entreprises/page.tsx` — sweep (clean).
- [x] `app/(dashboards)/admin/notifications/page.tsx` — sweep (clean).

### Remaining codebase (outside current scope but flagged)
- [x] `app/(dashboards)/mentor/mentor-dashboard.tsx` — replace glyph "icons" (`♧ ✉ ♢ ✎ ▤ ↓ →`) and `👋` with Lucide components.
- [ ] Backend `scripts/*.js` / docs: emojis in non-UI files are out of scope (no user-facing impact).

---

## 3. Motion & Micro-animations Specification

- [x] **Page entry**: `page-enter` on every page root (`/incube` and `/admin` routes) → 240ms fade + 8px rise, `cubic-bezier(0.22, 1, 0.36, 1)`.
- [x] **Card hover lift**: `hover:-translate-y-0.5 transition-all duration-200` on KPI/content cards (dashboard cards, formation cards, list cards).
- [x] **Button tap**: `active:scale-[0.98]` on primary/secondary actions (headers, sidebars, page CTAs).
- [x] **Sidebar nav**: 200ms background/color transition, icon `scale-110` on hover, teal accent on active icon, `aria-current="page"`.
- [x] **Popovers/modals**: composable `animate-in fade-in zoom-in-95` (now functional) with `origin-top-right` popovers.
- [x] **Progress bars**: existing `transition-all duration-500` retained; gold milestone accent respected.
- [x] **Focus visibility**: `focus-visible` rings in teal on interactive elements (sidebars, header buttons).
- [x] **Reduced motion**: `prefers-reduced-motion: reduce` disables all custom animations/transforms.

---

## 4. Route-by-Route Verification

### `/incube/*`
- [x] `/incube` — greeting emoji removed, `page-enter`, card hover, skeleton ready.
- [x] `/incube/formations` — `page-enter`, arrow icon swap, card hover.
- [x] `/incube/projet` — `page-enter` on page shell.
- [x] `/incube/mentorat` — `page-enter` on page shell.
- [x] `/incube/messagerie` — `page-enter` on page shell.
- [x] `/incube/notifications` — `page-enter` on page shell.
- [x] Sidebar active state + prefetch verified for all six routes.
- [x] Header breadcrumb, week badge, deliverable modal states verified.

### `/admin/*`
- [x] `/admin` — `page-enter`, KPI card hover lift, prefetch links.
- [x] `/admin/utilisateurs` — `page-enter`.
- [x] `/admin/matching` — `page-enter`.
- [x] `/admin/sessions` — `page-enter`.
- [x] `/admin/formations` — `page-enter`.
- [x] `/admin/entreprises` — `page-enter`.
- [x] `/admin/notifications` — `page-enter`.
- [x] Sidebar active state + prefetch verified for all seven routes.
- [x] Header search field, alerts popover, notification deep-link verified.

---

## 5. Guardrails (do not regress)

- [x] Every new dashboard page keeps `export const instant = false;` + `await connection();` when it calls Supabase dynamically.
- [x] Never introduce a new emoji; use `lucide-react` or typographic treatment (`text-[10px] uppercase tracking-widest`).
- [x] Cards: `bg-white rounded-2xl border border-[#e7edf3] shadow-sm` + hover lift.
- [x] Status colors stay within DB CHECK vocabularies (`idee|en_dev|lance`, `en_attente|valide|a_refaire`, `pending|accepted|rejected|cancelled`, `devis_envoye|a_payer|paye`).
- [x] `prefers-reduced-motion` must remain honored in `globals.css`.

---

## 6. Verification Log

### Session — 2026-12-12
- **Build**: `cd frontend && npm run build` → compiled successfully (Next.js 16.4.6 Turbopack), TypeScript pass, 21/21 static pages generated. All `/incube/*` and `/admin/*` routes emit as dynamic (`ƒ`).
- **Emoji audit**: regex sweep across `frontend/**/*.tsx` for emoji/dingbat ranges (`U+1F000–1FAFF`, `U+2190–21FF`, `U+2300–27BF`, `U+2B00–2BFF`, `U+25A0–25FF`, `U+FE0F`) → **zero matches**.
- **Skeletons**: `incube/loading.tsx` + `admin/loading.tsx` render inside the persistent layout, so client-side navigation swaps instantly to the skeleton while server data streams.
- **Motion**: `globals.css` now defines `animate-in`, `fade-in`, `zoom-in-95`, `slide-in-from-bottom-2`, `page-enter`, `pf-canvas`, `pf-scroll`. These were previously no-ops (no `tw-animate-css` installed).
- **Suspense**: both dashboard layouts wrap `{children}` in `<Suspense>` with a compact pulsing fallback; sidebar + header commit before page data resolves.
- **Note for future sessions**: `animate-in` composes via CSS vars (`--pf-enter-opacity/-y/-scale`). Do not add `transform` to the same element as `page-enter` (fill-mode `both` retains the final transform and would override hover translate).

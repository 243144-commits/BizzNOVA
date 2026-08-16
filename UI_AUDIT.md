# BizzNova — UI Audit

> Snapshot of the existing visual & UX state before the premium redesign.
> Scope: `frontend/src/**` (React/Vite/TS/Tailwind/shadcn-style).

## Project shape
- **Stack in use**: React 18, Vite 6, TypeScript 5.7, Tailwind 3.4, custom shadcn-style primitives in `src/components/ui`, Framer Motion 11, lucide-react, recharts, react-router-dom 6, @tanstack/react-query, zustand (auth + active startup).
- **Routing**: All routes are gated behind `ProtectedLayout` (`/login`, `/register` are public). The dashboard (`/`) is the post-login entry; **there is no public marketing landing page yet**.
- **Theme tokens**: CSS variables (`--bg`, `--fg`, `--border`, `--brand-*`, `--success/--warning/--danger`) defined in `src/index.css`. Dark mode is `class`-based with a manual toggle in the topbar. The indigo brand palette (`99 102 241`) is the only accent and is used consistently.
- **Components available**: `Button`, `Card`, `Badge`, `Input/Textarea/Select/Field/Label`, `KPI`. `cn()` helper exists in `src/lib/utils.ts`. `lucide-react` is the icon source. `framer-motion` is imported in `kpi.tsx`, `idea.tsx`, `funding.tsx`, `market.tsx` etc.

## Page-by-page audit

### `/login` — `pages/login.tsx`
- **Visual problem**: Single centered card on a flat background. Hard-coded demo credentials prefill the inputs. No branding surface, no gradient, no glow, no 3D element.
- **UX problem**: No password visibility toggle, no “forgot password” affordance, no social providers shown — fine, but the surface doesn’t invite interaction.
- **Interaction problem**: Only `loading` state changes; no focus glow, no icon movement, no success animation.
- **Animation opportunity**: Reveal the card, slide inputs, animate success checkmark, micro-tilt on focus.
- **Responsive problem**: Card stays centered at all sizes; mobile is acceptable but lacks premium feel.
- **Reuse**: `Card`, `Button`, `Input` already in design system — extend them.
- **Enhancement**: Add left-side brand panel with AIOrb + product visual on desktop; collapse to stacked on mobile.

### `/register` — `pages/register.tsx`
- **Visual problem**: Identical to login; no role-selection styling — it’s a plain `<select>`.
- **UX problem**: No password rules feedback, no role discovery.
- **Interaction problem**: Static; nothing differentiates Founder vs Mentor vs Investor.
- **Enhancement**: Animated role cards with selection state. Multi-step “onboarding” feel without changing backend fields.

### `/` Dashboard — `pages/dashboard.tsx`
- **Visual problem**: Header is text-only. KPI cards animate via `KPI` but lack depth; AI insight is a small box.
- **UX problem**: AI next actions render as a numbered list — fine, but no visual prominence. No “primary AI action” CTA above the fold.
- **Animation opportunity**: Number counter for `health.overall` (0 → score), bar fill for dimensions with stagger, AI insight card should feel like the focal point.
- **Reuse**: Wrap with new `PremiumPageShell` and use `AnimatedNumber`/`ScrollReveal`.
- **Enhancement**: Top hero strip “What needs your attention”, large AI primary card, dim empty states.

### `/idea` — `pages/idea.tsx`
- **Visual problem**: Functional but text-heavy. Score display is plain digits.
- **UX problem**: Score explanation cards are equal weight — they should be bento-styled with stronger hierarchy.
- **Enhancement**: Animated counters, gradient ring around overall score, staged reveal of recommendations.

### `/market` — `pages/market.tsx`
- **Visual problem**: Header icon block + heading. Empty states are good but understated.
- **Enhancement**: Animated counter for opportunity score, persona cards get hover lift, better empty states.

### `/funding` — `pages/funding.tsx`
- **Visual problem**: Hand-rolled SVG gauge; allocation bars are flat; investor summary section is one Card.
- **UX problem**: Many numeric inputs without unit hints; loading states use a spinner only.
- **Enhancement**: Replace gauge with animated radial; use `InteractiveHoverButton` for “Generate Summary”; bento the readiness/profile/AI sections.

### `/competitors`, `/business-model`, `/roadmap`, `/tasks`, `/growth`, `/failure`, `/radar`, `/legal`, `/team`, `/competitions`, `/network`, `/notifications`, `/admin`, `/startups`, `/startups/new`
- All use the same primitives; they should be visually upgraded by wrapping them in a consistent `PremiumPageShell` (page heading, optional breadcrumbs, animated container, empty-state polish) **without** touching their business logic.

### Sidebar — `components/layout/sidebar.tsx`
- **Visual problem**: Flat list; no section grouping; the active state is just a background change.
- **UX problem**: No section labels (the prompt asks for OVERVIEW / BUILD / GROW / CAPITAL / NETWORK / OPPORTUNITIES / SYSTEM groups).
- **Enhancement**: Group items by section, animated active indicator that slides between items, hover tooltips when collapsed.

### Topbar — `components/layout/topbar.tsx`
- **Visual problem**: Plain. Has greeting + StartupSwitcher + bell + theme + logout. No command palette, no global search affordance.
- **Enhancement**: Add Cmd+K command palette trigger, profile menu, polished notification bell.

### Landing page
- **Currently does not exist.** The prompt asks for a cinematic landing page. We add `/` as a public landing when no token, otherwise redirect to `/login`. Public route at `/` should not collide with the authenticated dashboard — so we will keep the authenticated dashboard at `/` and add a brand new public route `/welcome` that is shown when logged out (and a top-nav link to it from `/login`/`/register`). The login page itself will host the “hero” feel.

## Reusable components to keep / add
- Keep: `Button`, `Card`, `Badge`, `Input`, `Textarea`, `Select`, `Field`, `Label`, `KPI`.
- Add (in `src/components/ui/`):
  - `interactive-hover-button.tsx` (provided by prompt)
  - `ai-orb.tsx` (CSS-3D glowing orb, no Three.js)
  - `scroll-reveal.tsx`
  - `fade-in.tsx`, `slide-up.tsx`, `scale-in.tsx`
  - `stagger-container.tsx`
  - `animated-number.tsx`
  - `tilt-card.tsx`
  - `page-transition.tsx`
  - `section-heading.tsx`
  - `video-section.tsx` (with graceful fallback)
  - `command-palette.tsx`
  - `notification-drawer.tsx`
  - `premium-page-shell.tsx` (wraps existing pages)
  - `gradient-text.tsx`, `aurora-background.tsx`, `grid-background.tsx`
  - `empty-state.tsx`, `loading-state.tsx`, `error-state.tsx`, `success-state.tsx`

## Motion budget
- Micro 150–220ms (hover, focus, button).
- Normal 250–400ms (page transitions, card reveals).
- Complex 400–700ms (scroll-driven, hero).
- AI processing 700–2000ms (orb stages).
- Respect `prefers-reduced-motion`.

## Performance plan
- No Three.js bundle. CSS 3D transforms + `framer-motion` only.
- Lazy load heavy sections (AIOrb, video section, command palette).
- Video element uses `preload="metadata"`, `playsInline`, `muted`. If `/videos/bizznova-background.mp4` is missing, render an animated gradient poster fallback.
- All animations use `transform` / `opacity` only.

## Accessibility plan
- ARIA labels on icon-only buttons, focus rings preserved.
- Keyboard reachable sidebar nav, command palette, dialogs.
- Reduced motion fallback: disable orbital animations, parallax, video autoplay.

## Conclusion
Existing functionality is solid; the gap is visual presentation. We **wrap, not rewrite**, every page.

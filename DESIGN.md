# CNPassengers Design System

One visual language across the public discovery website, guest currency exchange flow, authentication and onboarding, customer and traveler workspaces, and the private admin coordinator panel.

Informed by **Wise** (currency exchange clarity, surface elevation contrast, generous touch targets), **Airbnb** (simple 3-service navigation, clear route selection, breathing public rhythm), and **Stripe** (tabular financial numerals, crisp operational density, fine hairline borders before shadows) — expressed strictly through CNPassengers' own palette, typography, and copy.

---

## 1. Semantic Tokens

Defined in [`app/globals.css`](app/globals.css) as `--cnp-*` custom properties and mapped into Tailwind v4 via `@theme inline`.

| Role | CSS Variable | Tailwind Token | Hex | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Public canvas | `--cnp-canvas` | `bg-canvas` | `#F8F6F1` | Public editorial background & account canvas |
| Soft editorial band | `--cnp-canvas-soft` | `bg-canvas-soft` | `#F4F0E7` | Homepage exchange band background |
| Operational canvas | `--cnp-canvas-ops` | `bg-canvas-ops` | `#F4F3EF` | Admin workspace background behind white panels |
| Primary work surface | `--cnp-surface` | `bg-surface` | `#FFFFFF` | Forms, inputs, tables, operational cards |
| Subtle surface | `--cnp-surface-subtle` | `bg-surface-subtle` | `#FAF8F4` | Table headers, read-only summaries, hover rows |
| Paper quote slip | `--cnp-paper` / `--cnp-paper-edge` | `bg-paper` / `bg-paper-edge` | `#FDFBF6` / `#ECE5D7` | **Reserved exclusively** for the homepage exchange quote slip |
| Primary text & nav | `--cnp-text` | `text-ink` | `#142D3B` | Headings, body, primary navigation |
| Muted text | `--cnp-text-muted` | `text-ink-muted` | `#4B616E` | Supporting copy, table labels, secondary metadata |
| Subtle text | `--cnp-text-subtle` | `text-ink-subtle` | `#546A76` | Helper captions, disabled field text (WCAG AA on ivory & white) |
| Hairline border | `--cnp-border` | `border-border` | `#E2DDD2` | Card frames, section dividers, table row hairlines |
| Control border | `--cnp-border-strong` | `border-border-strong` | `#D4CEC2` | Inputs, selects, secondary buttons |
| Primary CTA accent | `--cnp-accent` / `--cnp-accent-hover` | `bg-accent` / `bg-accent-hover` | `#AC402A` / `#933522` | One burnt-orange primary action per decision area |
| Accent tint | `--cnp-accent-tint` | `bg-accent-tint` | `#FDF2EF` | Active nav rail highlight, selected option fill |
| Focus ring | `--cnp-focus` | `outline-focus` | `#142D3B` | `2px solid` keyboard focus outline with `2px` offset |
| Success status | `--cnp-success-*` | `bg-success-bg` / `text-success-text` | `#ECFDF5` / `#065F46` | Ended, Delivered, Completed, Compatible, Enabled |
| Warning status | `--cnp-warning-*` | `bg-warning-bg` / `text-warning-text` | `#FEF3C7` / `#78350F` | In Process, Picked Up, New exchange, paused/route notices |
| Danger status | `--cnp-danger-*` | `bg-danger-bg` / `text-danger-text` | `#FEF2F2` / `#991B1B` | Failed, validation errors, destructive confirmations |
| Info status | `--cnp-info-*` | `bg-info-bg` / `text-info-text` | `#EDF2F6` / `#142D3B` | Submitted, Assigned, Contacted |

### Visual Boundaries
- **Soft green chat bubbles (`#D8EED1` / `#C3DFBA`)** appear **only** inside [`components/HeroConversation.tsx`](components/HeroConversation.tsx).
- **Cream paper slip (`#FDFBF6`) + offset edge (`#ECE5D7`) + terracotta guilloché strip** appear **only** inside [`components/HomepageExchangeSlip.tsx`](components/HomepageExchangeSlip.tsx). Never reuse them in forms, dashboards, or tables.
- **No external brand chrome:** zero neon accents, multi-stop gradients, decorative marketing badges, or booking-card replicas.

---

## 2. Typography & Tabular Numerals

Configured in [`app/layout.tsx`](app/layout.tsx) and [`app/globals.css`](app/globals.css):
- **Primary UI & editorial sans-serif:** Geist (`--font-sans`) with clean optical legibility (`cv02`, `cv03`, `cv04`, `cv11`).
- **Editorial quote figure serif:** Newsreader (`--font-serif`) used only for the large amount figure in the homepage exchange slip.
- **Monospace references:** Geist Mono (`--font-mono`) paired with `.tabular-nums` for `RD-`, `EWT-`, `SHP-`, and `FX-` reference codes, phone numbers, and ISO codes.

### Type Scale & Alignment Rules
- **Public hero H1:** fluid `30px–44px` (`text-3xl sm:text-4xl lg:text-[2.75rem]`), tight leading (`1.12`).
- **Section headings H2:** `24px–36px` (`text-2xl sm:text-3xl`), regular-semibold (`font-semibold`).
- **Public body copy:** `17px–18px` (`leading-[1.65]`), constrained to `max-w-[60ch]` for comfortable scanning.
- **Account & admin body copy:** `14px–16px` (`text-sm` to `text-base`).
- **Financial & physical figures:** always apply `.tabular-nums`, keep units directly beside values (`kg`, `RMB/kg`, `RMB`, `MAD`), and **right-align** comparable numeric columns in desktop tables (`Weight`, `Capacity`, `Rate`, `Amount`).

---

## 3. Spacing Scale & Three Densities

Base unit: **4 px** using the working set `4, 8, 12, 16, 24, 32, 48, 64 px`.

| Density Mode | Container Width | Vertical Rhythm | Used In |
| :--- | :--- | :--- | :--- |
| **Public editorial** | `max-w-[1200px]` (`px-5 sm:px-6 lg:px-8`) | Generous `48px–72px` section padding | `/`, `/send-an-item`, `/for-travelers`, `/privacy` |
| **Task & auth forms** | `max-w-[760px]` (forms) / `max-w-[480px]` (auth) | Tight label-to-input (`6px`), grouped sections (`24px`) | `/currency-exchange`, `/auth/*`, `/onboarding`, `/customer/apply`, `/traveler/apply`, `/profile` |
| **Operational admin** | `max-w-7xl` inside collapsible sidebar shell | Compact rows (`py-3`), fine `1px` hairlines before shadows | Private configurable `/<ADMIN_PATH_SEGMENT>` workspace (`/requests*`, `/trips*`, `/shipments*`, `/currency-exchange*`, `/countries`, `/accounts`) |

---

## 4. Shared Primitives & Component Inventory

Abstractions live only where multiple callers share identical behavior:

- **Tokens & focus/motion rules:** [`app/globals.css`](app/globals.css)
- **Shared primitives (`buttonClass`, `fieldClass`, `textLinkClass`, `AlertBanner`, `FieldError`, `EmptyState`):** [`components/ui/primitives.tsx`](components/ui/primitives.tsx)
- **Status labels (`StatusBadge`, `ShipmentStageBadge`, `ExchangeStatusBadge`, `CompatibleBadge`):** [`components/StatusBadge.tsx`](components/StatusBadge.tsx)
- **Public navigation & footer:** [`components/PublicHeader.tsx`](components/PublicHeader.tsx), [`components/PublicHeaderServer.tsx`](components/PublicHeaderServer.tsx), [`components/PublicFooter.tsx`](components/PublicFooter.tsx)
- **Public discovery visuals & route checking:** [`components/HeroConversation.tsx`](components/HeroConversation.tsx), [`components/PublicRouteChecker.tsx`](components/PublicRouteChecker.tsx), [`components/FaqSection.tsx`](components/FaqSection.tsx)
- **Unified exchange journey:** [`lib/domain/exchange-helpers.ts`](lib/domain/exchange-helpers.ts), [`components/HomepageExchangeSection.tsx`](components/HomepageExchangeSection.tsx), [`components/HomepageExchangeSlip.tsx`](components/HomepageExchangeSlip.tsx), [`components/CurrencyExchangeForm.tsx`](components/CurrencyExchangeForm.tsx)
- **Unified auth & personal workspaces:** [`components/AuthShell.tsx`](components/AuthShell.tsx), [`components/AuthEmailOtpForm.tsx`](components/AuthEmailOtpForm.tsx), [`components/OnboardingProfileForm.tsx`](components/OnboardingProfileForm.tsx), [`components/WorkspaceHeader.tsx`](components/WorkspaceHeader.tsx), [`components/CustomerApplicationForm.tsx`](components/CustomerApplicationForm.tsx), [`components/TravelerApplicationForm.tsx`](components/TravelerApplicationForm.tsx)
- **Admin operational workspace:** [`components/AdminShell.tsx`](components/AdminShell.tsx), [`components/AdminOverviewClient.tsx`](components/AdminOverviewClient.tsx), [`components/AdminRequestDetailClient.tsx`](components/AdminRequestDetailClient.tsx), [`components/AdminTripDetailClient.tsx`](components/AdminTripDetailClient.tsx), [`components/AdminShipmentsClient.tsx`](components/AdminShipmentsClient.tsx), [`components/AdminShipmentDetailClient.tsx`](components/AdminShipmentDetailClient.tsx), [`components/AdminCurrencyExchangeClient.tsx`](components/AdminCurrencyExchangeClient.tsx), [`components/AdminCurrencyExchangeDetailClient.tsx`](components/AdminCurrencyExchangeDetailClient.tsx), [`components/AdminContactMenu.tsx`](components/AdminContactMenu.tsx), [`components/CopyButton.tsx`](components/CopyButton.tsx)

---

## 5. Interaction States, Accessibility & Motion

- **Touch targets:** `min-h-[44px]` on all primary buttons, form inputs, selects, radio controls, and mobile menu triggers.
- **Interactive states:** every actionable control defines default, hover, keyboard `:focus-visible`, selected/active, disabled, pending (`Submitting…` / `Saving…`), error (`role="alert"` + `aria-invalid`), and success (`role="status"`).
- **Overlays & focus return:** mobile menus, contact dialogs, and row menus close on `Escape` and outside click, returning focus to their trigger button.
- **State truthfulness:** loading, empty, paused/unavailable, and load-error states are rendered distinctly with recoverable retry controls — never silently rendering a failed fetch as zero work or paused service.
- **Motion:** brief `150ms` transitions for selection, disclosure, and feedback; automatically suppressed under `@media (prefers-reduced-motion: reduce)`.

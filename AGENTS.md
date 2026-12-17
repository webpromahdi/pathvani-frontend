<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Pathvani Frontend — Agent Guide

Pathvani is an AI-powered career preparation, skill assessment, professional verification, and employment readiness web app targeting technology roles (BDT currency, `Asia/Dhaka` / UTC+6 calendar).

Do **not** assume a live backend is running. The app defaults to a browser-persisted mock backend (`NEXT_PUBLIC_API_MODE=mock`). Also note that `README.md` contains outdated pre-refactor file paths; treat the codebase and this guide as the source of truth.

---

## 1. Implementation Status (Implemented vs Planned)

### Implemented (Mock-Backed)
- **Public (`src/app/(public)`)**: Landing page (`/`), Career Tracks directory & detail (`/career-tracks`, `/career-tracks/[slug]`), Pricing (`/pricing`).
- **Auth (`src/app/(auth)`, `src/app/(protected)/change-password`)**: Login, Register, Email OTP Verification, Forgot/Reset Password, Accept Invite, Change Password (forced when `mustChangePassword` is true).
- **Learner Onboarding & Diagnostics**: Track selection, Intake profile, CV upload (`/learner/onboarding/*`); Skill Test player & AI Skill-Gap Report (`/learner/diagnose`, `/diagnose/assessment`, `/diagnose/report`).
- **Learner Workspace (`src/app/(protected)/(verified)/learner`)**:
  - Overview (`/learner`), My Career Track (`/learner/career-track`), Settings (`/learner/settings`).
  - Subscription Checkout, Sandbox Payment, Payment Verification Status (`/learner/checkout/*`); Account & Pass, Payment History & Refund Requests, My Batch (`/learner/account/*`).
  - Weekly Sprint Planner, Schedule & Pace, Rest Days & Pauses (`/learner/sprint/*`).
  - Career Quest Overview, Skill/Chapter Pathways, unified 5-stage Mission Player (`/learner/career-quest/missions/[missionId]`), Daily Quest, Targeted Review Queue (`/learner/career-quest/*`).
  - Skill Map (`/learner/skill-map`), Readiness Score & Append-Only Score Ledger (`/learner/readiness/*`), Achievements & Career Road (`/learner/achievements`).
- **Dev Tools (`src/app/dev/scenarios`)**: Learner scenario switcher, failure-injection toggles, and scoring preset toggle (gated by `env.enableDevTools`).

### Planned / Placeholder (Do Not Assume Implemented)
- **Upcoming Learner Modules** (`status: "upcoming"` in `src/features/learner/shared/navigation.ts`, no routes yet): Peer Mock Interviews, Professional Mock Interviews, Readiness Passport, AI Coach, CV Studio, Verified Jobs.
- **Role Workspaces**: `/mentor`, `/admin`, `/recruiter` render `WorkspacePlaceholderScreen` inside `RoleWorkspaceShell`. Legacy `/workspace/[role]` redirects to dedicated role routes.
- **Legal/Contact Pages**: `/terms`, `/privacy`, `/contact` render `ContentPendingView`.
- **Live Backend Auth & HTTP Mode**: REST clients scaffold `/api/v1/*` calls, but `src/server/dal.ts` (`getServerSession`) is an unimplemented `TODO(backend)` stub and `authClient.getSession` / `subscribe` remain mock-store-backed.

---

## 2. Non-Negotiable Domain Rules

- **Learner Stages (`src/lib/learner-stage.ts`)**: Always derive stage via `deriveLearnerStage` (`select_track` → `profile` → `cv` → `diagnostic_ready` → `diagnostic_in_progress` → `diagnosed` → `paid_new` → `paid_active` → `paid_expired`).
- **Free vs 3-Month Pass**: Free tier includes 1 Skill Test, 1 Skill-Gap Report, and read-only Skill Map. The 3-Month Pass is a one-time, non-auto-renewing 90-day pass (`pricePoisha: 299900` / illustrative ৳2,999 BDT in mock config), up to 13 pro interviews (max 1/week, 10 min), with refund eligibility only below 3 completed pro interviews.
- **Verification-Gated Activation**: Navigating/redirecting from sandbox payment must **never** activate `paid_pass`. Only `paymentClient.verifyPayment` settles payment, activates the pass, and places the learner in a Batch (`defaultCapacity: 60`, auto-creating overflow batches). Repeated verify/submit calls must be idempotent.
- **Asia/Dhaka Dates (`src/lib/dhaka-date.ts`)**: All Sprint weeks (Monday–Sunday, anchored to `passStartedAt ?? enrolledAt`), Daily Quests, and daily XP caps MUST use `src/lib/dhaka-date.ts` helpers — never browser-local timezone date math.
- **Sprint & Pauses**: Limits are configured in `src/mocks/config/policy-defaults.ts` (2 self-rest days/week, 14 exam days/pass, 7 holiday days/pass; >7 consecutive days require admin approval). Extended pause requests start as `open` (Pending) and never exclude Consistency or suspend freshness decay until approved. Pauses never extend pass expiry.
- **Career Quest & Scoring Integrity**:
  - Unified 5-stage flow (`Brief → Discover → Challenge → Feedback → Summary`).
  - Assisted attempts (`usedHint`, `usedWorkedExample`, `usedReview`, `usedSimplerPractice`) set `isIndependent: false` / `isScoringEligible: false` and never establish Mastery. Chapter Checkpoints reject mid-attempt hints/examples (`ASSISTANCE_RESTRICTED_FOR_CHECKPOINT`).
  - Failed attempts never erase prior progress, XP, or achievements. Enforce XP caps (`300 XP/day`, `10 XP/repeat`, 1 Daily Quest XP award/Dhaka date).
  - Simulated mission evaluator (`isPrototypeSimulated: true`) must never execute submitted user code.
  - Score Ledger is **strictly append-only** (`scorecard_correction` rows supersede earlier rows without mutation).
  - Support dynamic scoring weight presets (`pre_peer_60_0_40` default, `full_45_15_40`) without hardcoding weights. Display Pre-Mentor Score out of 60 until 3 qualifying Mentor Scorecards exist.
  - Evaluate eligibility gates (`>= 51` pre-mentor, `>= 95` initial / `>= 90` continued Verified Jobs) on **unrounded** floats before 2-decimal display rounding.
  - Freshness decay (21-day grace, 1%/day decay, 80% floor) suspends during approved pauses and expired passes.
- **Curriculum ID Discrepancy**: Frontend tracks (`frontend-developer`, `backend-developer`) currently use 4 semantic skill slugs per track (`web-foundations`, `javascript`, `react`, `quality`; `server-fundamentals`, `api-design`, `data`, `security-scale`), whereas the backend seeds UUID skill nodes. Keep frontend slugs synchronized across Diagnostics, Sprint, Career Quest, and Skill Map until live backend UUID mapping is added.

---

## 3. Tech Stack & Framework Conventions

- **Core**: Next.js `16.5.1` (App Router + Turbopack), React `19.3.1`, TypeScript `^5` (`strict: true`, path alias `@/*` → `./src/*`).
- **Next.js 16 Config (`next.config.ts`)**: `cacheComponents: true`, `partialPrefetching: true`, Tailwind CSS v4 (`@tailwindcss/turbopack`).
- **Next.js 16 APIs**:
  - Request interception uses `src/proxy.ts` (`export function proxy(request: NextRequest)`), **not** `middleware.ts`.
  - Route error boundaries (`src/app/error.tsx`) receive `{ error, retry }` (not `reset`).
  - Route `params` are async (`Promise<{ ... }>`).
- **UI & Forms**: Tailwind CSS `4.3.3`, shadcn/ui (`radix-lyra` style, `radix-ui`, `lucide-react`, `cn` package re-exported from `@/lib/utils`), Recharts `^3`, Sonner, `input-otp`, Geist Sans & Mono (`next/font`).
- **Data & Validation**: TanStack Query `^5`, React Hook Form `^7`, Zod `^4` (`@hookform/resolvers`).
- **Tooling & Tests**: Biome `2.6.9` (lint, format, import sort), Node v24+ built-in `node:test` with `scripts/ts-alias-loader.mjs`.

---

## 4. Folder Structure & Dependency Boundaries

```text
src/
├── proxy.ts               # Next.js 16 proxy: blocks /dev/* when disabled; optimistic cookie check in http mode
├── app/                   # Thin App Router entrypoints, layouts, metadata, guards.tsx, providers.tsx, globals.css
│   ├── (public)/          # Marketing, career tracks, pricing, pending legal/contact pages
│   ├── (auth)/            # (split): login/register | (centered): forgot/reset/accept-invite | verify-email
│   ├── (protected)/       # RequireAuth -> change-password | (verified): RequirePasswordCurrent
│   │   └── (verified)/    # learner/(shell) vs learner/(focus), mentor, admin, recruiter, legacy workspace/[role]
│   └── dev/scenarios/     # Dev-only scenario switcher
├── features/              # Domain modules: assessment, auth, career-tracks, learner/*, marketing, pricing, workspace
│   └── <domain>/          # components/, hooks/, screens/, lib/, schemas.ts
├── components/
│   ├── ui/                # shadcn/ui primitives (Radix Lyra, sharp corners)
│   ├── shared/            # Domain-agnostic reusables (AppLink, QueryState, SubmitButton, FormErrorAlert, PrototypeNote)
│   └── shells/            # Layout shells (AppShell, FocusedFlowShell, PublicShell, AuthSplitShell, AuthCenteredShell)
├── api/
│   ├── contracts/         # Shared TypeScript DTOs & ApiResponse<T> envelope
│   ├── clients/           # Transport facades branching on isMockMode (mock handlers vs httpRequest)
│   ├── http-client.ts     # fetch wrapper (credentials: "include"), ApiResponse unwrapping
│   └── errors.ts          # ServiceError, isServiceError, getErrorMessage, getErrorCode
├── mocks/                 # Isolated mock backend (config, data, engines, handlers, seeders, stores, __tests__)
├── server/                # Server-only session cookie & DAL scaffold (dal.ts, session.ts)
├── config/                # env.ts, routes.ts, auth.ts, learner.ts, options.ts, roles.ts, site.ts
├── hooks/                 # Generic client hooks (use-countdown, use-debounced-callback, use-scroll-to-hash)
├── lib/                   # Pure utilities (dhaka-date, learner-stage, format, validation, cv-validation, utils)
└── types/                 # Shared non-API UI types (content.ts, navigation.ts)
```

### Hard Dependency Rules
1. **Mock Isolation (Biome-Enforced Error)**: Never import `@/mocks/*` outside `src/mocks/**`, `src/api/clients/**`, and `src/app/**/dev/**`. All features, components, and app routes MUST go through `@/api/clients/*` and `@/api/contracts/*`.
2. **Thin `src/app/` Routes**: Keep `page.tsx` and `layout.tsx` minimal (metadata, route guards, `<Suspense>`, async param resolution); place screens and domain logic in `src/features/`.
3. **Shell Boundaries**: Compose new role workspaces from `AppShell` (`LearnerShell` / `RoleWorkspaceShell`) and distraction-free flows (onboarding, checkout, mission player) from `FocusedFlowShell` inside `(focus)` route groups. Do **not** use legacy `WorkspaceShell.tsx` for new routes, and do not import feature hooks into `AppShell` or `FocusedFlowShell`.

---

## 5. Coding Standards, Reusable Components & UI/UX

- **Formatting & Lint (Biome)**: Tabs (`indentStyle: "tab"`), double quotes, auto-organized imports. Avoid `any` (`noExplicitAny: "warn"`) and non-null assertions `!` (`noNonNullAssertion: "info"`).
- **Naming**:
  - `PascalCase.tsx` for components/screens (`*Screen.tsx`, `*Shell.tsx`, `*Form.tsx`).
  - `kebab-case.ts` for hooks (`use-*.ts`), API clients (`*.client.ts`), mock handlers (`*.handler.ts`), contracts, configs, and utilities.
- **Reuse Existing Primitives**:
  - Links: `AppLink` (`@/components/shared/AppLink`) + constants from `@/config/routes` (`ROUTES`, `LEARNER_ROUTES`). Never hardcode route strings.
  - Async/Form UI: `LoadingState`, `ErrorState` (`@/components/shared/QueryState`), `FormErrorAlert`, `SubmitButton`, `toast` from `sonner`, `PrototypeNote` (auto-hidden when `!isMockMode`).
  - Forms: React Hook Form + `zodResolver` + Zod v4 schemas (reuse `emailSchema`, `strongPasswordSchema`, `fullNameSchema` from `@/lib/validation`) + `Field`/`FieldGroup` (`@/components/ui/field`) + `<form noValidate>`.
  - Charts & Media: Recharts wrapped in shadcn `ChartContainer` (`@/components/ui/chart`) with `--chart-1..5`; `next/image` for raster images.
- **Design System (`src/app/globals.css`)**:
  - Supports Light, Dark, and System themes via `next-themes` (`ThemeProvider` in `src/app/layout.tsx`, `ModeToggle` in `src/components/shared/ModeToggle.tsx`, `.dark` token overrides + `color-scheme: light | dark`), with sharp corners (`--radius: 0rem`, Lyra style) — keep `rounded-none` / zero-radius geometry consistent.
  - Use semantic tokens (`primary`, `surface`, `surface-strong`, `highlight`, `highlight-strong`, `muted-foreground`, `success`, `warning`, `destructive`, `border`, `chart-1..5`, and fixed `brand-purple` / `brand-white` for permanently purple brand banners) and utilities (`container-site`, `bg-grid`, `text-display`, `text-section`, `text-page`). Never hardcode hex colors.
  - Use `BrandLogo` (`@/components/shared/BrandLogo`, assets in `public/brand/`) for visual brand marks; use `highlight-strong` (`#b800a6` light / `#ff6be9` dark) — not `highlight` (`#f000d8`) — for small text.
  - Never fabricate historical scores or activity for new learners; render explicit empty states.
  - When adding a route inside `learner/(shell)`, update both `src/features/learner/shared/navigation.ts` and `route-meta.ts` (titles & breadcrumbs).

---

## 6. Next.js Server/Client Boundaries & Caching

- **Default to Server Components**: Keep `page.tsx`, `layout.tsx`, and static sections as Server Components. Push `"use client"` to the narrowest interactive leaf (follow `HomeDiagnosticIslands.tsx` so `HomePage` stays server-rendered).
- **`cacheComponents: true` & `partialPrefetching: true` Rules**:
  - Dynamic routes (`[slug]`, `[missionId]`, `[chapterId]`, `[skillId]`, `[role]`) MUST resolve `await params` inside an `async` child Server Component wrapped in `<Suspense fallback={<LoadingState ... />}>`, and export `generateStaticParams()` (returning `[]` when `!isMockMode` if IDs come from mock fixtures).
  - Any Client Component calling `useSearchParams()` (including `RequireAuth`, `GuestOnly`, auth screens, settings, checkout payment/status) MUST be wrapped in `<Suspense>`.
  - Do not call `new Date()` directly in prerendered static shells; use the `CopyrightYear.tsx` (`useSyncExternalStore`) pattern for client-current time.
  - When connecting live backend reads on the server, place `cookies()` / `/api/v1/auth/me` calls inside `src/server/dal.ts` behind `<Suspense>` using React `cache()` or `"use cache: private"`.

---

## 7. API Integration, Mock Isolation, Auth & State

- **API Mode (`src/config/env.ts`)**: `env.apiMode` defaults to `"mock"`. Setting `NEXT_PUBLIC_API_MODE=http` routes clients through `httpRequest<T>` (`src/api/http-client.ts`) against `NEXT_PUBLIC_API_URL` with `credentials: "include"`.
- **Client Contract**: Every client in `src/api/clients/**` returns unwrapped `Promise<T>` (via `unwrapEnvelope` in mock mode or `httpRequest` in HTTP mode) and throws `ServiceError` on failure.
- **Mock Persistence**: `src/mocks/stores/persistence.ts` wraps `localStorage` with an in-memory fallback so SSR and Node tests never crash without `window`. Learner records are isolated per `learnerId` (`pathvani.mock.v1.learner.<id>`) derived from the active session.
- **Prototype Gating**: Gate demo helpers with `isMockMode` (`getAuthDemoHints()` returns `null`, `PrototypeNote` returns `null`). Gate dev tools with `env.enableDevTools` (enforced in both `src/proxy.ts` and `src/app/dev/layout.tsx`).
- **Authentication**:
  - Client session reads use `useSession()` (`useSyncExternalStore` over `authClient`), exposing `{ session, user, isAuthenticated, isHydrated }`.
  - Guards in `src/app/guards.tsx` (`RequireAuth`, `RequirePasswordCurrent`, `GuestOnly`, `RequireRole`) are client-side UI guards only — not production security. `src/proxy.ts` checks the `pathvani_session` cookie optimistically in `http` mode; real server authorization must live in `src/server/dal.ts` when backend auth is connected.
  - Always route logout through `useLogout()`, which clears `["auth"]`, `["learner"]`, `["mentor"]`, `["admin"]`, and `["recruiter"]` query caches.
- **State Management**:
  - TanStack Query (`src/app/providers.tsx`: `staleTime: 5m`, `refetchOnWindowFocus: false`, `retry: 1`, mutation `retry: false`) owns all async state. No Redux/Zustand.
  - **Account Isolation**: Scope all learner query keys by `learnerId` via `learnerKeys` + `useLearnerId()` (`src/features/learner/shared/hooks/use-learner-queries.ts`). Invalidate `learnerKeys.all(learnerId)` after cross-cutting mutations.
  - Use local React state + `useDebouncedCallback` (auto-flushes on unmount) for autosaved drafts (diagnostics, mission player).

---

## 8. Security, Performance, Accessibility & Error Handling

- **Security**:
  - Validate all post-auth `redirect` query params with `getSafeRedirect` / `resolveAuthRedirect` (`@/config/routes`) to prevent open redirects and auth loops.
  - Validate CV uploads via shared `validateCvFile` (`src/lib/cv-validation.ts`: PDF/DOCX, `<= 5 MB`, non-empty).
  - Never leak mock credentials/OTPs when `!isMockMode`, never execute submitted code in client evaluation, and never bypass payment verification.
- **Performance**: Keep `"use client"` boundaries tight, use `next/image` and `AppLink` (preserves partial prefetching), and debounce draft saves with `useDebouncedCallback`.
- **Accessibility**: Maintain Biome a11y checks (`useValidAriaRole: error`), preserve global `:focus-visible` and `prefers-reduced-motion` rules, render `<main id="main">`, include `aria-label` on nav landmarks and icon buttons, `aria-current="page"` on active links, `aria-invalid`/`aria-describedby` on form errors, `role="status"` + `aria-live="polite"` on loading/status states, `role="alert"` on errors, and `aria-hidden="true"` on decorative icons.
- **Error Handling**:
  - Extract user-facing messages with `getErrorMessage(error)` and machine codes with `getErrorCode(error)` (`@/api/errors`).
  - Render `FormErrorAlert` for form errors, `ErrorState` with `onRetry` for failed queries, `sonner` toasts for transient actions, and `src/app/error.tsx` (`{ error, retry }`) for segment crashes.
  - **Known Contract Gap**: `ApiErrorBody.details` is `{ field?: string; message: string }[]`, whereas `ServiceError.details` is `Record<string, string>`, and `httpRequest` / `unwrapEnvelope` currently drop `error.details` (mock `auth.handler.ts` throws `ServiceError` directly). Reconcile this before enabling `http` mode for auth flows like `email_not_verified`.

---

## 9. Development Workflow, Verification & Common Pitfalls

### Verification Commands (Run Before Finishing Changes)
```bash
npm run check       # Biome lint + format + import organization on ./src (or npm run check:fix)
npm run typecheck   # tsc --noEmit
npm test            # Node v24+ native TS test runner via scripts/ts-alias-loader.mjs
npm run build       # Full Next.js production build (catches cacheComponents / Suspense errors)
```
- `npm test` currently targets a single file (`src/mocks/__tests__/phase4-regression.test.ts`). When adding new test files, update the `test` script in `package.json`.

### Common Pitfalls
- Importing `@/mocks/*` in features/components/pages (blocked by Biome `noRestrictedImports`).
- Omitting `<Suspense>` around `useSearchParams()` or async `params` (fails build under `cacheComponents: true`).
- Omitting `learnerId` in learner TanStack Query keys (causes cross-account cache leaks when switching demo accounts).
- Using local `Date` methods instead of `src/lib/dhaka-date.ts` for Sprint weeks, Daily Quests, or XP caps.
- Mutating Score Ledger rows in place or rounding scores before eligibility gate checks.
- Adding a learner shell route without updating `route-meta.ts` and `navigation.ts`.
- Following outdated paths in `README.md` or deleting the Next.js auto-managed blocks at the top of this file.

---

## 10. Maintaining `AGENTS.md`

- Keep this file concise, actionable, and strictly backed by repository code.
- **Never remove or alter** the `<!-- BEGIN:nextjs-agent-rules -->` and `<!-- BEGIN:nextjs-agent-upgrade -->` blocks.
- Update `AGENTS.md` in the same change whenever you:
  1. Graduate a planned module/workspace (e.g., Interviews, AI Coach, Mentor/Admin/Recruiter) to implemented.
  2. Wire `http` mode auth in `src/server/dal.ts` and `src/api/clients/auth.client.ts`, or reconcile `ServiceError.details`.
  3. Switch curriculum skill IDs from frontend slugs to backend UUIDs.
  4. Add new architectural layers, shells, test suites, or Next.js/Biome conventions.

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

Authentication and all implemented public, learner, Mentor, and Platform Admin modules (Career Track Discovery, Onboarding, Diagnostics, Subscription/Payments, Batches, Weekly Sprint, Career Quest, My Skill Progress, Peer Mock Interviews, Professional Mock Interviews, Live Interview Room, Readiness Score, Score Ledger, Achievements & Career Road, the 5-view Mentor Dashboard, and the 8-screen Platform Admin Dashboard) always use the real Pathvani backend (`NEXT_PUBLIC_API_URL` / `API_INTERNAL_URL`; see `.env.example`). All Feature 4, Skill Progress, Interview, Mentor, and Platform Admin mock data, fixtures, handlers, evaluators, and local prototype stores have been removed. Also note that `README.md` contains outdated pre-refactor file paths; treat the codebase and this guide as the source of truth.

---

## 1. Implementation Status (Implemented vs Planned)

### Implemented
- **Auth — Phase 01 Real Backend Integration (`src/app/(auth)`, `src/app/auth/google/callback`, `src/app/api/auth/demo-login`, `src/app/(protected)/change-password`)**: Exclusively backed by the live Express REST API (all mock auth handlers/fixtures removed): Register (optional phone), Email OTP Verification & Resend OTP, Login, Google OAuth 2.0 (`/api/v1/auth/google` + `/auth/google/callback`), Session Retrieval (`/api/v1/auth/me`), Single-Flight Refresh Token Rotation (`/api/v1/auth/refresh-token`), Logout & Logout All Devices, Forgot/Reset Password (OTP-based), Change Password (forced when `mustChangePassword` is true; triggers re-auth), and Accept Invite (`/accept-invite?email=...&token=...`). Local-dev-only **Demo Accounts** (`ENABLE_DEMO_ACCOUNTS=true` + server-only `DEMO_*_PASSWORD` env vars, strictly disabled in production) authenticate seeded backend accounts via `POST /api/auth/demo-login` without exposing credentials to the browser. All auth forms use **TanStack Form** (`@tanstack/react-form`) + Zod v4 + TanStack Query + shadcn/ui `Field` primitives.
- **Server Auth Layer (`src/proxy.ts`, `src/server/auth-core.ts`, `src/server/session.ts`, `src/server/dal.ts`, `src/server/auth-gate.tsx`, `src/server/demo-accounts.ts`)**: Optimistic cookie checks (`accessToken` / `refreshToken`) in Next.js 16 Proxy (zero API calls) paired with authoritative `GET /api/v1/auth/me` verification, RBAC, and `mustChangePassword` enforcement in Server Components behind `<Suspense>` (`cacheComponents: true` compatible).
- **Public (`src/app/(public)`)**: Landing page (`/`), live-API Career Tracks directory & detail (`/career-tracks`, `/career-tracks/[slug]` via `GET /api/v1/career-tracks` & `GET /api/v1/career-tracks/:id`), and dynamic Pricing (`/pricing` via `GET /api/v1/payments/plans`).
- **Learner Onboarding, Journey, Diagnostics, Subscription/Payments, Batches & Weekly Sprint (Live Backend Integrated — Tasks 01–19)**:
  - Career Track onboarding search, enrollment creation (`POST /api/v1/enrollments`), pre-diagnostic track switching (`PATCH /api/v1/enrollments/:id/career-track`), and enrollment listing (`GET /api/v1/enrollments/me`, `GET /api/v1/enrollments/:id`) via `careerTrackClient` and `enrollmentClient` + enrollment-scoped `useMyEnrollments` / `useActiveEnrollment` hooks.
  - Candidate Profile debounced draft autosave (`PATCH /api/v1/enrollments/:id/intake-profile/draft`), profile completion (`PUT /api/v1/enrollments/:id/intake-profile`), preparation preferences (`PATCH /api/v1/enrollments/:id/intake-profile`), and learner account settings (`PATCH /api/v1/users/me` syncing auth & learner caches).
  - Real multipart `FormData` (`cv` field) CV upload (`POST /api/v1/diagnose/enrollments/:enrollmentId/cv`), metadata & expiry lookup (`GET .../cv`), and deletion (`DELETE .../cv`), replacing `useSimulatedUpload`.
  - Authoritative Learner Journey (`GET /api/v1/learner/journey`) and My Career Track Overview (`GET /api/v1/enrollments/:enrollmentId/career-track-overview`) supporting `diagnostic_processing`/`diagnostic_failed` stages, server `assessmentCoverage`/`expectedOutcomes`/`diagnosticSummary`, all 6 `nextPreparationAction` states, safe `DashboardRightRail` track metadata, and Sprint-hydrated `PaidLearnerOverview`.
  - Complete Skill Test & AI Diagnostic Results lifecycle (`/learner/diagnose`, `/diagnose/assessment`, `/diagnose/report`): `GET .../status`, `GET .../session`, `POST .../start`, serialized `PATCH .../draft` with `currentStage` + `expectedVersion` (`409 DRAFT_VERSION_CONFLICT` / `ATTEMPT_VERSION_CONFLICT` reload recovery), `GET .../review`, `POST .../submit` (`confirmFinalSubmission: true`), live `GET .../analysis-status` polling & `POST .../retry-analysis` (no `sleep()` timers), and 3-tab `GET .../report`, `GET .../skill-map`, and `GET .../priorities`.
  - Live 3-Month Pass plans (`GET /api/v1/payments/plans`), enrollment subscription status/eligibility (`GET /api/v1/payments/enrollments/:enrollmentId/subscription`), SSLCommerz hosted checkout initiation (`POST /api/v1/payments/checkout` browser redirect to `checkout.gatewayUrl`), callback reconciliation (`GET/POST /api/v1/payments/sslcommerz/callback` -> `/learner/subscription?...` inside `<Suspense>` -> authoritative `POST /api/v1/payments/:id/verify`), pending recovery & `under_review`/`riskReviewRequired` manual risk-hold UI, paginated Payment History (`GET /api/v1/payments/me`), Receipt Detail (`GET /api/v1/payments/:id`), Refund Requests (`POST /api/v1/payments/:id/refund-request`), and Automatic Batch View (`/learner/account/batch` unwrapping `{ batch }` from `GET /api/v1/batches/enrollments/:enrollmentId` or `/api/v1/batches/me`). `/learner/account` redirects to `/learner/subscription`.
  - Live Weekly Sprint Planner (`/learner/sprint`): setup preferences (`GET`/`PUT /api/v1/sprints/enrollments/:enrollmentId/preferences`), persisted Sprint generation & refresh-safe stage polling/recovery (`POST .../generate`, `GET .../generations/latest`, `GET .../generations/:generationId` — no artificial timers), current & multi-week rollover navigation (`GET .../current`, `GET .../weeks/:weekNumber`, `GET .../days`), daily activity logging (`POST .../activity` with `409 ACTIVITY_MODULE_NOT_AVAILABLE` handling for deferred modules), schedule rebalancing & pending next-week changes (`PATCH .../schedule`), self-declared & extended pause requests (`GET .../pauses/summary`, `POST .../pauses`, `DELETE .../pauses/:calendarDate`, `POST`/`GET .../extended-pauses` including `"holiday"` category), and early resumption / pending-or-scheduled cancellation (`POST .../pauses/:pauseId/resume` & `/pauses/resume`).
- **Feature 4 — Career Quest, Skill Map, Readiness, Score Ledger & Achievements (Live Backend Integrated)**:
  - Career Quest Home (`/learner/career-quest`), Skill Pathway (`/learner/career-quest/skills/[skillId]`), Chapter Pathway (`/learner/career-quest/chapters/[chapterId]`), and Targeted Review Queue (`/learner/career-quest/review`) backed exclusively by `/api/v1/career-quest/enrollments/:enrollmentId/*` using backend UUIDs (`skillNodeId`, `chapterNodeId`, `conceptNodeId`, `missionId`, `attemptId`, `reviewItemId`, `generationId`).
  - Unified 5-stage Mission Player (`/learner/career-quest/missions/[missionId]`) supporting Regular Missions, Daily Quests (with live answer-free share card `GET .../daily-quest/share-card`), Targeted Reviews (`POST .../review-queue/:reviewItemId/start`, `GET .../history`), and Chapter Checkpoints via `GET .../missions/:missionId`, `POST .../attempts`, serialized `PATCH .../draft` with `expectedVersion` (`409 ATTEMPT_VERSION_CONFLICT` / `CHALLENGE_ALREADY_EVALUATED` reload recovery), `POST .../assistance` (`403 ASSISTANCE_RESTRICTED_FOR_CHECKPOINT` enforced server-side), server-checked `POST .../simpler-practice/check`, per-challenge `POST .../challenges/:challengeId/evaluate`, transactional idempotent `POST .../submit`, and async AI mission generation + live status polling (`POST .../missions/generate`, `GET .../generations/:generationId` — no artificial timers).
  - Enriched Dynamic Skill Progress (`/learner/skill-map` via `GET /api/v1/career-quest/enrollments/:enrollmentId/skill-map` + `POST .../skill-map/topics/:topicNodeId/launch` with async generation polling), Readiness Score (`/learner/readiness` via `GET /api/v1/scoring/enrollments/:enrollmentId/readiness`), Append-Only Score Ledger (`/learner/readiness/ledger` via `GET /api/v1/scoring/enrollments/:enrollmentId/ledger`), and Achievements & Career Road (`/learner/achievements` via `GET /api/v1/career-quest/enrollments/:enrollmentId/career-road`).
  - Free tier `403 PAID_PASS_REQUIRED` maps cleanly to `FreeQuestGate` on Career Quest and Peer Mock Interview routes while My Skill Progress and Career Road remain read-only accessible; expired paid passes preserve read-only history (`403 PASS_EXPIRED` on writes).
- **Feature 5 & 6 — Peer Mock Interviews, Professional Mock Interviews & Live Interview Room (Live Backend, Socket.IO & LiveKit Integrated)**:
  - Peer Mock Interviews (`/learner/interviews/peer`): scheduled 6-seat rooms (`GET /api/v1/interviews/peer/enrollments/:enrollmentId/rooms`), explicit shared-observation consent join (`POST .../join`), lobby leave (`DELETE .../leave`), realtime Socket.IO `/interviews` lobby updates (`lobby:subscribe`, `lobby:snapshot`, `lobby:updated`, `lobby:finalized`), readiness toggle (`PATCH .../readiness`), admission (`POST .../enter` with unscored fallback consent and `409 LATE_ARRIVAL_NOT_ADMITTED` handling), Private 1-on-1 matching (`POST .../private-matches`, `DELETE .../private-matches/:requestId`) using live track topic UUIDs, paginated read-only Peer Interview History (`GET .../history`), and scorecard disputes (`POST /api/v1/interviews/scorecards/:scorecardId/disputes`).
  - Professional Mock Interviews (`/learner/interviews/professional`): server-driven eligibility gate evaluated strictly on unrounded Pre-Mentor Score (`GET /api/v1/interviews/professional/enrollments/:enrollmentId/overview`), calibrated mentor slot booking (`POST .../bookings`), cancellation (`DELETE .../bookings/:interviewId`), live join (`POST .../bookings/:interviewId/join`), and read-only Mentor Scorecard history (`GET .../history` + disputes).
  - Live Interview Room (`/learner/interviews/room/[roomId]`): distraction-free unrecorded live call powered by `livekit-client` (`useLiveKitSession` with strict non-auto-enabled mic/camera, SFU observer mic lock via `ParticipantPermissionsChanged`, real device selection, and clean backend `sandbox://` video fallback) and `socket.io-client` (`/interviews` namespace with `HttpOnly` cookie auth + single-flight token refresh, `session:subscribe`, `session:heartbeat`, turn rotation, private interviewer-only AI guide delivery, reconnect pause/resume, schedule rebuilds, debounced observer notes `PUT .../observer-notes`, persistent peer scorecard drafts/submissions `PUT/POST .../scorecard-draft|scorecard`, and issue reporting `POST .../report-issue`). Supports both Peer Shared/Private rooms and Professional 1-on-1 mentor rooms (`?type=professional`).
- **Platform Admin Dashboard — Live Backend Integrated (`src/app/(protected)/(verified)/admin/**`, `src/features/admin/**`, `src/api/clients/admin.client.ts`, `src/api/contracts/admin.ts`)**: All 8 Platform Admin screens exclusively backed by the live Express REST API (all seed data and local `AdminStoreProvider` removed; `AdminFilterProvider` holds only UI track-filter state):
  - **Overview (`/admin`)**: live KPIs, enrollment trends, track distribution, operational attention items, and recent audit activity (`GET /api/v1/admin/overview/*`).
  - **Users (`/admin/users`)**: Learners (paginated `GET /api/v1/enrollments` with `search`/`passState`, detailed learner progress + skill map drawer via `GET /api/v1/admin/users/:userId/learner-progress`, suspend/reactivate, batch reassignment, manual pass adjustment), Mentors (list, invite, approve, calibration, recalibration, suspend/reactivate), and Platform Admins (list, invite, suspend/reactivate).
  - **Batches (`/admin/batches`, `/admin/batches/[batchId]`)**: list/create/edit/capacity/archive/reopen batches, paginated members table, learner transfer, and batch analytics charts (`GET/POST/PATCH /api/v1/batches/*`, `GET /api/v1/admin/batches/:batchId/*`).
  - **Interviews (`/admin/interviews`)**: Peer rooms schedule/reschedule/close/cancel/reopen + 6-seat roster detail (`GET/POST/PATCH /api/v1/admin/interviews/peer-rooms/*`), Professional bookings reassign/cancel/no-show (`GET /api/v1/admin/interviews/professional`, `POST .../reassign|cancel|no-show`), and interview analytics.
  - **Tracks & Content (`/admin/tracks`, `/admin/tracks/[trackId]`)**: track CRUD/archive/publish, 3-level curriculum tree CRUD (`skills`/`chapters`/`concepts`), immutable Role Knowledge Pack versioning + approve/archive, and Question Bank CRUD (`draft`/`reviewed` packs).
  - **Reviews (`/admin/reviews`)**: unified central review queue (`GET /api/v1/admin/reviews`), claim/resolve for extended pauses, scorecard disputes, mentor applications, and SSLCommerz risk holds, plus Readiness Passports list & revoke (`POST /api/v1/admin/passports/:passportId/revoke`).
  - **Payments & Passes (`/admin/payments`)**: revenue KPIs & trend series, SSLCommerz transaction list/verify/risk decision, active passes, refunds approve/reject, mentor payouts generate/mark-paid, and 3-Month Pass pricing configuration (`PUT /api/v1/admin/payments/pricing`).
  - **Settings (`/admin/settings`)**: versioned Scoring & Unlocks rules, Sprint/Pause Preparation Rules, authoritative 4-role Permissions Matrix (`GET /api/v1/admin/settings/roles-permissions`), and searchable Audit Logs (`GET /api/v1/audit-logs`).
- **Mentor Dashboard — Live Backend, Socket.IO & LiveKit Integrated (`src/app/(protected)/(verified)/mentor/**`, `src/features/mentor/**`, `src/api/clients/mentor.client.ts`, `src/api/contracts/mentor.ts`)**: All 3 sidebar screens, 2 focused views, and the Profile & Verification sheet are backed exclusively by `/api/v1/mentor/*` (all mock seed data and local `MentorStoreProvider` removed; `MentorUiProvider` holds only sheet open/close UI state):
  - **My Interviews (`/mentor`)**: dashboard summary, next scheduled interview countdown, action-required alerts, deduplicated Upcoming / Pending Scorecards / History tabs, assigned candidate preparation summary + cancel/no-show actions, approved Scoring Guide sheet, disputes & scorecard corrections sheet, and live notifications sync (`GET/POST/PATCH /api/v1/mentor/dashboard/summary`, `/interviews/*`, `/disputes/*`, `/notifications/*`).
  - **My Availability (`/mentor/availability`)**: Monday–Sunday `Asia/Dhaka` calendar, weekly capacity & approved tracks, server-validated 10-minute bulk slot preview & creation, overlap prevention, and protected booked slot removal (`GET/POST/DELETE /api/v1/mentor/availability/*`).
  - **My Earnings (`/mentor/earnings`)**: live BDT earnings summaries, monthly series, staged-release interview earnings breakdown, compensation adjustments, paginated payment history, payout detail sheet, and persisted payout method (`GET /api/v1/mentor/earnings/*`, `PATCH /api/v1/mentor/profile`).
  - **Professional Interview Room (`/mentor/interviews/[interviewId]/room`)**: real LiveKit 1-on-1 video/audio via `useLiveKitSession` (non-auto-enabled mic/camera, clean `sandbox://` mode support, zero observers/recording) + Socket.IO `/interviews` synchronization (`useProInterviewRoomSocket`), server-authoritative 10-minute timer, private mentor-only AI interview guide & question regeneration/advancement, issue reporting, and completion handoff (`GET/POST /api/v1/mentor/interviews/:interviewId/room/*`).
  - **Mentor Scorecard (`/mentor/interviews/[interviewId]/scorecard`)**: active Role Knowledge Pack 3–4 criteria × 4-level matrix, server draft autosave/recovery, AI-assisted assessment note drafting, dry-run validation, calibration-gated final submission updating learner Mastery & Readiness Score, and read-only view with append-only correction requests (`GET/PUT/POST /api/v1/mentor/interviews/:interviewId/scorecard/*`, `/scorecards/:scorecardId/*`).
  - **Profile & Verification Sheet**: mentor verification status, approved specializations, editable profile & notification preferences, calibration status/history, and interactive assigned calibration sample assessments (`GET/PATCH /api/v1/mentor/profile`, `/preferences`, `GET/POST /api/v1/mentor/calibration/*`).
- **Dev Tools (`src/app/dev/scenarios`)**: Dev-only live workspace inspector (gated by `env.enableDevTools`; all local mock scenario switchers removed).

### Planned / Placeholder (Do Not Assume Implemented)
- **Upcoming Learner Modules** (`status: "upcoming"` in `src/features/learner/shared/navigation.ts`, no routes yet): Readiness Passport, AI Coach, CV Studio, Verified Jobs.
- **Role Workspaces**: `/recruiter` renders `WorkspacePlaceholderScreen` inside `RoleWorkspaceShell`. Legacy `/workspace/[role]` redirects to dedicated role routes.
- **Legal/Contact Pages**: `/terms`, `/privacy`, `/contact` render `ContentPendingView`.

---

## 2. Non-Negotiable Domain Rules

- **Learner Stages (`src/lib/learner-stage.ts`)**: Always derive stage via `deriveLearnerStage` (`select_track` → `profile` → `cv` → `diagnostic_ready` → `diagnostic_in_progress` → `diagnostic_processing` → `diagnostic_failed` → `diagnosed` → `paid_new` → `paid_active` → `paid_expired`).
- **Free vs 3-Month Pass**: Free tier includes 1 Skill Test, 1 Skill-Gap Report, and read-only Skill Map. The 3-Month Pass is a one-time, non-auto-renewing 3-month pass priced dynamically from backend configuration (`GET /api/v1/payments/plans`, SSLCommerz Hosted Checkout), up to 13 pro interviews (max 1/week, 10 min), with refund eligibility only below 3 completed pro interviews.
- **Verification-Gated Activation**: URL callback parameters or redirects must **never** activate `paid_pass`. Only authoritative `POST /api/v1/payments/:id/verify` (`paymentClient.verifyPayment` / `paymentClient.checkPaymentStatus`) settles payment, activates the pass (`+3 calendar months` in `Asia/Dhaka`), and places the learner in an open Batch (`defaultCapacity: 60`, auto-creating overflow batches). Payments flagged by SSLCommerz (`risk_level >= 1`) enter `outcome: "under_review"` (`riskReviewRequired: true`) without pass activation until reviewed by Platform Admin. Repeated verify/submit calls must be idempotent.
- **Asia/Dhaka Dates (`src/lib/dhaka-date.ts`)**: All Sprint weeks (Monday–Sunday, anchored to `passStartedAt ?? enrolledAt`), Daily Quests, and daily XP caps MUST use `src/lib/dhaka-date.ts` helpers — never browser-local timezone date math.
- **Sprint & Pauses**: Limits come from backend `pause_limits` configuration returned in `GET /api/v1/sprints/enrollments/:enrollmentId/pauses/summary` (default 2 self-rest days/week, 14 exam days/pass, 7 holiday days/pass; >7 consecutive days require admin approval). Extended pause requests start as `open` (Pending) and never exclude Consistency or suspend freshness decay until approved. Pauses never extend pass expiry.
- **Career Quest & Scoring Integrity**:
  - Unified 5-stage flow (`Brief → Discover → Challenge → Feedback → Summary`).
  - Assisted attempts (`usedHint`, `usedWorkedExample`, `usedReview`, `usedSimplerPractice`) set `isIndependent: false` / `isScoringEligible: false` and never establish Mastery. Chapter Checkpoints reject mid-attempt hints/examples (`ASSISTANCE_RESTRICTED_FOR_CHECKPOINT`).
  - Failed attempts never erase prior progress, XP, or achievements. Enforce XP caps (`300 XP/day`, `10 XP/repeat`, 1 Daily Quest XP award/Dhaka date).
  - Never evaluate answers or trust client-side scores, XP, correctness, or mastery eligibility; backend strips all protected answer keys (`correctOptionId`, `correctOptionIds`, `referenceAnswer`, `conceptCriteria`, `requiredConcepts`, `simplerPractice.correctOptionId`) and enforces evaluation + Simpler Practice checking server-side.
  - Score Ledger is **strictly append-only** (`scorecard_correction` rows supersede earlier rows without mutation).
  - Support dynamic scoring weight presets (`pre_peer_60_0_40`, `full_45_15_40`) from backend configuration without hardcoding weights. Display Pre-Mentor Score out of 60 until 3 qualifying Mentor Scorecards exist.
  - Evaluate eligibility gates (`>= 51` pre-mentor, `>= 95` initial / `>= 90` continued Verified Jobs) on **unrounded** floats before 2-decimal display rounding.
  - Freshness decay (21-day grace, 1%/day decay, 80% floor) suspends during approved pauses and expired passes.
- **Backend UUID Curriculum IDs**: Career Quest, Skill Map, Diagnostics, Sprint, and Score Ledger use live backend UUIDs (`skillNodeId`, `chapterNodeId`, `conceptNodeId`, `missionId`, `attemptId`, `reviewItemId`, `generationId`) dynamically from the active Role Knowledge Pack rather than hardcoded frontend curriculum slugs.

---

## 3. Tech Stack & Framework Conventions

- **Core**: Next.js `16.5.1` (App Router + Turbopack), React `19.3.1`, TypeScript `^5` (`strict: true`, path alias `@/*` → `./src/*`).
- **Next.js 16 Config (`next.config.ts`)**: `cacheComponents: true`, `partialPrefetching: true`, Tailwind CSS v4 (`@tailwindcss/turbopack`).
- **Next.js 16 APIs**:
  - Request interception uses `src/proxy.ts` (`export function proxy(request: NextRequest)`), **not** `middleware.ts`.
  - Route error boundaries (`src/app/error.tsx`) receive `{ error, retry }` (not `reset`).
  - Route `params` are async (`Promise<{ ... }>`).
- **UI & Forms**: Tailwind CSS `4.3.3`, shadcn/ui (`radix-lyra` style, `radix-ui`, `lucide-react`, `cn` package re-exported from `@/lib/utils`), Recharts `^3`, Sonner, `input-otp`, Geist Sans & Mono (`next/font`).
- **Data & Validation**: TanStack Query `^5`, **TanStack Form** (`@tanstack/react-form` `^1`, preferred for all new and migrated forms, already used across all auth forms) with native Zod `^4` Standard Schema validation, plus legacy React Hook Form `^7` + `@hookform/resolvers` preserved in older non-auth learner forms.
- **Realtime & Video**: `socket.io-client` (`^4.8`) connected to backend `/interviews` namespace with `withCredentials: true` (HttpOnly cookie auth + single-flight refresh retry) and `livekit-client` (`^2`) for live unrecorded SFU rooms (with clean `sandbox://` local preview mode when backend runs `VIDEO_PROVIDER=sandbox`).
- **Tooling & Tests**: Biome `2.6.9` (lint, format, import sort), Node v24+ built-in `node:test` with `scripts/ts-alias-loader.mjs`.

---

## 4. Folder Structure & Dependency Boundaries

```text
src/
├── proxy.ts               # Next.js 16 proxy: blocks /dev/* when disabled; optimistic accessToken/refreshToken check
├── app/                   # Thin App Router entrypoints, layouts, metadata, guards.tsx, providers.tsx, globals.css
│   ├── (public)/          # Marketing, career tracks, pricing, pending legal/contact pages
│   ├── (auth)/            # (split): login/register | (centered): forgot/reset/accept-invite | verify-email
│   ├── api/auth/          # Local-dev-only server route handler (/api/auth/demo-login, disabled in prod)
│   ├── auth/google/       # /auth/google/callback (completes OAuth cookie session via /api/v1/auth/me)
│   ├── (protected)/       # ServerProtectedGate + RequireAuth -> change-password | (verified): RequirePasswordCurrent
│   │   └── (verified)/    # learner/(shell) vs learner/(focus), mentor, admin, recruiter, legacy workspace/[role]
│   └── dev/scenarios/     # Dev-only scenario switcher
├── features/              # Domain modules: assessment, auth, career-tracks, learner/*, marketing, pricing, workspace
│   └── <domain>/          # components/, hooks/, screens/, lib/, schemas.ts
├── components/
│   ├── ui/                # shadcn/ui primitives (Radix Lyra, sharp corners)
│   ├── shared/            # Domain-agnostic reusables (AppLink, QueryState, SubmitButton, FormErrorAlert, OptionalLabel, AppearanceSettings, SecuritySettings)
│   └── shells/            # Layout shells (AppShell, PublicShell, AuthSplitShell, AuthCenteredShell)
├── api/
│   ├── contracts/         # Shared TypeScript DTOs, strict payload builders, backend mappers & ApiResponse<T> envelope
│   ├── clients/           # Pure HTTP transport facades for all implemented public & learner modules
│   ├── auth-session-store.ts # In-memory-only HTTP session store + BroadcastChannel cross-tab sync (zero browser storage)
│   ├── http-client.ts     # fetch wrapper (credentials: "include", FormData + pagination support), single-flight 401 refresh, ApiResponse unwrapping
│   ├── errors.ts          # ServiceError (status, details map, fieldErrors), getErrorMessage, getErrorCode, getFieldErrors
│   └── __tests__/         # HTTP contract, refresh deduplication, DAL, onboarding, diagnostics, payments/batch, sprint & career-quest/skill-map tests
├── server/                # Server auth layer (auth-core.ts, session.ts, dal.ts, auth-gate.tsx, demo-accounts.ts)
├── config/                # env.ts, routes.ts, auth.ts, learner.ts, options.ts, roles.ts, site.ts
├── hooks/                 # Generic client hooks (use-copy-to-clipboard, use-countdown, use-debounced-callback, use-scroll-to-hash, use-sidebar-preference)
├── lib/                   # Pure utilities (dhaka-date, learner-stage, format, validation, cv-validation, utils)
└── types/                 # Shared non-API UI types (content.ts, navigation.ts)
```

### Hard Dependency Rules
1. **Mock & Primitive Isolation (Biome-Enforced Error)**: Never import `@/mocks/*` outside `src/api/clients/**` and `src/app/**/dev/**`, and never import `radix-ui` / `@radix-ui/*` outside `src/components/ui/**`. All features, components, and app routes MUST go through `@/api/clients/*`, `@/api/contracts/*`, and `@/components/ui/*`.
2. **Thin `src/app/` Routes**: Keep `page.tsx` and `layout.tsx` minimal (metadata, route guards, `<Suspense>`, async param resolution); place screens and domain logic in `src/features/`.
3. **Shell Boundaries**: Compose role workspaces from `AppShell` (`LearnerShell` / `RoleWorkspaceShell`) and place distraction-free flows (assessment player, mission player, live interview room) inside `(focus)` route groups. Do not import feature hooks into `AppShell`.

---

## 5. Coding Standards, Reusable Components & UI/UX

- **Formatting & Lint (Biome)**: Tabs (`indentStyle: "tab"`), double quotes, auto-organized imports. Avoid `any` (`noExplicitAny: "warn"`) and non-null assertions `!` (`noNonNullAssertion: "info"`).
- **Naming**:
  - `PascalCase.tsx` for components/screens (`*Screen.tsx`, `*Shell.tsx`, `*Form.tsx`).
  - `kebab-case.ts` for hooks (`use-*.ts`), API clients (`*.client.ts`), mock handlers (`*.handler.ts`), contracts, configs, and utilities.
- **Reuse Existing Primitives**:
  - Links: `AppLink` (`@/components/shared/AppLink`) + constants from `@/config/routes` (`ROUTES`, `LEARNER_ROUTES`). Never hardcode route strings.
  - Async/Form UI: `LoadingState`, `ErrorState` (`@/components/shared/QueryState`), `FormErrorAlert`, `SubmitButton`, `toast` from `sonner`.
  - Forms (**Preferred: TanStack Form**): Use `@tanstack/react-form` (`useForm` + `<form.Field>`) with native Zod v4 Standard Schema validation (`validators: { onSubmit: schema }`), `getFieldDisplayError` (`@/features/auth/lib/form-errors`), TanStack Query mutations, shadcn/ui `Field`/`FieldGroup`/`FieldError` (`@/components/ui/field`), shared Zod validators (`emailSchema`, `strongPasswordSchema`, `fullNameSchema`, `optionalPhoneSchema`, `otpCodeSchema` from `@/lib/validation`), and `<form noValidate>`. Legacy non-auth learner forms still use React Hook Form — migrate only when touching those modules.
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
  - Dynamic routes (`[slug]`, `[missionId]`, `[chapterId]`, `[skillId]`, `[role]`) MUST resolve `await params` inside an `async` child Server Component wrapped in `<Suspense fallback={<LoadingState ... />}>`. Under `cacheComponents: true`, omit `generateStaticParams()` on runtime UUID routes (authenticated learner routes) so params resolve dynamically inside `<Suspense>`, or return at least one non-empty entry (or a `__placeholder__` param guarded with `notFound()`) on prerendered public routes — never return `[]` from `generateStaticParams()`.
  - Any Client Component calling `useSearchParams()` (including `RequireAuth`, `GuestOnly`, auth screens, settings, checkout payment/status) MUST be wrapped in `<Suspense>`.
  - Do not call `new Date()` directly in prerendered static shells; use the `CopyrightYear.tsx` (`useSyncExternalStore`) pattern for client-current time.
  - When connecting live backend reads on the server, place `cookies()` / `/api/v1/auth/me` calls inside `src/server/dal.ts` behind `<Suspense>` using React `cache()` or `"use cache: private"`.

---

## 7. API Integration, Mock Isolation, Auth & State

- **API Mode (`src/config/env.ts`)**: All implemented public & learner modules (Auth, Career Tracks, Pricing, Enrollment, Profile, CV, Journey, Diagnostics, Subscription/Payments, Batches, Weekly Sprint, Career Quest, Skill Map, Readiness, Score Ledger, Achievements & Career Road) route exclusively through `httpRequest<T>` / `httpRequestPaginated<T>` (`src/api/http-client.ts`) against `NEXT_PUBLIC_API_URL` (server DAL supports `API_INTERNAL_URL` override via `getServerApiBaseUrl()`) with `credentials: "include"`.
- **Client Contract & Centralized Refresh**: Every client in `src/api/clients/**` returns unwrapped `Promise<T>` and throws `ServiceError` on failure. `src/api/http-client.ts` deduplicates concurrent `401` refresh attempts (`TOKEN_EXPIRED`, `UNAUTHENTICATED`, `INVALID_TOKEN`) through a single in-flight `POST /api/v1/auth/refresh-token` promise (preventing OWASP refresh-token reuse detection), retries once, never refreshes on credential errors (`INVALID_CREDENTIALS`, `INVALID_CURRENT_PASSWORD`), and invokes registered session-expiry cleanup on terminal refresh failure.
- **Session Storage Rules**:
  - **Never store authentication credentials or JWTs in browser storage.** `accessToken` and `refreshToken` live solely in backend-managed `HttpOnly` cookies; `src/api/auth-session-store.ts` holds only an in-memory `Session | null` + `BroadcastChannel("pathvani-auth-sync")` cross-tab sign-out signals.
- **Demo Accounts & Dev Gating**:
  - Local-dev-only **Demo Accounts** (`src/server/demo-accounts.ts`, `POST /api/auth/demo-login`) authenticate the 4 real backend-seeded accounts (`admin@pathvani.local`, `learner@pathvani.local`, `mentor@pathvani.local`, `recruiter@pathvani-partner.local`) using server-only `DEMO_*_PASSWORD` env vars when `NODE_ENV !== "production"` and `ENABLE_DEMO_ACCOUNTS === "true"`. Never expose demo passwords via `NEXT_PUBLIC_*` or commit them.
  - Gate `/dev/scenarios` with `env.enableDevTools` (enforced in both `src/proxy.ts` and `src/app/dev/layout.tsx`).
- **Authentication**:
  - Root `AuthSessionProvider` (`src/app/providers.tsx` / `src/features/auth/components/AuthSessionContext.tsx`) owns the single TanStack Query session bootstrap (`["auth", "session"]` -> `GET /api/v1/auth/me`) and hydrates server-verified sessions via `AuthSessionHydrator`. Components read `{ session, user, isAuthenticated, isHydrated }` via `useSession()`.
  - **Defense in Depth**: `src/proxy.ts` performs fast optimistic cookie checks (`accessToken` or `refreshToken`, zero API calls) and `/dev/*` gating. `src/server/dal.ts` (`verifyServerAuth`, `getServerSession`, `requireServerSession`, `requireServerRole`) and `ServerProtectedGate` (`src/server/auth-gate.tsx`, wrapped in `<Suspense>` inside `(protected)` and role layouts) enforce authoritative backend verification, `mustChangePassword`, and RBAC on the server without calling `/refresh-token` from Server Components (returning `{ status: "needs_refresh" }` when only `refreshToken` is present so the browser performs cookie rotation safely). Client guards in `src/app/guards.tsx` synchronize client transitions and post-refresh rendering.
  - Always route logout through `useLogout()` (single device, `POST /api/v1/auth/logout`) or `useLogoutAll()` (all devices, `POST /api/v1/auth/logout-all`), which clear `["auth", "session"]`, `["learner"]`, `["mentor"]`, `["admin"]`, and `["recruiter"]` query caches via `clearAuthAndWorkspaceCaches`.
- **State Management**:
  - TanStack Query (`src/app/providers.tsx`: `staleTime: 5m`, `refetchOnWindowFocus: false`, `retry: 1`, mutation `retry: false`) owns all async state. No Redux/Zustand.
  - **Account Isolation**: Scope all learner query keys by `learnerId` via `learnerKeys` + `useLearnerId()` (`src/features/learner/shared/hooks/use-learner-queries.ts`). Invalidate `learnerKeys.all(learnerId)` after cross-cutting mutations.
  - Use local React state + `useDebouncedCallback` (auto-flushes on unmount) for autosaved drafts (diagnostics, mission player).

---

## 8. Security, Performance, Accessibility & Error Handling

- **Security**:
  - Validate all post-auth `redirect` query params with `getSafeRedirect` / `resolveAuthRedirect` (`@/config/routes`) to prevent open redirects and auth loops.
  - Validate CV uploads via shared `validateCvFile` (`src/lib/cv-validation.ts`: PDF/DOCX, `<= 5 MB`, non-empty).
  - Never leak credentials/OTPs, never execute submitted code in client evaluation, and never bypass payment verification.
- **Performance**: Keep `"use client"` boundaries tight, use `next/image` and `AppLink` (preserves partial prefetching), and debounce draft saves with `useDebouncedCallback`.
- **Accessibility**: Maintain Biome a11y checks (`useValidAriaRole: error`), preserve global `:focus-visible` and `prefers-reduced-motion` rules, render `<main id="main">`, include `aria-label` on nav landmarks and icon buttons, `aria-current="page"` on active links, `aria-invalid`/`aria-describedby` on form errors, `role="status"` + `aria-live="polite"` on loading/status states, `role="alert"` on errors, and `aria-hidden="true"` on decorative icons.
- **Error Handling**:
  - Extract user-facing messages with `getErrorMessage(error)`, machine codes with `getErrorCode(error)`, HTTP status with `getErrorStatus(error)`, and field validation maps with `getFieldErrors(error)` (`@/api/errors`). `httpRequest` and `unwrapEnvelope` preserve backend `error.details` (`[{ path, message }]` / `[{ field, message }]`) into both `ServiceError.details` (`Record<string, string>`) and `ServiceError.fieldErrors`.
  - Render `FormErrorAlert` for form errors, `ErrorState` with `onRetry` for failed queries, `sonner` toasts for transient actions, and `src/app/error.tsx` (`{ error, retry }`) for segment crashes.

---

## 9. Development Workflow, Verification & Common Pitfalls

### Verification Commands (Run Before Finishing Changes)
```bash
npm run check       # Biome lint + format + import organization on ./src (or npm run check:fix)
npm run typecheck   # tsc --noEmit
npm test            # Node v24+ native TS test runner via scripts/ts-alias-loader.mjs
npm run build       # Full Next.js production build (catches cacheComponents / Suspense errors)
```
- `npm test` runs `src/api/__tests__/auth-integration.test.ts`, `src/api/__tests__/tracks-pricing-enrollment.test.ts`, `src/api/__tests__/learner-profile-cv-diagnostic-subscription.test.ts`, `src/api/__tests__/payments-batch-sprint-integration.test.ts`, `src/api/__tests__/diagnostic-results-unified.test.ts`, `src/api/__tests__/career-quest-skill-map-integration.test.ts`, `src/api/__tests__/learner-dashboard-selectors.test.ts`, `src/api/__tests__/interviews-and-skill-progress-integration.test.ts`, `src/api/__tests__/admin-dashboard-data.test.ts`, `src/api/__tests__/mentor-dashboard-integration.test.ts`, and `src/api/__tests__/settings-avatar-integration.test.ts`. When adding new test files, update the `test` script in `package.json`.

### Common Pitfalls
- Importing `@/mocks/*` in features/components/pages (blocked by Biome `noRestrictedImports`).
- Calling `/api/v1/auth/refresh-token` from Server Components or Proxy (RSC cannot forward rotated `Set-Cookie` headers to the browser and would trigger OWASP refresh-token reuse detection).
- Storing JWTs, passwords, or HTTP sessions in `localStorage`/`sessionStorage` (use backend `HttpOnly` cookies + in-memory `httpSessionStore` only).
- Omitting `<Suspense>` around `useSearchParams()`, async `params`, or `ServerProtectedGate` / `cookies()` (fails build under `cacheComponents: true`).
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
  1. Graduate a planned module/workspace (e.g., Enrollment, Diagnostics, Payments, Sprint, Interviews, AI Coach, Mentor/Admin/Recruiter) to live backend integration.
  2. Switch curriculum skill IDs from frontend slugs to backend UUIDs.
  3. Migrate additional form groups from React Hook Form to TanStack Form, or add new architectural layers, shells, test suites, or Next.js/Biome conventions.

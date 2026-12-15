# Pathvani Frontend

Next.js (App Router) frontend foundation for Pathvani.

## Stack

- Next.js (App Router + Turbopack)
- React & TypeScript (strict mode)
- Tailwind CSS v4
- shadcn/ui (Lyra style, Radix UI primitives, Lucide icons)
- TanStack Query
- React Hook Form, Zod, and `@hookform/resolvers`
- Recharts
- Geist Sans & Geist Mono (`next/font`)
- Biome (linting, formatting & import organization)

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint:check
npm run lint:fix
npm run format:check
npm run format:fix
npm run check
npm run typecheck
npm test
```

## Phase 03 Architecture Notes (Subscription, Payments, Batches & Sprint)

- **Centralized Prototype Configuration (`src/lib/learner-config.ts`)**: Plan price (`299900` poisha / ৳2,999 illustrative BDT), 90-day duration, 3-interview refund cutoff, default Batch capacity (`60`), versioned pause allowances (`2` self-declared rest days/week, `14` exam days/pass, `7` holiday days/pass, admin approval above `7` consecutive days), and scoring thresholds are defined in one module aligned with backend `DEFAULT_CONFIGURATION_PAYLOADS` and shared across `/pricing`, Checkout, Account, and Sprint.
- **Focused Checkout vs Workspace Layouts**: Checkout (`/learner/checkout`, `/learner/checkout/payment`, `/learner/checkout/status`) runs under `CheckoutLayout` without the dashboard sidebar. Account (`/learner/account`, `/learner/account/payments`, `/learner/account/batch`) and Sprint (`/learner/sprint`, `/learner/sprint/schedule`, `/learner/sprint/pauses`) run inside `LearnerLayout` with drawer-based mobile navigation.
- **Verification-Gated Pass Activation & Idempotency**: Redirecting from the sandbox payment screen never activates paid access. Only `paymentService.verifyPayment` settles a payment, activates `paid_pass`, and invokes `batchStore.placeEnrollmentInOpenBatch` (capacity-respecting placement with automatic Batch creation fallback). Repeated verification calls are idempotent and prevent duplicate transactions, activations, or Batch memberships.
- **Asia/Dhaka Weekly Sprint & Pause Rules (`src/lib/dhaka-date.ts`, `src/services/learner/sprint-engine.ts`)**: All Sprint weeks follow Monday–Sunday boundaries in `Asia/Dhaka` (UTC+6). Deterministic planning draws from Career Track curriculum, Skill-Gap Report weak skills/concepts, and learner schedule preferences while preserving completed tasks, historical weeks, mandatory checkpoints, and approved pauses. Extended pause requests always start as `open` (Pending) and never receive Consistency exclusion or freshness-decay suspension until approved; pauses never extend 3-Month Pass expiry.
- **Service-Layer Separation & Prototype Persistence**: All mock services (`payment-service.ts`, `sprint-service.ts`, `batch-store.ts`, `learner-service.ts`) return REST-shaped envelopes (`ApiResponse<T>`) isolated per learner account in `mockPersistence`, coordinated via TanStack Query keys under `learnerKeys.all(learnerId)`. Development-only scenario switching lives at `/dev/scenarios`.

## Phase 04 Architecture Notes (Career Quest, Skill Map, Readiness Score & Achievements)

- **Unified Quest Mission Engine & Layout Split**: One shared mission player (`src/features/career-quest/components/QuestMissionPlayer.tsx`) drives Regular Quest Missions, Chapter Checkpoints, Batch-scoped Daily Quests (Asia/Dhaka dates), and Targeted Review sessions across the five stages (`Brief -> Discover -> Challenge -> Feedback -> Summary`). `/learner/career-quest/missions/[missionId]` sits outside the `(workspace)` route group for a distraction-free layout without the dashboard sidebar, while overview, skill/chapter pathways, review queue, Skill Map, Readiness Score, Score Ledger, and Achievements reuse `LearnerLayout`.
- **Role Knowledge Pack Content & Provisional Backend Contracts**: Mission definitions and rubrics live outside UI components under `src/data/mocks/career-quest/` (`rkp_frontend_v1`, `rkp_backend_v1`) preserving `packId`, `version`, `scoringGuideRef`, weights, `isMustHave`, and `isCheckpointRequired`. Backend Stage 5 (`src/modules/scoring/`) and Stage 8 (`src/modules/sprint/`) contracts are mirrored directly (`readiness`, `ledger`, `progress`, `activity`), while Stage 9 Career Quest endpoints (`src/modules/quest-mission/`) remain pending in the backend and are modeled as isolated provisional mock contracts aligned with Drizzle `quest_missions` and `mission_attempts` columns. **Curriculum ID discrepancy**: backend `career-tracks.seed.ts` seeds 7 Frontend and 6 Backend UUID skill nodes, whereas frontend Phases 02–03 (`src/data/mocks/career-tracks.ts`, `assessments.ts`) use 4 semantic skill slugs per track; Phase 04 retains the frontend skill slugs so Diagnostic, Skill-Gap Report, Sprint, Career Quest, and Skill Map stay synchronized until live backend integration maps UUIDs.
- **Deterministic Evaluation, Assistance Tracking & Idempotent Completion**: `src/services/learner/mission-evaluator.ts` provides a clearly labeled simulated prototype evaluator (`isPrototypeSimulated: true`) that checks concept criteria in natural alternative wording without executing submitted code. `NeedHelpSheet` tracks `usedHint`, `usedWorkedExample`, `usedReview`, and `usedSimplerPractice`; assisted attempts mark `isIndependent: false` / `isScoringEligible: false` and never establish Mastery, while scoring-critical Chapter Checkpoints reject mid-attempt hints/examples (`ASSISTANCE_RESTRICTED_FOR_CHECKPOINT`). Submissions are idempotent (`attemptId` + `idempotencyKey`), never erase prior progress/XP/achievements on failure, enforce repeat and daily XP caps (`300 XP/day`, `10 XP/repeat`, one Daily Quest XP award per Asia/Dhaka date), and synchronize Sprint task completion, active days, Streak, Review Queue spaced-repetition schedules, Skill Map, Readiness Score, and Achievements atomically.
- **Dynamic Scoring Configuration & Append-Only Score Ledger (`src/services/learner/scoring-engine.ts`)**: Supports both `pre_peer_60_0_40` (default before Peer Mock Interviews launch: Practice 60 / Peer 0 / Mentor 40) and `full_45_15_40` (Practice 45 / Peer 15 / Mentor 40), switchable in `/dev/scenarios`. Practice combines Mastery (75%, best-3-of-last-5 with 21-day grace, 1%/day decay, 80% floor, pause/expiry suspension) and Consistency (25%, 28-day window, 14-day half-life). Pre-Mentor Score is presented out of 60 until 3 qualifying Mentor Scorecards exist, and eligibility gates evaluate unrounded floating-point values before 2-decimal display rounding. Score Ledger records are strictly append-only (`scorecard_correction` rows supersede earlier rows without mutation).
- **Regression Verification**: `npm test` runs Node v24 built-in `node:test` suites (`src/services/learner/__tests__/phase4-regression.test.ts` via `scripts/ts-alias-loader.mjs`) covering scoring configurations, unrounded gate precision, freshness pause/expiry suspension, draft/assistance/checkpoint preservation, idempotent completion & XP caps, Sprint/Review/Skill Map sync, access control, and cross-account isolation.

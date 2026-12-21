# Pathvani Frontend-to-Backend Integration Audit & Task List

> **Scope:** Career Track Discovery (`01`) through Weekly Sprint Management & Rollover (`29`).  
> **Excluded:** Authentication (already integrated) and Career Quest / subsequent modules.  
> **Backend Reference:** `C:\Projects\pathvani-university-se-lab-project\pathvani-backend`  
> **Status:** Tasks `01`–`18` **Completed**; Task `19` **Partially Verified** (static checks, 43/43 tests, production build, and live backend API + Next.js SSR E2E passed; interactive Chrome browser E2E — including clicking "Success" in SSLCommerz Sandbox's hosted checkout page — blocked by unavailable Chrome `DevToolsActivePort`).

---

## Integration Completion & Verification Summary

- **Integrated (Live HTTP — Zero Mock Fallback):** All 29 in-scope API groups (`01`–`29`) across `careerTrackClient`, `pricingClient`, `enrollmentClient`, `learnerJourneyClient`, `diagnosticClient`, `paymentClient`, and `sprintClient`. `NEXT_PUBLIC_API_MODE` now defaults to `"http"` in `src/config/env.ts` and `.env.example`.
- **Removed Obsolete In-Scope Mocks & Simulation Logic:** Deleted 17 obsolete mock files/directories covering Career Tracks, Pricing, Diagnostics, Payments/Batches, and Sprint (`src/mocks/data/{career-tracks,career-track-assessments,career-track-selection,pricing,batches,sprint-example-fixture}.ts`, `src/mocks/data/diagnostics/*`, `src/mocks/engines/{report-generator,sprint-engine}.ts`, `src/mocks/handlers/{career-track,pricing}.handler.ts`, `src/mocks/handlers/learner/{enrollment,journey,diagnostic,payment,sprint}.handler.ts`, `src/mocks/stores/batch-store.ts`, `src/mocks/seeders/sprint-scenario-seeder.ts`, `src/mocks/__tests__/{sslcommerz-subscription,sprint-workflow}.test.ts`), removed `useSimulatedUpload`, `simulateGatewayHandoff`, artificial `sleep()`/`wait(340)` timers, hardcoded BDT 1,499/benefit/deliverable constants, and in-scope `/dev/scenarios` simulation controls.
- **Preserved Intentional Deferred Mocks:** Career Quest (`career-quest.client.ts`, `career-quest.handler.ts`, `src/mocks/data/career-quest/*`, `mission-evaluator.ts`, `review-queue-engine.ts`) and Scoring (`scoring.client.ts`, `scoring.handler.ts`, `scoring-engine.ts`, `phase4-scenario-seeder.ts`, `scenario-builder.ts`, `learner-store.ts`, `persistence.ts`, `phase4-regression.test.ts`, and Phase 04 controls in `/dev/scenarios`).
- **Static Checks & Automated Tests:** `npm run typecheck` (0 errors), `npm test` (43/43 tests across 22 suites, including `payments-batch-sprint-integration.test.ts`), `npm run lint` (0 errors across all 372 files in `./src`), Biome check on all modified/created files (0 errors), `npm run build` (104/104 routes built cleanly with `cacheComponents: true`). Pre-existing CRLF line-ending differences remain only on untouched repository files under `npm run check`.
- **Live Verification Against Local Backend (`pathvani-backend` + PostgreSQL + Redis + SSLCommerz Sandbox + Next.js SSR):**
  - **Passed live:** Public Career Tracks list/search/detail/404; dynamic Pricing (`GET /api/v1/payments/plans`, BDT 2,999.00); secondary enrollment create/track switch/409 `CAREER_TRACK_LOCKED`/409 `ENROLLMENT_ALREADY_EXISTS`; intake profile draft & submit; real multipart PDF CV upload/get/delete; `PATCH /api/v1/users/me`; Learner Journey, Career Track Overview, Diagnostic status/analysis/3-tab results & free quota check; Free-tier gates (`null` Batch, `403 PAID_PASS_REQUIRED`); Pending payment idempotency, `409 PENDING_PAYMENT_EXISTS`, `risk_hold` (`under_review`), `409 PAYMENT_UNDER_RISK_REVIEW` & Admin rejection; real SSLCommerz Sandbox checkout session creation (`https://sandbox.sslcommerz.com/EasyCheckOut/...`), live SSLCommerz Transaction Query pending check, and SSLCommerz cancel callback redirect (`302` -> `/learner/subscription?...`); post-payment unlock via backend `manual_sandbox` (idempotent verify replay, `409 ACTIVE_PASS_ALREADY_EXISTS`, Payment History pagination, Receipt Detail, Refund Request + `409 REFUND_REQUEST_ALREADY_PENDING` + Admin reject, automatic Batch `AUTO-BACKENDDEVEL-202612-6EA009`); Sprint Setup Preferences (`GET`/`PUT`), Generation & Recovery (`latest`/`byId`), Weekly Sprint & Days lookup, `409 ACTIVITY_MODULE_NOT_AVAILABLE` + `diagnostic_review` logging, Schedule Editing (`next_week` pending + `rest_of_week` rebalance), Pauses (`rest` DELETE, scheduled exam cancel, extended pause pending+cancel, Admin approve + early resumption, `passExpiresAt` unchanged), Admin Weekly Rollover (`Week 1` & `Week 2` navigation with pending next-week schedule applied), active `sync-expiry`, Logout -> Admin account switch -> Re-login persistence, and live Next.js App Router SSR (`200 OK` across 5 public + 9 authenticated learner routes; `307` unauthenticated redirect to `/login`).
  - **Unverified live (honestly reported):** (1) Clicking "Success" inside SSLCommerz Sandbox's interactive hosted checkout UI page in Chrome and observing browser callback redirect/hydration end-to-end (Chrome remote debugging `DevToolsActivePort` unavailable in environment); (2) Fresh live Diagnostic Start/Autosave/Submit/AI-Analysis-Retry on a brand-new learner account (seeded learner already had completed diagnostic; registering a brand-new email requires SMTP inbox OTP verification); (3) Live expired-pass transition state on an expired DB enrollment (covered by unit/contract tests; live test verified active-pass `sync-expiry` no-op).

---

## Original Audit Findings (Resolved for Scope `01`–`29`)

- **Already Dynamically Integrated:** Authentication only (`src/api/clients/auth.client.ts`, `src/api/http-client.ts`, `src/server/dal.ts`, `src/proxy.ts`).
- **Requiring API Integration:** All 29 audited API groups (`01`–`29`). `NEXT_PUBLIC_API_MODE` defaults to `"mock"` in `src/config/env.ts`, and all non-auth clients route to mock handlers or mismatched placeholder HTTP paths.
- **Mock, Hardcoded & Simulated Functionality to Remove (Scope `01`–`29`):**
  - **Mock files:** `src/mocks/data/{career-tracks,career-track-assessments,career-track-selection,pricing,batches,sprint-example-fixture}.ts`, `src/mocks/data/diagnostics/*`, `src/mocks/engines/{report-generator,sprint-engine}.ts`, `src/mocks/handlers/{career-track,pricing}.handler.ts`, `src/mocks/handlers/learner/{enrollment,journey,diagnostic,payment,sprint}.handler.ts`, `src/mocks/stores/batch-store.ts`, `src/mocks/seeders/sprint-scenario-seeder.ts`, and in-scope entries in `src/mocks/config/policy-defaults.ts` (preserve Career Quest/Scoring mock files until those deferred modules integrate).
  - **Simulated UI flows & hardcoded business data:** `src/features/learner/onboarding/hooks/use-simulated-upload.ts`, `paymentClient.simulateGatewayHandoff`, `sleep()` analysis timers in `AssessmentPlayerScreen.tsx`, `wait(340)` generation timers in `SprintPlannerScreen.tsx`, hardcoded `BEFORE_YOU_BEGIN_ITEMS` / `diagnosticPolicy`, `DELIVERABLES`, `PASS_INCLUDED_BENEFITS`, BDT 1,499 mock pricing, and prototype-only notices in Payment History / Refund / Checkout screens.
- **API Contract Mismatches & Missing Backend Capabilities:**
  - **Missing backend endpoint:** `GET /api/v1/pricing` does not exist; use public `GET /api/v1/payments/plans` for dynamic 3-Month Pass pricing/terms/benefits and keep static marketing comparison/FAQ copy in frontend config.
  - **Missing `:enrollmentId` & wrong paths/methods:** Backend learner routes require `:enrollmentId` (`/enrollments/:id/...`, `/diagnose/enrollments/:enrollmentId/...`, `/payments/enrollments/:enrollmentId/...`, `/batches/enrollments/:enrollmentId`, `/sprints/enrollments/:enrollmentId/...`); frontend HTTP branches use wrong prefixes (`/diagnostics/*`, `/subscriptions/me`, `/learner/profile`, `/learner/preferences`, `/sprints/pauses/self`, `/sprints/pauses/extended`, `PUT /sprints/schedule`, `POST/DELETE /enrollments/cv`).
  - **Transport & strict schema mismatches:** `src/api/http-client.ts` lacks `FormData` upload support (`POST .../cv` requires `multipart/form-data` field `cv`). Backend Zod `.strict()` schemas reject unknown keys (`validationToken`/`paymentChannel` on `/verify`, `{ pauseId }` in `/pauses/resume` body, mock-only fields on Sprint generate/schedule/activity).
  - **Payload/enum mismatches:** Career Track detail returns `skillTree` + `technicalSkills: string[]` + error `CAREER_TRACK_NOT_FOUND` (not `not_found`), list lacks top-level `skills[]` (crashes `DashboardRightRail.tsx`), and default icon `"code"` is missing from `TRACK_ICONS`; Diagnostic returns `options: string[]`, attempt statuses `in_progress | submitted | evaluated`, stages `diagnostic_processing | diagnostic_failed`, async `submit` (`202`), and `MappedDiagnosticReport` shape; Payment returns paginated `data[] + meta`, `{ batch }` wrapper on `/batches/*`, and `outcome: "under_review"` / `riskReviewRequired` (`risk_hold`) with callback redirect to `/learner/subscription?paymentId=...&callbackStatus=...`; Sprint returns nullable `whyThisSprint`, `past_unenrolled` day state, `diagnostic_review` task type, `canCancel` (vs `canResumeEarly`), and `"holiday"` extended-pause category.
  - **Overview composition gap:** Backend `GET /api/v1/learner/journey` omits mock `progress: LearnerProgress` and full `EnrollmentSubscriptionStatus`; Overview/Subscription screens must fetch `/payments/enrollments/:enrollmentId/subscription` and `/sprints/enrollments/:enrollmentId/current` directly.

---

## Dependency-Ordered Implementation Task List

1. **[DONE] Extend HTTP Transport for Multipart Uploads & Enrollment-Scoped Queries**
   - Add `FormData` body handling (skipping `JSON.stringify` and JSON `Content-Type`) in `httpRequest`, expose pagination metadata extraction via `httpRequestWithMeta`, and standardize active `enrollmentId` derivation/query keys for learner hooks.
   - **Frontend:** `src/api/http-client.ts`, `src/features/learner/shared/hooks/use-learner-queries.ts`, `src/features/learner/shared/hooks/use-learner-mutations.ts`
   - **Backend:** Envelope contract `{ success, message, data, meta?, error? }` across `/api/v1/*`

2. **[DONE] Integrate Career Track Discovery, Search & Detail (Group 01)**
   - Map paginated list/search (`?selectableOnly=true&requireQuery=true` in onboarding search) and detail responses (`careerTrack`, `skillTree` → `curriculum`, `technicalSkills: string[]`, fallback `"code"` icon in `TRACK_ICONS`), handle `CAREER_TRACK_NOT_FOUND`, and replace mock `getStaticSlugs`/`getMetaTitle`.
   - **Frontend:** `src/api/clients/career-track.client.ts`, `src/api/contracts/career-track.ts`, `src/features/career-tracks/lib/icons.ts`, `src/features/career-tracks/screens/CareerTrackDetailScreen.tsx`, `src/app/(public)/career-tracks/[slug]/page.tsx`, `src/features/learner/onboarding/components/CareerTrackSearchStep.tsx`
   - **Backend:** `GET /api/v1/career-tracks`, `GET /api/v1/career-tracks/:id`

3. **[DONE] Integrate Public Pricing With Backend Subscription Plan Config (Group 16 Public Surface)**
   - Replace non-existent `GET /api/v1/pricing` with `GET /api/v1/payments/plans` to hydrate live 3-Month Pass BDT price, duration, benefits, and policy disclosures alongside static comparison/FAQ copy on `/` and `/pricing`.
   - **Frontend:** `src/api/clients/pricing.client.ts`, `src/api/contracts/pricing.ts`, `src/features/pricing/screens/PricingScreen.tsx`, `src/features/marketing/components/PricingPreviewSection.tsx`
   - **Backend:** `GET /api/v1/payments/plans`

4. **[DONE] Integrate Career Track Selection & Enrollment Creation/Switching (Group 02)**
   - Wire initial selection to `POST /api/v1/enrollments` (`{ careerTrackSlug }`), pre-diagnostic track switching to `PATCH /api/v1/enrollments/:id/career-track`, and active enrollment resolution from `GET /api/v1/enrollments/me` (`EnrichedEnrollment[]`), handling `409 CAREER_TRACK_LOCKED`.
   - **Frontend:** `src/api/clients/learner/enrollment.client.ts`, `src/api/contracts/learner/enrollment.ts`, `src/features/learner/onboarding/components/CareerTrackOnboardingFlow.tsx`, `src/features/learner/onboarding/components/CareerTrackSearchStep.tsx`
   - **Backend:** `POST /api/v1/enrollments`, `PATCH /api/v1/enrollments/:id/career-track`, `GET /api/v1/enrollments/me`, `GET /api/v1/enrollments/:id`

5. **[DONE] Integrate Candidate Profile, Draft Autosave & Learner Settings (Group 03)**
   - Connect debounced draft saving to `PATCH /api/v1/enrollments/:id/intake-profile/draft`, onboarding completion to `PUT /api/v1/enrollments/:id/intake-profile`, settings preferences to `PATCH /api/v1/enrollments/:id/intake-profile`, and account profile edits to `PATCH /api/v1/users/me` using strict-schema payloads.
   - **Frontend:** `src/api/clients/learner/enrollment.client.ts`, `src/api/clients/learner/journey.client.ts`, `src/features/learner/onboarding/components/CandidateProfileStep.tsx`, `src/features/learner/settings/components/ProfileSettingsForm.tsx`, `src/features/learner/settings/components/PreferencesSettingsForm.tsx`
   - **Backend:** `PATCH /api/v1/enrollments/:id/intake-profile/draft`, `PUT /api/v1/enrollments/:id/intake-profile`, `PATCH /api/v1/enrollments/:id/intake-profile`, `PATCH /api/v1/users/me`

6. **[DONE] Integrate Real Multipart CV Upload, Metadata & Deletion (Group 04)**
   - Retain the real browser `File` object, upload via `FormData` (`cv` field) to `POST /api/v1/diagnose/enrollments/:enrollmentId/cv`, wire `GET`/`DELETE` CV endpoints, surface expired-CV re-upload prompts (`cvExpired`), and remove `useSimulatedUpload`.
   - **Frontend:** `src/api/clients/learner/enrollment.client.ts`, `src/api/clients/learner/diagnostic.client.ts`, `src/features/learner/onboarding/components/CvUploadStep.tsx`, `src/lib/cv-validation.ts`
   - **Backend:** `POST /api/v1/diagnose/enrollments/:enrollmentId/cv`, `GET /api/v1/diagnose/enrollments/:enrollmentId/cv`, `DELETE /api/v1/diagnose/enrollments/:enrollmentId/cv`

7. **[DONE] Integrate Learner Journey, Overview & My Career Track Overview / Completed State (Groups 05 & 15)**
   - Wire `GET /api/v1/learner/journey` and `GET /api/v1/enrollments/:enrollmentId/career-track-overview`; add `diagnostic_processing`/`diagnostic_failed` stages; render server `assessmentCoverage`, `expectedOutcomes`, `diagnosticSummary`, and all 6 `nextPreparationAction` states; fix `DashboardRightRail` missing `track.skills` and hydrate `PaidLearnerOverview` from live Sprint data.
   - **Frontend:** `src/api/clients/learner/journey.client.ts`, `src/api/contracts/learner/learner.ts`, `src/lib/learner-stage.ts`, `src/features/career-tracks/screens/MyCareerTrackScreen.tsx`, `src/features/career-tracks/components/SkillTestCompletedSection.tsx`, `src/features/learner/overview/screens/LearnerOverviewScreen.tsx`, `src/features/learner/overview/components/DashboardRightRail.tsx`, `src/features/learner/shared/LearnerShell.tsx`
   - **Backend:** `GET /api/v1/learner/journey`, `GET /api/v1/enrollments/:enrollmentId/career-track-overview`

8. **[DONE] Integrate Skill Test Instructions, Start/Resume, Autosave, Flag/Skip & Final Review (Groups 06–10)**
   - Point `diagnosticClient` to `/api/v1/diagnose/enrollments/:enrollmentId/*`, map `options: string[]` and `in_progress`/`evaluated` statuses, render server `instructions`/`entitlement`, send `currentStage` + `expectedVersion` (handling `409 ATTEMPT_VERSION_CONFLICT`), load `GET .../review`, and send `confirmFinalSubmission: true` on `POST .../submit`.
   - **Frontend:** `src/api/clients/learner/diagnostic.client.ts`, `src/api/contracts/learner/diagnostic.ts`, `src/api/contracts/assessment.ts`, `src/features/learner/diagnose/screens/DiagnoseIntroScreen.tsx`, `src/features/assessment/screens/AssessmentPlayerScreen.tsx`, `src/features/assessment/components/AssessmentReviewSummary.tsx`, `src/features/assessment/hooks/use-assessment-player.ts`
   - **Backend:** `GET /api/v1/diagnose/enrollments/:enrollmentId/status`, `GET .../session`, `POST .../start`, `PATCH .../draft`, `GET .../review`, `POST .../submit`

9. **[DONE] Integrate AI Diagnostic Analysis Polling, Retry & 3-Tab Diagnostic Results (Groups 11–14)**
   - Replace `sleep()` timers with real `GET .../analysis-status` polling (`answers_received` → `evaluating_responses` → `building_skill_map` → `completed | failed`), wire `POST .../retry-analysis` on failure states, and map live `GET .../report`, `GET .../skill-map`, and `GET .../priorities` payloads into all 3 tabs.
   - **Frontend:** `src/api/clients/learner/diagnostic.client.ts`, `src/api/contracts/learner/diagnostic.ts`, `src/features/assessment/screens/AssessmentPlayerScreen.tsx`, `src/features/assessment/components/AssessmentAnalysisScreen.tsx`, `src/features/learner/diagnose/screens/SkillGapReportScreen.tsx`, `src/features/learner/diagnose/components/SkillGapReportTab.tsx`, `src/features/learner/diagnose/components/InitialSkillMapTab.tsx`, `src/features/learner/diagnose/components/PreparationPrioritiesTab.tsx`
   - **Backend:** `GET /api/v1/diagnose/enrollments/:enrollmentId/analysis-status`, `POST .../retry-analysis`, `GET .../report`, `GET .../skill-map`, `GET .../priorities`

10. **[DONE] Integrate Subscription Plans, Eligibility & Active/Expired Subscription Views (Groups 16 & 21)**
    - Connect `useSubscriptionStatus(enrollmentId)` to `GET /api/v1/payments/enrollments/:enrollmentId/subscription` inside `SubscriptionScreen`, render backend `plan.benefits`, `activePlanOffer`, `preservedOnExpiry`, and `canRepurchasePass`, and remove hardcoded `PASS_INCLUDED_BENEFITS`.
    - **Frontend:** `src/api/clients/learner/payment.client.ts`, `src/api/contracts/learner/subscription.ts`, `src/features/learner/subscription/hooks/use-subscription.ts`, `src/features/learner/subscription/screens/SubscriptionScreen.tsx`, `src/features/learner/subscription/components/SubscriptionSummaryView.tsx`, `src/features/learner/subscription/lib/subscription-selectors.ts`
    - **Backend:** `GET /api/v1/payments/plans`, `GET /api/v1/payments/enrollments/:enrollmentId/subscription`

11. **[DONE] Integrate SSLCommerz Hosted Checkout, Callback Verification, Pending Recovery & Risk Hold (Groups 17–19)**
    - Redirect browser to live `checkout.gatewayUrl` on `POST /api/v1/payments/checkout`, wrap `SubscriptionScreen` callback param handling (`paymentId`, `tranId`, `callbackStatus`) in `<Suspense>` to reconcile via `POST /api/v1/payments/:id/verify` (`{}` or `{ providerRef, valId }`), add `under_review`/`riskReviewRequired` UI state, and remove `simulateGatewayHandoff` and simulation copy.
    - **Frontend:** `src/api/clients/learner/payment.client.ts`, `src/features/learner/subscription/hooks/use-subscription.ts`, `src/features/learner/subscription/screens/SubscriptionScreen.tsx`, `src/features/learner/subscription/components/SslCommerzCheckoutView.tsx`, `src/features/learner/subscription/components/PaymentSuccessView.tsx`, `src/app/(protected)/(verified)/learner/(shell)/subscription/page.tsx`
    - **Backend:** `POST /api/v1/payments/checkout`, `GET/POST /api/v1/payments/sslcommerz/callback`, `POST /api/v1/payments/sslcommerz/ipn`, `POST /api/v1/payments/:id/verify`

12. **[DONE] Integrate Payment History, Receipts, Refund Requests & Automatic Batch View (Groups 19–20)**
    - Use `httpRequestWithMeta` for paginated `GET /api/v1/payments/me`, wire receipt drawer and refund submission to `GET /api/v1/payments/:id` & `POST /api/v1/payments/:id/refund-request` (removing prototype copy), and unwrap `{ batch }` from `GET /api/v1/batches/enrollments/:enrollmentId` (or `/me`) in `MyBatchScreen`.
    - **Frontend:** `src/api/clients/learner/payment.client.ts`, `src/features/learner/subscription/screens/PaymentHistoryScreen.tsx`, `src/features/learner/subscription/components/TransactionDetailDrawer.tsx`, `src/features/learner/subscription/components/RefundRequestSection.tsx`, `src/features/learner/subscription/screens/MyBatchScreen.tsx`
    - **Backend:** `GET /api/v1/payments/me`, `GET /api/v1/payments/:id`, `POST /api/v1/payments/:id/refund-request`, `GET /api/v1/batches/enrollments/:enrollmentId`, `GET /api/v1/batches/me`

13. **[DONE] Integrate Sprint Setup Preferences & Personalized Sprint Generation Recovery (Groups 22–23)**
    - Add `GET/PUT .../preferences` and `GET .../generations/latest` (`/:generationId`) to `sprintClient`, save preferences & trigger `POST .../generate` with strict payloads, replace `wait(340)` timers with persisted generation status/stage recovery, and handle `in_progress`/`processing`/`failed` diagnostic gates.
    - **Frontend:** `src/api/clients/learner/sprint.client.ts`, `src/api/contracts/learner/sprint.ts`, `src/features/learner/sprint/hooks/use-sprint.ts`, `src/features/learner/sprint/screens/SprintPlannerScreen.tsx`, `src/features/learner/sprint/components/SprintSetupView.tsx`, `src/features/learner/sprint/components/SprintGeneratingView.tsx`
    - **Backend:** `GET /api/v1/sprints/enrollments/:enrollmentId/preferences`, `PUT .../preferences`, `POST .../generate`, `GET .../generations/latest`, `GET .../generations/:generationId`

14. **[DONE] Integrate Weekly Sprint View, Daily Activities, Recommendations & Weekly Rollover Navigation (Groups 24, 25 & 29)**
    - Connect `GET .../current` (which executes lazy Monday `Asia/Dhaka` rollover fallback) and `GET .../weeks/:weekNumber` with week switcher controls from `availableWeekNumbers`; handle `past_unenrolled`, `diagnostic_review`, nullable `whyThisSprint`, `recommendedNextActivity`, and `destinationRef`; align `POST .../activity` strict payload and `409 ACTIVITY_MODULE_NOT_AVAILABLE`.
    - **Frontend:** `src/api/clients/learner/sprint.client.ts`, `src/api/contracts/learner/sprint.ts`, `src/features/learner/sprint/components/WeeklySprintView.tsx`, `src/features/learner/sprint/components/SprintWeekSchedule.tsx`, `src/features/learner/sprint/components/SprintActivityList.tsx`, `src/features/learner/sprint/lib/sprint-labels.ts`
    - **Backend:** `GET /api/v1/sprints/enrollments/:enrollmentId/current`, `GET .../weeks/:weekNumber`, `GET .../days`, `POST .../activity` *(plus automated `weekly-sprint-rollover.job.ts`)*

15. **[DONE] Integrate Schedule Editing, Workload Rebalancing & Pending Next-Week Changes (Group 26)**
    - Switch `updateSprintSchedule` from `PUT /api/v1/sprints/schedule` to `PATCH /api/v1/sprints/enrollments/:enrollmentId/schedule`, strip non-schema fields, and map backend `pendingNextWeekSchedule` and `ScheduleConflictDto[]` warnings without mutating confirmed interviews.
    - **Frontend:** `src/api/clients/learner/sprint.client.ts`, `src/api/contracts/learner/sprint.ts`, `src/features/learner/sprint/components/EditScheduleDialog.tsx`, `src/features/learner/sprint/components/WeeklySprintView.tsx`
    - **Backend:** `PATCH /api/v1/sprints/enrollments/:enrollmentId/schedule`

16. **[DONE] Integrate Preparation Pause, Extended Pause Approval & Early Resumption (Groups 27–28)**
    - Wire pause summary, self-pause (`POST .../pauses`, `DELETE .../pauses/:calendarDate`), extended pause (`POST/GET .../extended-pauses` sending `"holiday"` category for holiday breaks), and resume/cancel (`POST .../pauses/:pauseId/resume` & `/pauses/resume` with empty/note body); fix scheduled/pending cancel UI to check `canCancel`.
    - **Frontend:** `src/api/clients/learner/sprint.client.ts`, `src/features/learner/sprint/components/PausePreparationDialog.tsx`, `src/features/learner/sprint/components/WeeklySprintView.tsx`, `src/features/learner/sprint/lib/sprint-schedule.ts`
    - **Backend:** `GET /api/v1/sprints/enrollments/:enrollmentId/pauses/summary`, `POST .../pauses`, `DELETE .../pauses/:calendarDate`, `POST .../extended-pauses`, `GET .../extended-pauses`, `POST .../pauses/resume`, `POST .../pauses/:pauseId/resume`

17. **[DONE] Remove In-Scope Mock Data, Mock Services & Simulated Logic**
    - Switch `resolveApiMode` / `.env.example` default to `"http"`, delete mock data/handlers/engines/seeders/stores exclusively for groups `01`–`29` (plus `use-simulated-upload.ts` and mock `isMockMode` branches in integrated clients), remove in-scope simulation controls from `/dev/scenarios` (preserving deferred Career Quest/Scoring mocks), and update `AGENTS.md`.
    - **Frontend:** `.env.example`, `src/config/env.ts`, `src/api/clients/{career-track,pricing}.client.ts`, `src/api/clients/learner/{enrollment,journey,diagnostic,payment,sprint}.client.ts`, `src/mocks/**` (groups `01`–`29`), `src/app/dev/scenarios/dev-scenarios-view.tsx`, `AGENTS.md`
    - **Backend:** None

18. **[DONE] Add Frontend HTTP Contract & Integration Test Suites**
    - Add deterministic `node:test` suites verifying all client URLs/methods, strict payloads, DTO mappers, `FormData` CV upload, diagnostic analysis polling/retry, SSLCommerz callback/verify/`under_review` handling, batch unwrapping, and Sprint setup/generation/rebalance/pause/resume/rollover; replace obsolete mock-only test entries in `package.json`.
    - **Frontend:** `src/api/__tests__/` (new suites per domain), `package.json`, `src/mocks/__tests__/sslcommerz-subscription.test.ts`, `src/mocks/__tests__/sprint-workflow.test.ts`
    - **Backend:** Verified against `pathvani-backend/src/__tests__/*.test.ts` contracts

19. **[PARTIAL — Static Checks, Build & Live API/SSR E2E Passed; Interactive Browser E2E Pending Chrome DevTools] Run Final Static Checks, Production Build & Live End-to-End Verification**
    - Execute `npm run check`, `npm run typecheck`, `npm test`, and `npm run build` (confirming `cacheComponents: true` & `<Suspense>` compliance), then run a live browser E2E walkthrough against `pathvani-backend` covering Track Discovery → Enrollment → Profile Draft/Submit → CV Upload/Delete → Diagnostic Start/Autosave/Review/Submit/Analysis/Retry/Report → SSLCommerz Sandbox Checkout/Callback/Verify/History/Refund/Batch → Sprint Setup/Generate/Week Navigation/Schedule Edit/Pause/Resume/Rollover.
    - **Frontend:** Full app (`npm run check`, `npm run typecheck`, `npm test`, `npm run build`)
    - **Backend:** Live Express server + PostgreSQL + Redis + SSLCommerz Sandbox (`npm run dev`)

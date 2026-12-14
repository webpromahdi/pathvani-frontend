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
```

## Phase 03 Architecture Notes (Subscription, Payments, Batches & Sprint)

- **Centralized Prototype Configuration (`src/lib/learner-config.ts`)**: Plan price (`299900` poisha / ৳2,999 illustrative BDT), 90-day duration, 3-interview refund cutoff, default Batch capacity (`60`), versioned pause allowances (`2` self-declared rest days/week, `14` exam days/pass, `7` holiday days/pass, admin approval above `7` consecutive days), and scoring thresholds are defined in one module aligned with backend `DEFAULT_CONFIGURATION_PAYLOADS` and shared across `/pricing`, Checkout, Account, and Sprint.
- **Focused Checkout vs Workspace Layouts**: Checkout (`/learner/checkout`, `/learner/checkout/payment`, `/learner/checkout/status`) runs under `CheckoutLayout` without the dashboard sidebar. Account (`/learner/account`, `/learner/account/payments`, `/learner/account/batch`) and Sprint (`/learner/sprint`, `/learner/sprint/schedule`, `/learner/sprint/pauses`) run inside `LearnerLayout` with drawer-based mobile navigation.
- **Verification-Gated Pass Activation & Idempotency**: Redirecting from the sandbox payment screen never activates paid access. Only `paymentService.verifyPayment` settles a payment, activates `paid_pass`, and invokes `batchStore.placeEnrollmentInOpenBatch` (capacity-respecting placement with automatic Batch creation fallback). Repeated verification calls are idempotent and prevent duplicate transactions, activations, or Batch memberships.
- **Asia/Dhaka Weekly Sprint & Pause Rules (`src/lib/dhaka-date.ts`, `src/services/learner/sprint-engine.ts`)**: All Sprint weeks follow Monday–Sunday boundaries in `Asia/Dhaka` (UTC+6). Deterministic planning draws from Career Track curriculum, Skill-Gap Report weak skills/concepts, and learner schedule preferences while preserving completed tasks, historical weeks, mandatory checkpoints, and approved pauses. Extended pause requests always start as `open` (Pending) and never receive Consistency exclusion or freshness-decay suspension until approved; pauses never extend 3-Month Pass expiry.
- **Service-Layer Separation & Prototype Persistence**: All mock services (`payment-service.ts`, `sprint-service.ts`, `batch-store.ts`, `learner-service.ts`) return REST-shaped envelopes (`ApiResponse<T>`) isolated per learner account in `mockPersistence`, coordinated via TanStack Query keys under `learnerKeys.all(learnerId)`. Development-only scenario switching lives at `/dev/scenarios`.

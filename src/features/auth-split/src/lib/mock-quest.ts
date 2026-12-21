import type { QuestMissionItem } from "@/types/api";

export const MOCK_QUEST_MISSIONS: QuestMissionItem[] = [
  {
    id: "qm-daily-indexing",
    missionType: "daily_quest",
    difficulty: "intermediate",
    title: "Daily Quest: Composite Index Ordering in PostgreSQL",
    skillNodeName: "Relational Indexing & Query Plans",
    contentVersion: "1.2.0",
    maxXp: 50,
    questDate: "2026-12-19",
    content: {
      missionBrief:
        "Diagnose why a composite B-Tree index is skipped on a filtered pagination query and propose the optimal column order.",
      discoverStage: {
        definition:
          "A composite B-Tree index on (A, B) is ordered first by A, then by B within equal values of A.",
        keyPrinciples: [
          "Equality predicates (=) should generally precede range predicates (>, <, BETWEEN).",
          "Leading-column selectivity determines whether an Index Scan replaces a Sequential Scan.",
          "Include ORDER BY columns after equality filters when seeking top-N pagination.",
        ],
        terminology: ["B-Tree", "Leftmost Prefix", "Selectivity", "EXPLAIN ANALYZE"],
        example:
          "CREATE INDEX idx_orders_status_created ON orders (status, created_at DESC);",
        commonMisconceptions: [
          "Assuming (created_at, status) works equally well for WHERE status = 'open' ORDER BY created_at.",
        ],
        whenUsed: "High-volume filtered feeds and cursor-paginated endpoints.",
      },
      challenges: [
        {
          id: "ch-1",
          challengeType: "scenario_based",
          prompt:
            "Your query runs `WHERE user_id = $1 AND created_at >= $2 ORDER BY created_at DESC`. Should the composite index be `(user_id, created_at DESC)` or `(created_at DESC, user_id)`? Explain why.",
          hint: "Think about which column uses an equality filter (=) versus a range filter (>=).",
          workedExample:
            "Place `user_id` first because equality narrows the B-Tree to a single user's contiguous slice, where `created_at DESC` is already sorted.",
          retryVariantPrompt:
            "Now suppose the query adds `AND status = 'active'`. Where should `status` be placed?",
          maxPoints: 100,
        },
      ],
    },
  },
  {
    id: "qm-std-idempotency",
    missionType: "standard",
    difficulty: "beginner",
    title: "Idempotent Payment & Webhook Endpoints",
    skillNodeName: "REST API Reliability",
    contentVersion: "1.0.0",
    maxXp: 35,
    content: {
      missionBrief:
        "Prevent duplicate charges when mobile clients retry timed-out POST /checkout requests.",
      discoverStage: {
        definition:
          "An idempotent operation produces the same server state regardless of how many times an identical request is retried.",
        keyPrinciples: [
          "Require a client-generated `idempotencyKey` stored with a unique constraint.",
          "Return the original recorded response for duplicate keys within the TTL window.",
        ],
        terminology: ["Idempotency Key", "Unique Constraint", "At-least-once delivery"],
        commonMisconceptions: [
          "Relying solely on frontend button disabling instead of server-side deduplication.",
        ],
      },
      challenges: [
        {
          id: "ch-1",
          challengeType: "conceptual",
          prompt:
            "Why must idempotency keys be enforced in the database or Redis lock rather than in-memory Node.js variables?",
          hint: "Consider horizontal scaling and process restarts.",
          workedExample:
            "In-memory maps are lost on restarts and not shared across serverless/multi-instance workers.",
          maxPoints: 100,
        },
      ],
    },
  },
  {
    id: "qm-chk-api-auth",
    missionType: "chapter_checkpoint",
    difficulty: "intermediate",
    title: "Chapter Checkpoint: Auth, RBAC & Data Isolation",
    skillNodeName: "Security & Access Control",
    contentVersion: "1.1.0",
    maxXp: 100,
    content: {
      missionBrief:
        "Mandatory Chapter Checkpoint (max 3 attempts/week). Passing unlocks Mentor Mock Interview eligibility.",
      discoverStage: {
        definition:
          "Server-side RBAC + ownership checks ensure callers cannot access another tenant's or user's records.",
        keyPrinciples: [
          "Derive userId and role exclusively from verified session/JWT.",
          "Enforce ownership filters in SQL/Drizzle queries, not just UI hiding.",
        ],
        terminology: ["IDOR", "RBAC", "JWT Rotation", "Argon2"],
        commonMisconceptions: [
          "Trusting `role` or `userId` sent in `req.body`.",
        ],
      },
      challenges: [
        {
          id: "ch-1",
          challengeType: "debugging",
          prompt:
            "An endpoint `GET /enrollments/:id` checks `requireAuth('learner')` but queries `where(eq(enrollments.id, req.params.id))`. Identify the vulnerability and fix.",
          hint: "Look for missing ownership verification against `req.user.id`.",
          workedExample:
            "This is an IDOR vulnerability. Add `and(eq(enrollments.id, id), eq(enrollments.userId, req.user.id))`.",
          maxPoints: 100,
        },
      ],
    },
  },
  {
    id: "qm-rev-nplus1",
    missionType: "review",
    difficulty: "intermediate",
    title: "Targeted Review: Eliminating N+1 Queries in Drizzle",
    skillNodeName: "Query Optimization",
    contentVersion: "1.0.0",
    maxXp: 25,
    content: {
      missionBrief:
        "Spaced-repetition review mission triggered by your diagnostic weak concept.",
      challenges: [
        {
          id: "ch-1",
          challengeType: "code_analysis",
          prompt:
            "How do you replace a loop of `SELECT * FROM score_ledger WHERE enrollment_id = $1` queries with a single batched query?",
          hint: "Use SQL `IN` (`inArray`) or a single `LEFT JOIN`.",
          workedExample:
            "Collect all `enrollmentIds` and fetch with `inArray(scoreLedger.enrollmentId, ids)` then group in a Map.",
          maxPoints: 100,
        },
      ],
    },
  },
];

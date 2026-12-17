import type { RoleKnowledgePackMetadata } from "@/api/contracts/learner/career-quest";

/**
 * Role Knowledge Pack definitions for the two supported Career Tracks.
 * Skill IDs match `src/data/mocks/career-tracks.ts` and Phase 02 diagnostic rubrics
 * so Diagnostic results, Sprint plans, Career Quest, and Skill Map stay synchronized.
 *
 * Provisional note: Backend `career-tracks.seed.ts` seeds 7 Frontend and 6 Backend skills
 * under UUIDs; this prototype maps the same Role Knowledge Pack metadata (`packId`, `version`,
 * `scoringGuideRef`, weights, `isMustHave`, `isCheckpointRequired`) onto the frontend track IDs.
 */
export const ROLE_KNOWLEDGE_PACKS: Record<string, RoleKnowledgePackMetadata> = {
	"frontend-developer": {
		packId: "rkp_frontend_v1",
		careerTrackSlug: "frontend-developer",
		careerTrackName: "Frontend Developer",
		version: "1.0.0",
		scoringGuideRef: "sg_frontend_v1",
		ragIndexRef: "rkp:frontend-developer:v1.0.0",
		skills: [
			{
				id: "web-foundations",
				slug: "web-foundations",
				name: "Web foundations",
				summary:
					"Semantic HTML structure, accessible forms, CSS layout systems, and browser rendering fundamentals.",
				weight: 20,
				isMustHave: true,
				order: 1,
				chapters: [
					{
						id: "fe-ch-semantic-html",
						slug: "semantic-html",
						skillId: "web-foundations",
						title: "Semantic HTML & Accessibility",
						description:
							"Document landmarks, native interactive controls, heading hierarchy, and accessible form labeling.",
						objectives: [
							"Choose semantic landmarks over generic containers for screen-reader and keyboard navigation.",
							"Connect form labels, error hints, and native buttons without fragile ARIA workarounds.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-landmarks",
								slug: "landmark-elements",
								name: "Semantic Landmark Elements",
								description:
									"Using header, nav, main, article, section, and button purposefully.",
							},
							{
								id: "fe-c-form-labels",
								slug: "accessible-form-labels",
								name: "Accessible Forms & Controls",
								description:
									"Explicit label association, aria-describedby, and keyboard focus behavior.",
							},
						],
					},
					{
						id: "fe-ch-css-layout",
						slug: "css-layout",
						skillId: "web-foundations",
						title: "Modern CSS Layout",
						description:
							"Box model sizing, Flexbox one-dimensional distribution, and CSS Grid two-dimensional tracks.",
						objectives: [
							"Select between Flexbox and CSS Grid based on layout dimensionality and content alignment.",
							"Diagnose overflow, min-width shrinkage, and box-sizing layout regressions.",
						],
						order: 2,
						isCheckpointRequired: false,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-flexbox-grid",
								slug: "flexbox-and-grid",
								name: "Flexbox vs CSS Grid",
								description:
									"Choosing 1D flow distribution vs 2D row-and-column track layout.",
							},
						],
					},
				],
			},
			{
				id: "javascript",
				slug: "javascript",
				name: "JavaScript & TypeScript",
				summary:
					"Execution context, lexical closures, the event loop, Promises, and strict TypeScript modeling.",
				weight: 35,
				isMustHave: true,
				order: 2,
				chapters: [
					{
						id: "fe-ch-core-js",
						slug: "core-language-closures",
						skillId: "javascript",
						title: "Core Language & Closures",
						description:
							"Lexical scope, block vs function bindings, closure retention, and stale reference pitfalls.",
						objectives: [
							"Trace lexical scope lookup and explain why closures capture bindings rather than frozen snapshots.",
							"Diagnose loop-closure bugs and use block scoping or factories safely.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-closures",
								slug: "closures",
								name: "Lexical Scope & Closures",
								description:
									"Retaining outer lexical environment bindings across function invocations.",
							},
							{
								id: "fe-c-scope-hoisting",
								slug: "scope-and-hoisting",
								name: "Block Scope & TDZ",
								description:
									"Comparing var, let, and const scoping and temporal dead zone behavior.",
							},
						],
					},
					{
						id: "fe-ch-async-js",
						slug: "asynchronous-javascript",
						skillId: "javascript",
						title: "Asynchronous JavaScript & Event Loop",
						description:
							"Call stack execution, microtask vs macrotask queues, Promises, and async/await error flows.",
						objectives: [
							"Predict exact execution ordering across synchronous code, Promise microtasks, and timers.",
							"Coordinate parallel async work with Promise.all vs Promise.allSettled and handle rejections.",
						],
						order: 2,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-event-loop",
								slug: "event-loop",
								name: "Call Stack, Microtasks & Macrotasks",
								description:
									"How the browser event loop drains microtasks before executing timers.",
							},
							{
								id: "fe-c-promises",
								slug: "promises-async-await",
								name: "Promises & async/await",
								description:
									"Non-blocking suspension, structured try/catch, and parallel settlement.",
							},
						],
					},
					{
						id: "fe-ch-typescript",
						slug: "typescript-essentials",
						skillId: "javascript",
						title: "TypeScript Type Modeling",
						description:
							"Discriminated unions, exhaustive narrowing, and avoiding impossible UI states.",
						objectives: [
							"Model asynchronous UI states with discriminated unions rather than loosely coupled booleans.",
						],
						order: 3,
						isCheckpointRequired: false,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-ts-unions",
								slug: "discriminated-unions",
								name: "Discriminated Unions & Narrowing",
								description:
									"Using literal tag fields for compile-time safe state branching.",
							},
						],
					},
				],
			},
			{
				id: "react",
				slug: "react",
				name: "React",
				summary:
					"Unidirectional data flow, immutable state updates, effect lifecycles, and resilient remote data UI.",
				weight: 30,
				isMustHave: true,
				order: 3,
				chapters: [
					{
						id: "fe-ch-state-effects",
						slug: "state-and-effects",
						skillId: "react",
						title: "State, Immutability & Effects",
						description:
							"Immutable React state updates, reconciliation keys, useEffect dependency arrays, and cleanup.",
						objectives: [
							"Explain why mutating state references breaks React change detection and apply immutable updates.",
							"Write race-safe useEffect hooks with accurate dependencies and cleanup functions.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-immutable-state",
								slug: "immutability-state",
								name: "Immutable State Updates",
								description:
									"Object.is reference checks and functional state updaters in React.",
							},
							{
								id: "fe-c-useeffect-cleanup",
								slug: "useeffect-cleanup",
								name: "useEffect Dependencies & Cleanup",
								description:
									"Preventing stale closures, leaked subscriptions, and out-of-order fetch races.",
							},
						],
					},
					{
						id: "fe-ch-data-fetching",
						slug: "data-fetching-architecture",
						skillId: "react",
						title: "Resilient Data Fetching & UI States",
						description:
							"Handling loading, empty, error, stale cache, and request cancellation states in production UIs.",
						objectives: [
							"Design resilient data-driven views that distinguish loading, empty, error, and recovery states.",
						],
						order: 2,
						isCheckpointRequired: false,
						prerequisiteChapterId: "fe-ch-state-effects",
						concepts: [
							{
								id: "fe-c-ui-states",
								slug: "async-ui-states",
								name: "Loading, Empty & Error Resilience",
								description:
									"Preventing layout jumps, silent failures, and stale request overwrites.",
							},
						],
					},
				],
			},
			{
				id: "quality",
				slug: "quality",
				name: "Quality & delivery",
				summary:
					"Keyboard focus management, intentional rendering optimization, and practical component testing.",
				weight: 15,
				isMustHave: false,
				order: 4,
				chapters: [
					{
						id: "fe-ch-quality-perf",
						slug: "accessibility-and-performance",
						skillId: "quality",
						title: "Focus Management & Rendering Performance",
						description:
							"Modal focus trapping, keyboard affordances, and diagnosing when memoization helps or hurts.",
						objectives: [
							"Apply disciplined rendering diagnostics before introducing React.memo or useMemo.",
						],
						order: 1,
						isCheckpointRequired: false,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "fe-c-rendering-memo",
								slug: "rendering-memoization",
								name: "Rendering Behavior & Memoization",
								description:
									"Profiling render costs and avoiding premature memoization overhead.",
							},
						],
					},
				],
			},
		],
	},
	"backend-developer": {
		packId: "rkp_backend_v1",
		careerTrackSlug: "backend-developer",
		careerTrackName: "Backend Developer",
		version: "1.0.0",
		scoringGuideRef: "sg_backend_v1",
		ragIndexRef: "rkp:backend-developer:v1.0.0",
		skills: [
			{
				id: "server-fundamentals",
				slug: "server-fundamentals",
				name: "Server fundamentals",
				summary:
					"HTTP semantics, status codes, Node.js single-threaded event loop, and non-blocking concurrency.",
				weight: 25,
				isMustHave: true,
				order: 1,
				chapters: [
					{
						id: "be-ch-http-runtime",
						slug: "http-and-nodejs-runtime",
						skillId: "server-fundamentals",
						title: "HTTP Semantics & Node.js Runtime",
						description:
							"HTTP method idempotency, status codes, non-blocking I/O, and CPU-bound blocking mitigation.",
						objectives: [
							"Choose accurate HTTP methods and status codes for predictable client contracts.",
							"Explain why CPU-heavy work stalls the Node.js event loop and design non-blocking mitigations.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "be-c-http-semantics",
								slug: "http-semantics",
								name: "HTTP Methods & Status Codes",
								description:
									"Safe vs idempotent verbs and 2xx/4xx/5xx API semantics.",
							},
							{
								id: "be-c-node-event-loop",
								slug: "nodejs-event-loop",
								name: "Node.js Event Loop & Non-Blocking I/O",
								description:
									"Concurrency model, libuv delegation, and offloading CPU-intensive tasks.",
							},
						],
					},
				],
			},
			{
				id: "api-design",
				slug: "api-design",
				name: "API design",
				summary:
					"REST resource modeling, schema validation at the boundary, pagination trade-offs, and idempotency.",
				weight: 25,
				isMustHave: true,
				order: 2,
				chapters: [
					{
						id: "be-ch-rest-contracts",
						slug: "rest-contracts-and-pagination",
						skillId: "api-design",
						title: "REST Contracts, Validation & Pagination",
						description:
							"Boundary validation, consistent error envelopes, cursor vs offset pagination, and idempotent writes.",
						objectives: [
							"Compare offset and cursor pagination under live inserts and high page offsets.",
							"Design authorization-safe PATCH endpoints with strict schema validation.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "be-c-pagination",
								slug: "cursor-vs-offset-pagination",
								name: "Cursor vs Offset Pagination",
								description:
									"Performance, stability under concurrent writes, and arbitrary jump trade-offs.",
							},
							{
								id: "be-c-boundary-validation",
								slug: "boundary-validation",
								name: "Boundary Validation & Idempotency",
								description:
									"Rejecting invalid payloads early and guarding repeated client retries.",
							},
						],
					},
				],
			},
			{
				id: "data",
				slug: "data",
				name: "Data & persistence",
				summary:
					"Relational schema invariants, SQL joins and aggregations, B-Tree indexing, and ACID transactions.",
				weight: 30,
				isMustHave: true,
				order: 3,
				chapters: [
					{
						id: "be-ch-sql-modeling",
						slug: "sql-joins-and-indexing",
						skillId: "data",
						title: "SQL Joins, Aggregations & Indexing",
						description:
							"LEFT vs INNER joins, COUNT semantics, N+1 query elimination, and composite B-Tree index design.",
						objectives: [
							"Write accurate LEFT JOIN aggregations without dropping zero-match rows.",
							"Evaluate read acceleration vs write amplification when designing indexes.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "be-c-sql-joins",
								slug: "sql-joins-aggregations",
								name: "SQL Joins & Aggregations",
								description:
									"Handling NULLs accurately in LEFT JOINs and COUNT(col) vs COUNT(*).",
							},
							{
								id: "be-c-indexing",
								slug: "btree-indexing",
								name: "B-Tree & Composite Indexes",
								description:
									"Left-prefix matching, EXPLAIN plans, and write overhead trade-offs.",
							},
						],
					},
					{
						id: "be-ch-transactions",
						slug: "transactions-and-concurrency",
						skillId: "data",
						title: "ACID Transactions & Concurrency Control",
						description:
							"Atomic multi-step mutations, row locking, and preventing double-spend or race conditions.",
						objectives: [
							"Wrap financial or entitlement mutations in atomic transactions with idempotency constraints.",
						],
						order: 2,
						isCheckpointRequired: false,
						prerequisiteChapterId: "be-ch-sql-modeling",
						concepts: [
							{
								id: "be-c-acid",
								slug: "acid-transactions",
								name: "ACID Atomicity & Row Locking",
								description:
									"Preventing partial writes and race conditions during concurrent updates.",
							},
						],
					},
				],
			},
			{
				id: "security-scale",
				slug: "security-scale",
				name: "Security & scale",
				summary:
					"JWT/refresh rotation, ownership-based authorization (IDOR defense), and Redis caching patterns.",
				weight: 20,
				isMustHave: true,
				order: 4,
				chapters: [
					{
						id: "be-ch-auth-caching",
						slug: "auth-and-caching",
						skillId: "security-scale",
						title: "Authorization Isolation & Caching",
						description:
							"Server-side ownership verification, refresh token rotation, and cache-aside invalidation.",
						objectives: [
							"Enforce server-derived identity and resource ownership checks to prevent IDOR.",
							"Reason about cache-aside TTLs and write-invalidation trade-offs.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "be-c-idor-auth",
								slug: "ownership-and-jwt",
								name: "RBAC, Ownership Isolation & Token Rotation",
								description:
									"Deriving actor identity from verified sessions and preventing broken object-level access.",
							},
						],
					},
				],
			},
		],
	},
};

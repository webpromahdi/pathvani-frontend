import type { QuestMission } from "@/api/contracts/learner/career-quest";

const PACK_ID = "rkp_backend_v1";
const PACK_VERSION = "1.0.0";
const GUIDE_REF = "sg_backend_v1";

/**
 * Representative Backend Developer Career Quest missions, Chapter Checkpoints,
 * and Daily Quests grounded in Role Knowledge Pack `rkp_backend_v1`.
 */
export const BACKEND_MISSIONS: QuestMission[] = [
	// ── Skill 1: Server fundamentals ──
	{
		id: "be-m-http-semantics",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "server-fundamentals",
		skillName: "Server fundamentals",
		chapterId: "be-ch-http-runtime",
		chapterTitle: "HTTP Semantics & Node.js Runtime",
		conceptId: "be-c-http-semantics",
		conceptName: "HTTP Methods & Status Codes",
		missionType: "standard",
		difficulty: "beginner",
		title: "Design Predictable HTTP Methods & Status Codes",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			briefHeadline: "Can clients safely retry your endpoint?",
			missionBrief:
				"Select accurate HTTP verbs and status codes so API clients, proxies, and retry logic behave predictably.",
			workplaceContext:
				"A mobile client retries a timed-out request and accidentally creates duplicate records because the endpoint misused HTTP semantics and status codes.",
			expectedOutcome:
				"Distinguish idempotent vs non-idempotent HTTP verbs and choose accurate 2xx/4xx status codes.",
			learningOutcomes: [
				"Distinguish authentication (401) from authorization (403) failures.",
				"Identify which HTTP methods are safely repeatable (idempotent).",
			],
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "RFC 9110 (HTTP Semantics)",
			discoverStage: {
				definition:
					"HTTP methods communicate intent and retry safety. An idempotent method (GET, PUT, DELETE) produces the same server state whether called once or multiple times.",
				conceptCards: [
					{
						title: "401 Unauthorized",
						summary:
							"Identity is missing, invalid, or expired — the client must authenticate.",
						formulaOrSyntax: "No valid session / token",
					},
					{
						title: "403 Forbidden",
						summary:
							"Identity is verified, but the actor lacks permission for this resource.",
						formulaOrSyntax: "Authenticated, access denied",
					},
				],
				workedExample: {
					scenario:
						"A signed-in learner requests another learner's private Score Ledger, while an expired browser tab calls /api/v1/auth/me.",
					highlights: [
						"Cross-account access → 403 Forbidden",
						"Expired session → 401 Unauthorized",
					],
				},
				keyPrinciples: [
					"`201 Created` signals a newly created resource; `200 OK` returns an existing/updated representation; `204 No Content` succeeds with an empty body.",
					"`401 Unauthorized` means unauthenticated; `403 Forbidden` means authenticated without permission; `409 Conflict` signals state collision.",
				],
				terminology: [
					{
						term: "Idempotency",
						meaning:
							"Repeating the exact same request multiple times leaves server state identical to a single execution.",
					},
				],
				codeExample: {
					language: "http",
					content:
						"POST /api/v1/enrollments -> 201 Created\nPUT /api/v1/sprints/schedule -> 200 OK (idempotent)\nDELETE /api/v1/pauses/2026-12-23 -> 200 OK or 204 No Content",
				},
				commonMisconceptions: [
					"Returning HTTP 200 OK with `{ success: false }` for validation or authorization errors.",
				],
				recommendedResources: [
					{
						title: "MDN — HTTP request methods",
						url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods",
					},
				],
			},
			challenges: [
				{
					id: "be-m-http-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"An authenticated learner attempts to view another learner's private Score Ledger. Which HTTP status code should the server return?",
					options: [
						{ id: "a", label: "401 Unauthorized" },
						{ id: "b", label: "403 Forbidden" },
						{ id: "c", label: "422 Unprocessable Entity" },
						{ id: "d", label: "200 OK with empty array" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"403 Forbidden communicates that identity is known (authenticated) but access to the target resource is not permitted. (401 is for missing/invalid authentication.)",
					requiredConcepts: ["403 for authenticated authorization denial"],
					conceptCriteria: [{ label: "403 Forbidden", signals: ["403"] }],
					commonMisconceptions: [
						"Confusing 401 (who are you?) with 403 (you are not allowed).",
					],
					hint: "The user is already signed in—what distinguishes authentication failure from authorization failure?",
					workedExample:
						"No/expired token -> 401. Valid token without permission -> 403.",
					retryVariant: {
						prompt:
							"Which HTTP status code best signals that a POST request successfully created a new enrollment?",
						options: [
							{ id: "a", label: "200 OK" },
							{ id: "b", label: "201 Created" },
							{ id: "c", label: "204 No Content" },
						],
						correctOptionId: "b",
						referenceAnswer:
							"201 Created explicitly denotes resource creation.",
						requiredConcepts: ["201 Created"],
						conceptCriteria: [{ label: "201 Created", signals: ["201"] }],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "be-m-http-c2",
					challengeType: "conceptual",
					responseMode: "multiple_choice",
					prompt:
						"Which HTTP methods are defined as idempotent by the HTTP specification when implemented cleanly?",
					options: [
						{ id: "a", label: "GET" },
						{ id: "b", label: "PUT" },
						{ id: "c", label: "POST" },
						{ id: "d", label: "DELETE" },
					],
					correctOptionIds: ["a", "b", "d"],
					referenceAnswer:
						"GET, PUT, and DELETE are idempotent: repeating the identical request leaves the target resource in the same state as a single request. POST is not inherently idempotent and requires an idempotency key for safe retries.",
					requiredConcepts: [
						"GET, PUT, and DELETE are idempotent",
						"POST is not inherently idempotent",
					],
					conceptCriteria: [
						{
							label: "Idempotent HTTP verbs",
							signals: ["get", "put", "delete", "idempotent"],
						},
					],
					commonMisconceptions: [
						"Assuming DELETE is not idempotent because the second call might return 404.",
					],
					hint: "Idempotency refers to server state after repeated identical calls, not whether every response code is identical.",
					workedExample:
						"Calling `PUT /users/42` twice with the same payload leaves user 42 in the same state, whereas calling `POST /orders` twice without an idempotency key can create two orders.",
					retryVariant: {
						prompt:
							"Select all HTTP status codes that indicate a client-side request error (4xx).",
						options: [
							{ id: "a", label: "400 Bad Request" },
							{ id: "b", label: "403 Forbidden" },
							{ id: "c", label: "502 Bad Gateway" },
							{ id: "d", label: "409 Conflict" },
						],
						correctOptionIds: ["a", "b", "d"],
						referenceAnswer:
							"400, 403, and 409 are 4xx client errors; 502 is a 5xx upstream server error.",
						requiredConcepts: ["4xx client errors"],
						conceptCriteria: [
							{ label: "4xx client errors", signals: ["400", "403", "409"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},
	{
		id: "be-m-node-event-loop",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "server-fundamentals",
		skillName: "Server fundamentals",
		chapterId: "be-ch-http-runtime",
		chapterTitle: "HTTP Semantics & Node.js Runtime",
		conceptId: "be-c-node-event-loop",
		conceptName: "Node.js Event Loop & Non-Blocking I/O",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Keep the Node.js Event Loop Non-Blocking",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 9,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Understand how Node.js multiplexes thousands of concurrent I/O connections and why synchronous CPU loops stall every tenant.",
			workplaceContext:
				"Generating a large PDF report synchronously inside an Express route spikes p99 latency across unrelated login and health-check endpoints.",
			expectedOutcome:
				"Explain why CPU-bound code blocks the Node.js event loop and name safe offloading strategies.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Node.js 22+ / libuv",
			discoverStage: {
				definition:
					"Node.js executes JavaScript on a single main event-loop thread while delegating network and disk I/O to the OS kernel and libuv's worker pool.",
				keyPrinciples: [
					"Async I/O yields the event loop while waiting on PostgreSQL, Redis, or HTTP responses.",
					"Synchronous CPU work (hashing with sync APIs, huge JSON parsing, PDF rendering) occupies the single JS thread and starves all other requests.",
					"Mitigate CPU bottlenecks with background job queues, Worker Threads, or separate compute services.",
				],
				terminology: [
					{
						term: "Event loop lag",
						meaning:
							"Delay between when a timer/callback is ready and when the main thread finishes synchronous work to execute it.",
					},
				],
				commonMisconceptions: [
					"Thinking Node.js spawns one OS thread per incoming HTTP request.",
				],
				recommendedResources: [
					{
						title: "Node.js Docs — Don't Block the Event Loop",
						url: "https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop",
					},
				],
			},
			challenges: [
				{
					id: "be-m-node-c1",
					challengeType: "reasoning",
					responseMode: "text",
					prompt:
						"Explain why synchronous CPU-heavy work inside one Express handler slows down every other API request in Node.js, and propose two mitigations.",
					placeholder:
						"Explain single-threaded execution and offloading options...",
					minWords: 22,
					maxLength: 1600,
					referenceAnswer:
						"Node.js runs all JavaScript request handlers on one shared event-loop thread. While that thread is occupied by synchronous CPU computation, it cannot process new connections or fire I/O callbacks for other users. Mitigate by offloading heavy work to a background job queue (e.g., BullMQ/worker process) or Node.js Worker Threads.",
					requiredConcepts: [
						"Single shared main JS event loop thread",
						"Blocks other request callbacks while busy",
						"Offload via background queue or Worker Threads",
					],
					conceptCriteria: [
						{
							label: "Single shared event loop",
							signals: ["single", "event loop", "main thread", "block"],
						},
						{
							label: "Starves other requests",
							signals: [
								"other request",
								"callback",
								"latency",
								"stall",
								"wait",
								"starve",
							],
						},
						{
							label: "Offloading mitigation",
							signals: [
								"worker thread",
								"queue",
								"background",
								"microservice",
								"separate process",
								"async",
							],
						},
					],
					commonMisconceptions: [
						"Saying `async/await` around a synchronous `for` loop makes CPU work non-blocking.",
					],
					hint: "Think about how many JavaScript threads serve incoming requests in one Node process.",
					workedExample:
						"Because one event-loop thread runs JS for all concurrent requests, a 500ms synchronous loop freezes every other endpoint for 500ms. Push heavy jobs to a queue worker or Worker Thread.",
					retryVariant: {
						prompt:
							"Does marking a function `async` prevent a synchronous 2-second loop inside it from blocking the Node.js event loop?",
						options: [
							{
								id: "a",
								label:
									"No — synchronous code inside an async function still blocks the main thread",
							},
							{
								id: "b",
								label:
									"Yes — async automatically moves the loop onto a separate thread",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"`async` only wraps return values in a Promise; synchronous CPU loops still block the event loop.",
						requiredConcepts: ["async does not create threads"],
						conceptCriteria: [
							{ label: "Still blocks main thread", signals: ["still blocks"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "be-cp-http-runtime",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "server-fundamentals",
		skillName: "Server fundamentals",
		chapterId: "be-ch-http-runtime",
		chapterTitle: "HTTP Semantics & Node.js Runtime",
		conceptId: "be-c-http-semantics",
		conceptName: "HTTP & Runtime Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: HTTP Semantics & Node.js Runtime",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent milestone checkpoint covering HTTP idempotency, status codes, and Node.js runtime concurrency.",
			workplaceContext: "Required checkpoint for Server Fundamentals.",
			expectedOutcome: "Score at least 70% independently to pass.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "RFC 9110 / Node.js 22+",
			challenges: [
				{
					id: "be-cp-http-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"Which HTTP method is defined as idempotent for replacing a resource?",
					options: [
						{ id: "a", label: "POST" },
						{ id: "b", label: "PUT" },
						{ id: "c", label: "CONNECT" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"PUT is idempotent because repeating the identical replacement leaves the resource in the same state.",
					requiredConcepts: ["PUT is idempotent"],
					conceptCriteria: [{ label: "PUT", signals: ["put"] }],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Why can one Node.js server handle thousands of simultaneous network requests?",
						options: [
							{
								id: "a",
								label: "Non-blocking I/O coordinated by an event loop",
							},
							{ id: "b", label: "One OS thread per socket connection" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Non-blocking I/O lets the event loop switch to ready requests without blocking on waiting sockets.",
						requiredConcepts: ["non-blocking I/O"],
						conceptCriteria: [
							{ label: "Non-blocking I/O", signals: ["non-blocking"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Skill 2: API design ──
	{
		id: "be-m-pagination",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "api-design",
		skillName: "API design",
		chapterId: "be-ch-rest-contracts",
		chapterTitle: "REST Contracts, Validation & Pagination",
		conceptId: "be-c-pagination",
		conceptName: "Cursor vs Offset Pagination",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Compare Offset vs Cursor Pagination at Scale",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Evaluate offset vs cursor pagination trade-offs for live feeds, deep page offsets, and admin tables.",
			workplaceContext:
				"Users scrolling an activity ledger see duplicate rows when new entries are inserted, and page 500 takes 4 seconds in PostgreSQL.",
			expectedOutcome:
				"Explain why OFFSET degrades and drifts under concurrent writes, and when cursor pagination is preferred.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "REST / PostgreSQL",
			discoverStage: {
				definition:
					"Offset pagination (`LIMIT / OFFSET`) skips N rows before returning a slice, whereas cursor (keyset) pagination filters using an indexed boundary (`WHERE (created_at, id) < ($1, $2)`).",
				keyPrinciples: [
					"Large OFFSET scans and discards thousands of rows, causing O(N) latency growth.",
					"Concurrent inserts shift row positions in offset pagination, producing duplicate or skipped items across pages.",
					"Cursor pagination maintains O(log N) index lookup speed and stable feeds, at the trade-off of no arbitrary 'jump to page 14'.",
				],
				terminology: [
					{
						term: "Keyset (cursor) pagination",
						meaning:
							"Fetching the next page relative to the last seen indexed sort key rather than counting skipped rows.",
					},
				],
				commonMisconceptions: [
					"Assuming `OFFSET 100000` jumps directly to row 100,000 in constant time.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "be-m-pagination-c1",
					challengeType: "comparison",
					responseMode: "text",
					prompt:
						"Compare offset pagination and cursor pagination. Explain one performance or correctness drawback of offset pagination and one trade-off of cursor pagination.",
					placeholder:
						"Compare scan cost, drift on inserts, and random page jumps...",
					minWords: 22,
					maxLength: 1600,
					referenceAnswer:
						"Offset pagination is easy to support arbitrary page jumps (e.g., page 5), but large offsets force the database to scan and discard skipped rows and concurrent inserts cause duplicate or skipped records. Cursor pagination stays fast via indexed keyset seeks and prevents drift, at the cost of not supporting arbitrary page-number jumps.",
					requiredConcepts: [
						"Offset scans/discards skipped rows or drifts on concurrent writes",
						"Cursor uses indexed seek for consistent performance",
						"Cursor trade-off: no arbitrary jump to page N",
					],
					conceptCriteria: [
						{
							label: "Offset drawback (deep scan or drift)",
							signals: [
								"scan",
								"discard",
								"slow",
								"duplicate",
								"skip",
								"drift",
								"shift",
							],
						},
						{
							label: "Cursor advantage (index / stable)",
							signals: ["cursor", "keyset", "index", "stable", "fast", "seek"],
						},
						{
							label: "Cursor trade-off (page jump)",
							signals: ["jump", "random", "arbitrary", "page number"],
						},
					],
					commonMisconceptions: [],
					hint: "Think about what happens on page 500 when a new row is inserted at the top.",
					workedExample:
						"Offset: easy page numbers, slow at deep offsets and prone to duplicates when rows insert. Cursor: fast indexed seeks and stable order, but cannot jump directly to page 12.",
					retryVariant: {
						prompt:
							"Which pagination style is better for an infinite-scrolling append-only ledger with millions of rows?",
						options: [
							{
								id: "a",
								label: "Cursor (keyset) pagination on `(created_at, id)`",
							},
							{ id: "b", label: "Large `OFFSET` pagination" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Keyset pagination avoids deep offset scans and duplicate drift as new entries arrive.",
						requiredConcepts: ["cursor pagination"],
						conceptCriteria: [
							{ label: "Cursor pagination", signals: ["cursor"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "be-cp-rest-contracts",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "api-design",
		skillName: "API design",
		chapterId: "be-ch-rest-contracts",
		chapterTitle: "REST Contracts, Validation & Pagination",
		conceptId: "be-c-boundary-validation",
		conceptName: "REST Contracts Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: REST Contracts & Validation",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent checkpoint on REST endpoint design, request validation, and ownership safety.",
			workplaceContext: "Required checkpoint for API Design.",
			expectedOutcome: "Achieve 70%+ independently.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "REST / Zod 4",
			challenges: [
				{
					id: "be-cp-rest-c1",
					challengeType: "scenario_based",
					responseMode: "text",
					scenario:
						"Learners need an endpoint to update their own display name and weekly study days. Other users must never modify someone else's profile, and invalid inputs must fail cleanly.",
					prompt:
						"Design the HTTP method, path, identity/ownership check, and validation error handling for this endpoint.",
					placeholder:
						"Describe method, route, session userId derivation, Zod validation, and status codes...",
					minWords: 22,
					maxLength: 1800,
					referenceAnswer:
						"Use `PATCH /api/v1/users/me` (or derive userId from the authenticated session, never trusting a client-supplied userId/role). Validate the body with a strict Zod schema (422/400 on invalid fields), return 401 if unauthenticated and 403 if targeting another user's resource.",
					requiredConcepts: [
						"PATCH method for partial profile update",
						"Derive user identity from authenticated session (prevent IDOR)",
						"Boundary schema validation returning 400/422",
					],
					conceptCriteria: [
						{
							label: "PATCH / REST route",
							signals: ["patch", "put", "/me", "/profile", "/users"],
						},
						{
							label: "Server-derived auth / ownership",
							signals: [
								"session",
								"jwt",
								"token",
								"401",
								"403",
								"owner",
								"idor",
							],
						},
						{
							label: "Schema validation (400/422)",
							signals: ["validat", "zod", "schema", "400", "422"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Why should a payment verification endpoint enforce idempotency on `providerRef`?",
						referenceAnswer:
							"Payment callbacks and user refreshes can fire multiple times. Enforcing idempotency ensures a pass is activated once and no duplicate payment or batch placement rows are created.",
						requiredConcepts: [
							"Prevent duplicate charges/activations on retries",
						],
						conceptCriteria: [
							{
								label: "Duplicate prevention",
								signals: [
									"duplicate",
									"twice",
									"once",
									"retry",
									"callback",
									"idempoten",
								],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Skill 3: Data & persistence ──
	{
		id: "be-m-sql-joins",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "data",
		skillName: "Data & persistence",
		chapterId: "be-ch-sql-modeling",
		chapterTitle: "SQL Joins, Aggregations & Indexing",
		conceptId: "be-c-sql-joins",
		conceptName: "SQL Joins & Aggregations",
		missionType: "standard",
		difficulty: "beginner",
		title: "Avoid Subtle Bugs in LEFT JOIN Aggregations",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Count related records accurately across `LEFT JOIN` queries without dropping zero-match rows or miscounting NULLs.",
			workplaceContext:
				"An analytics query reports `1` attempt for learners who have zero attempts because it used `COUNT(*)` instead of `COUNT(a.id)`.",
			expectedOutcome:
				"Contrast `COUNT(*)` vs `COUNT(col)` in `LEFT JOIN` queries and explain why filtering a right-table column in `WHERE` turns a `LEFT JOIN` into an `INNER JOIN`.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "PostgreSQL 16",
			discoverStage: {
				definition:
					"A `LEFT JOIN` keeps every row from the left table and fills unmatched right-table columns with `NULL`. `COUNT(right.id)` ignores `NULL`s (yielding `0`), while `COUNT(*)` counts the row itself (yielding `1`).",
				keyPrinciples: [
					"Use `COUNT(right_table.id)` on a `LEFT JOIN` to get `0` for unmatched rows.",
					"Place right-table filter predicates in the `ON` clause rather than `WHERE` if you want to keep unmatched left rows.",
				],
				terminology: [],
				codeExample: {
					language: "sql",
					content:
						"SELECT u.id, COUNT(a.id) AS attempt_count\nFROM users u\nLEFT JOIN mission_attempts a\n  ON a.user_id = u.id AND a.status = 'evaluated'\nGROUP BY u.id;",
				},
				commonMisconceptions: [
					"Putting `WHERE a.status = 'evaluated'` after a `LEFT JOIN`, which filters out all NULL-padded rows.",
				],
				recommendedResources: [
					{
						title: "PostgreSQL Docs — Table Expressions & Joins",
						url: "https://www.postgresql.org/docs/current/queries-table-expressions.html",
					},
				],
			},
			challenges: [
				{
					id: "be-m-sql-joins-c1",
					challengeType: "code_analysis",
					responseMode: "single_choice",
					prompt:
						"What does this query return for a learner who has zero mission attempts?",
					code: {
						language: "sql",
						content:
							"SELECT u.name, COUNT(a.id) AS attempts\nFROM users u\nLEFT JOIN mission_attempts a ON a.user_id = u.id\nGROUP BY u.id, u.name;",
					},
					options: [
						{ id: "a", label: "The learner is excluded from results" },
						{ id: "b", label: "The learner's name with attempts = 0" },
						{ id: "c", label: "The learner's name with attempts = 1" },
						{ id: "d", label: "The learner's name with attempts = NULL" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"LEFT JOIN retains the user row with `a.id = NULL`, and `COUNT(a.id)` counts only non-NULL values, returning `0`.",
					requiredConcepts: [
						"LEFT JOIN retains unmatched left rows",
						"COUNT(col) ignores NULL",
					],
					conceptCriteria: [{ label: "Returns 0", signals: ["attempts = 0"] }],
					commonMisconceptions: ["Confusing COUNT(a.id) with COUNT(*)."],
					hint: "Remember: `COUNT(column)` skips NULL values, whereas `COUNT(*)` counts rows.",
					workedExample:
						"Unmatched user row has a.id = NULL -> COUNT(NULL) = 0.",
					retryVariant: {
						prompt:
							"What happens if you add `WHERE a.passed = true` to that `LEFT JOIN` query?",
						options: [
							{
								id: "a",
								label:
									"Unmatched learners (where `a.passed` is NULL) are filtered out, turning it into an INNER JOIN",
							},
							{
								id: "b",
								label: "Unmatched learners still appear with attempts = 0",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"`WHERE` runs after the join and rejects `NULL = true`, eliminating unmatched left rows.",
						requiredConcepts: ["WHERE eliminates NULL right rows"],
						conceptCriteria: [
							{ label: "Turns into INNER JOIN", signals: ["inner join"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "be-cp-sql-modeling",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "data",
		skillName: "Data & persistence",
		chapterId: "be-ch-sql-modeling",
		chapterTitle: "SQL Joins, Aggregations & Indexing",
		conceptId: "be-c-indexing",
		conceptName: "SQL & Indexing Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: SQL Joins & Indexing",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent milestone checkpoint covering SQL joins, indexing trade-offs, and composite index order.",
			workplaceContext:
				"Passing this checkpoint unlocks the ACID Transactions & Concurrency chapter.",
			expectedOutcome: "Achieve 70%+ independently.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "PostgreSQL 16",
			challenges: [
				{
					id: "be-cp-sql-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"What is the primary trade-off of adding a B-Tree index to a frequently queried column?",
					options: [
						{
							id: "a",
							label:
								"Faster reads on matching predicates, with additional storage and slower writes (INSERT/UPDATE/DELETE)",
						},
						{ id: "b", label: "Faster writes with slower reads" },
						{ id: "c", label: "Zero overhead on INSERTs" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"Indexes accelerate lookups and sorting, but every write must maintain the index tree and consume extra disk/memory.",
					requiredConcepts: ["faster reads vs write and storage cost"],
					conceptCriteria: [
						{ label: "Read vs write trade-off", signals: ["slower writes"] },
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"For a composite B-Tree index on `(enrollment_id, created_at)`, which filter can use the index most effectively?",
						options: [
							{
								id: "a",
								label: "WHERE enrollment_id = $1 ORDER BY created_at DESC",
							},
							{
								id: "b",
								label: "WHERE created_at > $1 (without enrollment_id)",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"B-Tree composite indexes follow the leftmost prefix rule.",
						requiredConcepts: ["leftmost prefix rule"],
						conceptCriteria: [
							{ label: "Leftmost prefix", signals: ["enrollment_id"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "be-m-acid-transactions",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "data",
		skillName: "Data & persistence",
		chapterId: "be-ch-transactions",
		chapterTitle: "ACID Transactions & Concurrency Control",
		conceptId: "be-c-acid",
		conceptName: "ACID Atomicity & Row Locking",
		missionType: "standard",
		difficulty: "advanced",
		title: "Guarantee Atomic Multi-Step Writes with Transactions",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 9,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 65,
		restrictsAssistanceDuringAttempt: false,
		prerequisiteChapterId: "be-ch-sql-modeling",
		content: {
			missionBrief:
				"Prevent partial writes and double-booking race conditions by wrapping multi-table mutations in database transactions.",
			workplaceContext:
				"A pass verification flow updates `payments` to `completed` but crashes before activating the learner's `enrollments` pass.",
			expectedOutcome:
				"Explain ACID atomicity and row locking (`FOR UPDATE`) during critical updates.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "PostgreSQL 16",
			discoverStage: {
				definition:
					"An ACID transaction groups multiple SQL statements into one atomic unit: either every statement commits together, or all changes roll back cleanly on failure.",
				keyPrinciples: [
					"Wrap coupled updates (payment settlement + pass activation + batch placement) inside a single transaction.",
					"Use row locks (`SELECT ... FOR UPDATE`) or unique constraints to prevent concurrent requests from breaching capacity invariants.",
				],
				terminology: [],
				commonMisconceptions: [
					"Assuming consecutive `await db.update(...)` calls are atomic without `db.transaction`.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "be-m-acid-c1",
					challengeType: "definition",
					responseMode: "text",
					prompt:
						"Explain what database atomicity means and why it matters when settling a payment and activating a learner's 3-Month Pass.",
					placeholder: "Explain all-or-nothing commit/rollback semantics...",
					minWords: 20,
					maxLength: 1500,
					referenceAnswer:
						"Atomicity guarantees all operations in a transaction succeed or fail together as one indivisible unit. If payment settlement commits but pass activation crashes halfway through, a non-transactional flow leaves the learner charged without access; wrapping both in a transaction rolls back on failure so database state stays consistent.",
					requiredConcepts: [
						"All-or-nothing commit/rollback",
						"Prevents partial inconsistent state",
					],
					conceptCriteria: [
						{
							label: "All-or-nothing / rollback",
							signals: [
								"all or nothing",
								"all-or-nothing",
								"rollback",
								"indivisible",
								"together",
								"revert",
							],
						},
						{
							label: "Prevents partial payment/access mismatch",
							signals: [
								"partial",
								"inconsistent",
								"charged",
								"crash",
								"consistent",
							],
						},
					],
					commonMisconceptions: [],
					hint: "Think about what happens if the server crashes between step 1 (mark paid) and step 2 (grant access).",
					workedExample:
						"With a transaction, a crash during step 2 rolls back step 1 automatically so the database never stores a half-completed payment.",
					retryVariant: {
						prompt:
							"What happens if two concurrent learners try to claim the 60th (last) seat in a Batch without locking or transactional checks?",
						referenceAnswer:
							"Both transactions read count=59 simultaneously and insert, exceeding capacity (61/60). Locking the batch row (`FOR UPDATE`) serializes concurrent placements.",
						requiredConcepts: [
							"Race condition / lost update",
							"Row locking serializes checks",
						],
						conceptCriteria: [
							{
								label: "Race condition over capacity",
								signals: [
									"race",
									"59",
									"61",
									"exceed",
									"simultaneous",
									"concurrent",
								],
							},
							{
								label: "Locking / serialization",
								signals: ["lock", "for update", "serializ", "constraint"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Skill 4: Security & scale ──
	{
		id: "be-m-idor-auth",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "security-scale",
		skillName: "Security & scale",
		chapterId: "be-ch-auth-caching",
		chapterTitle: "Authorization Isolation & Caching",
		conceptId: "be-c-idor-auth",
		conceptName: "RBAC, Ownership Isolation & Token Rotation",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Enforce Ownership Isolation & Refresh Rotation",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Prevent broken object-level authorization (IDOR) and protect long-lived sessions with refresh token rotation.",
			workplaceContext:
				"A security audit reveals that changing `:enrollmentId` in a request URL returns another student's private skill scores.",
			expectedOutcome:
				"Enforce server-side ownership predicates and explain refresh token reuse detection.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "OWASP API Security Top 10",
			discoverStage: {
				definition:
					"Ownership isolation ensures every protected query verifies `resource.userId === req.user.id` (from the verified server session) in addition to role checks, preventing Insecure Direct Object Reference (IDOR).",
				keyPrinciples: [
					"Never trust `userId` or `role` supplied in the request body or query string.",
					"Keep access tokens short-lived and rotate refresh tokens in HttpOnly cookies, revoking the token family on reuse.",
				],
				terminology: [
					{
						term: "IDOR / BOLA",
						meaning:
							"Broken Object Level Authorization — accessing another user's record by guessing or substituting its ID.",
					},
				],
				commonMisconceptions: [
					"Assuming hiding a button in the frontend protects an API endpoint.",
				],
				recommendedResources: [
					{
						title: "OWASP — Authorization Cheat Sheet",
						url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
					},
				],
			},
			challenges: [
				{
					id: "be-m-idor-c1",
					challengeType: "scenario_based",
					responseMode: "text",
					scenario:
						"`GET /api/v1/enrollments/:id/ledger` checks only that the caller has a valid JWT with `role === 'learner'`.",
					prompt:
						"Name this vulnerability and explain the server-side check required to fix it.",
					placeholder:
						"Identify IDOR/BOLA and describe the ownership verification...",
					minWords: 18,
					maxLength: 1500,
					referenceAnswer:
						"This is Broken Object Level Authorization (IDOR). Any authenticated learner can pass another learner's enrollment ID. Fix it by checking on the server that the target enrollment's `userId` matches `req.user.id` from the verified token (returning 403 otherwise).",
					requiredConcepts: [
						"IDOR / Broken Object Level Authorization",
						"Verify enrollment.userId === authenticated userId on server",
						"Return 403 Forbidden on mismatch",
					],
					conceptCriteria: [
						{
							label: "IDOR / BOLA identified",
							signals: [
								"idor",
								"bola",
								"object level",
								"broken access",
								"ownership",
							],
						},
						{
							label: "Server ownership check",
							signals: [
								"userid",
								"req.user",
								"session",
								"owner",
								"match",
								"403",
							],
						},
					],
					commonMisconceptions: [
						"Assuming JWT authentication alone prevents accessing other users' IDs.",
					],
					hint: "Authentication verifies *who* the caller is; what check verifies whether *this* enrollment belongs to them?",
					workedExample:
						"Middleware `requireEnrollment` loads the enrollment and verifies `enrollment.userId === req.user.id` before letting the controller read ledger rows.",
					retryVariant: {
						prompt:
							"Why should refresh tokens be rotated on every refresh request?",
						referenceAnswer:
							"Rotation invalidates the previous refresh token immediately; if a stolen token is replayed later, the server detects reuse and revokes the entire session family.",
						requiredConcepts: [
							"Invalidate old token",
							"Detect reuse and revoke family",
						],
						conceptCriteria: [
							{
								label: "Reuse detection / family revocation",
								signals: ["reuse", "revoke", "stolen", "invalidat", "family"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "be-cp-auth-caching",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "security-scale",
		skillName: "Security & scale",
		chapterId: "be-ch-auth-caching",
		chapterTitle: "Authorization Isolation & Caching",
		conceptId: "be-c-idor-auth",
		conceptName: "Authorization & Caching Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: Authorization Isolation & Caching",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent milestone checkpoint verifying backend authorization isolation and cache invalidation judgment.",
			workplaceContext: "Required checkpoint for Security & Scale.",
			expectedOutcome: "Achieve 70%+ independently.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "OWASP / Redis",
			challenges: [
				{
					id: "be-cp-auth-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"In a cache-aside Redis pattern, what should happen right after a write updates the underlying PostgreSQL record?",
					options: [
						{
							id: "a",
							label:
								"Invalidate or update the corresponding cache key to avoid serving stale reads",
						},
						{ id: "b", label: "Leave the old value cached forever" },
						{
							id: "c",
							label: "Flush the entire Redis instance on every user update",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"Targeted key invalidation (paired with sensible TTLs) prevents stale reads without wiping unrelated cache entries.",
					requiredConcepts: ["targeted cache invalidation"],
					conceptCriteria: [
						{ label: "Invalidate targeted key", signals: ["invalidate"] },
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Where should a learner's `role` and `userId` come from in a protected API route?",
						options: [
							{
								id: "a",
								label:
									"Derived on the server from the verified auth session / JWT",
							},
							{ id: "b", label: "Read from `req.body.role`" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Never trust client-supplied identity fields; always derive actor identity from verified server session data.",
						requiredConcepts: ["server-derived identity"],
						conceptCriteria: [
							{ label: "Server-derived session", signals: ["verified"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
];

/** Batch-scoped Backend Daily Quest pool. */
export const BACKEND_DAILY_QUESTS: QuestMission[] = [
	{
		id: "be-dq-status-codes",
		careerTrackSlug: "backend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "server-fundamentals",
		skillName: "Server fundamentals",
		chapterId: "be-ch-http-runtime",
		chapterTitle: "HTTP Semantics & Node.js Runtime",
		conceptId: "be-c-http-semantics",
		conceptName: "HTTP Methods & Status Codes",
		missionType: "daily_quest",
		difficulty: "beginner",
		title: "Daily Quest: Pick the Exact HTTP Error Code",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 5,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Five-minute Batch Daily Quest: match a realistic backend failure mode to the right HTTP status code.",
			workplaceContext:
				"Shared Batch daily challenge for today's Asia/Dhaka calendar date.",
			expectedOutcome: "Distinguish 401, 403, 409, and 422 cleanly.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "RFC 9110",
			discoverStage: {
				definition:
					"401 = unauthenticated; 403 = forbidden; 409 = resource conflict (duplicate unique key or state collision); 422 = semantically invalid input.",
				keyPrinciples: [
					"Stable error codes let frontend clients branch predictably.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "be-dq-1-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"A learner tries to register with an email address that already exists in the `users` table. Which HTTP status code is most accurate?",
					options: [
						{ id: "a", label: "409 Conflict" },
						{ id: "b", label: "401 Unauthorized" },
						{ id: "c", label: "502 Bad Gateway" },
						{ id: "d", label: "204 No Content" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"409 Conflict indicates the request conflicts with existing server resource state.",
					requiredConcepts: ["409 Conflict"],
					conceptCriteria: [{ label: "409 Conflict", signals: ["409"] }],
					commonMisconceptions: [],
					hint: "The payload is syntactically valid, but it collides with an existing unique record.",
					workedExample:
						"Duplicate email or duplicate enrollment -> 409 Conflict.",
					retryVariant: {
						prompt:
							"Which status code signals a caller exceeded the API rate limit?",
						options: [
							{ id: "a", label: "429 Too Many Requests" },
							{ id: "b", label: "404 Not Found" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"429 Too Many Requests signals rate-limit enforcement.",
						requiredConcepts: ["429"],
						conceptCriteria: [{ label: "429", signals: ["429"] }],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
];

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
	"machine-learning-engineer": {
		packId: "rkp_ml_engineer_v1",
		careerTrackSlug: "machine-learning-engineer",
		careerTrackName: "Machine Learning Engineer",
		version: "1.0.0",
		scoringGuideRef: "sg_ml_engineer_v1",
		ragIndexRef: "rkp:machine-learning-engineer:v1.0.0",
		skills: [
			{
				id: "ml-python-data",
				slug: "python-fundamentals",
				name: "Python Fundamentals",
				summary:
					"Vectorized NumPy/pandas pipelines, reproducible preprocessing, and preventing data leakage.",
				weight: 25,
				isMustHave: true,
				order: 1,
				chapters: [
					{
						id: "ml-ch-python-data-prep",
						slug: "python-numpy-foundations",
						skillId: "ml-python-data",
						title: "NumPy & Vectorization",
						description:
							"Vectorized array math, broadcasting rules, and avoiding Python row-loop bottlenecks.",
						objectives: [
							"Replace row-by-row Python loops with vectorized NumPy and pandas operations.",
							"Diagnose unintended array broadcasting bugs before training.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-vectorization",
								slug: "vectorized-numpy",
								name: "Vectorized NumPy Operations",
								description:
									"Contiguous typed memory buffers, broadcasting, and avoiding Python row loops.",
							},
							{
								id: "ml-c-broadcasting",
								slug: "array-broadcasting",
								name: "Broadcasting & Shape Alignment",
								description:
									"Aligning trailing array dimensions safely with explicit shape checks.",
							},
						],
					},
					{
						id: "ml-ch-data-pipelines",
						slug: "data-pipelines-hygiene",
						skillId: "ml-python-data",
						title: "Data Pipelines & Hygiene",
						description:
							"scikit-learn Pipelines, leak-free imputation, and reproducible transformations.",
						objectives: [
							"Wrap preprocessing steps inside Pipelines so validation folds never leak into training.",
						],
						order: 2,
						isCheckpointRequired: false,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-leakage",
								slug: "data-leakage-prevention",
								name: "Preventing Train-Test Data Leakage",
								description:
									"Splitting before fitting scalers/imputers and honoring chronological splits.",
							},
						],
					},
				],
			},
			{
				id: "ml-statistics",
				slug: "statistics",
				name: "Statistics",
				summary:
					"Distributions, sampling strategies, cross-validation variance, and hypothesis testing for ML experiments.",
				weight: 25,
				isMustHave: true,
				order: 2,
				chapters: [
					{
						id: "ml-ch-distributions",
						slug: "distributions-and-sampling",
						skillId: "ml-statistics",
						title: "Distributions & Sampling",
						description:
							"Summary statistics under heavy skew, stratified sampling, and class-ratio preservation.",
						objectives: [
							"Choose outlier-resistant summary metrics and stratified splits for imbalanced labels.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-skew-metrics",
								slug: "skewed-distributions",
								name: "Mean vs Median Under Skew",
								description:
									"Understanding when extreme outliers distort sample averages.",
							},
							{
								id: "ml-c-stratified-sampling",
								slug: "stratified-sampling",
								name: "Stratified Sampling",
								description:
									"Preserving minority class proportions across train and test splits.",
							},
						],
					},
					{
						id: "ml-ch-validation",
						slug: "cross-validation-variance",
						skillId: "ml-statistics",
						title: "Validation & Variance",
						description:
							"K-fold vs grouped and time-series cross-validation, bias-variance trade-offs, and confidence intervals.",
						objectives: [
							"Select leakage-free cross-validation strategies for grouped or time-ordered data.",
						],
						order: 2,
						isCheckpointRequired: false,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-cross-validation",
								slug: "cross-validation",
								name: "Cross-validation",
								description:
									"Estimating generalization error reliably across stratified, grouped, or temporal folds.",
							},
						],
					},
				],
			},
			{
				id: "ml-evaluation",
				slug: "model-evaluation",
				name: "Model Evaluation",
				summary: "Learn how to measure and compare model performance.",
				weight: 30,
				isMustHave: true,
				order: 3,
				chapters: [
					{
						id: "ml-ch-eval-basics",
						slug: "evaluation-basics",
						skillId: "ml-evaluation",
						title: "Evaluation basics",
						description:
							"Train/validation/test separation, simple baselines, and slice-level error analysis.",
						objectives: [
							"Keep test sets untouched until final model selection and benchmark against naive baselines.",
						],
						order: 1,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-splits",
								slug: "train-val-test-splits",
								name: "Train, validation & test splits",
								description:
									"Preventing hyperparameter overfitting by isolating final evaluation data.",
							},
							{
								id: "ml-c-baselines",
								slug: "baseline-models",
								name: "Baseline benchmarks",
								description:
									"Establishing dummy and linear baselines before iterating on complex models.",
							},
							{
								id: "ml-c-error-slices",
								slug: "error-analysis-slices",
								name: "Slice-level error analysis",
								description:
									"Inspecting worst-performing cohorts rather than relying only on global averages.",
							},
						],
					},
					{
						id: "ml-ch-classification-metrics",
						slug: "classification-metrics",
						skillId: "ml-evaluation",
						title: "Classification metrics",
						description:
							"Confusion matrices, accuracy traps, precision-recall trade-offs, and F1 score selection.",
						objectives: [
							"Compute and interpret confusion matrix metrics accurately under class imbalance.",
							"Balance false-positive and false-negative costs using precision, recall, and F1.",
						],
						order: 2,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-confusion-matrix",
								slug: "confusion-matrix",
								name: "Confusion matrix",
								description:
									"Mapping true/false positives and true/false negatives for binary classifiers.",
							},
							{
								id: "ml-c-accuracy",
								slug: "accuracy",
								name: "Accuracy",
								description:
									"Understanding when overall accuracy is helpful and when it hides rare-class failure.",
							},
							{
								id: "ml-c-precision-recall",
								slug: "precision-and-recall",
								name: "Precision and recall",
								description:
									"Measuring prediction purity versus true-positive coverage across decision thresholds.",
							},
							{
								id: "ml-c-f1-score",
								slug: "f1-score",
								name: "F1 score",
								description:
									"Using the harmonic mean of precision and recall to penalize extreme imbalances.",
							},
						],
					},
					{
						id: "ml-ch-regression-metrics",
						slug: "regression-metrics",
						skillId: "ml-evaluation",
						title: "Regression metrics",
						description:
							"MAE vs RMSE outlier sensitivity, R-squared caveats, and residual diagnostics.",
						objectives: [
							"Select MAE, RMSE, or Huber metrics based on real-world outlier cost.",
						],
						order: 3,
						isCheckpointRequired: true,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-mae-rmse",
								slug: "mae-vs-rmse",
								name: "MAE vs RMSE",
								description:
									"Comparing linear L1 error penalties against squared L2 sensitivity to large errors.",
							},
							{
								id: "ml-c-r2-residuals",
								slug: "r-squared-and-residuals",
								name: "R-squared & residuals",
								description:
									"Diagnosing systematic bias and heteroscedasticity in prediction residuals.",
							},
						],
					},
					{
						id: "ml-ch-model-selection",
						slug: "model-selection",
						skillId: "ml-evaluation",
						title: "Model selection",
						description:
							"Handling class imbalance with PR-AUC, threshold calibration, and production trade-offs.",
						objectives: [
							"Evaluate imbalanced classifiers with PR-AUC and tune thresholds on validation data.",
						],
						order: 4,
						isCheckpointRequired: true,
						prerequisiteChapterId: "ml-ch-classification-metrics",
						concepts: [
							{
								id: "ml-c-class-imbalance",
								slug: "class-imbalance",
								name: "Class imbalance",
								description:
									"Choosing PR-AUC, class weighting, and validation threshold tuning for skewed labels.",
							},
							{
								id: "ml-c-threshold-tuning",
								slug: "threshold-tuning",
								name: "Decision threshold tuning",
								description:
									"Selecting operating points to satisfy domain precision or recall SLAs.",
							},
						],
					},
				],
			},
			{
				id: "ml-feature-engineering",
				slug: "feature-engineering",
				name: "Feature Engineering",
				summary:
					"Encoding categorical signals, scaling numeric inputs, and eliminating training-serving skew.",
				weight: 20,
				isMustHave: false,
				order: 4,
				chapters: [
					{
						id: "ml-ch-encoding-scaling",
						slug: "encoding-and-scaling",
						skillId: "ml-feature-engineering",
						title: "Encoding & Scaling",
						description:
							"One-hot vs target encoding, tree vs linear scaling requirements, and handling unseen categories.",
						objectives: [
							"Match encoding and scaling transformations to model families without leaking targets.",
						],
						order: 1,
						isCheckpointRequired: false,
						prerequisiteChapterId: null,
						concepts: [
							{
								id: "ml-c-categorical-encoding",
								slug: "categorical-encoding",
								name: "Categorical encoding",
								description:
									"Handling high-cardinality categories and unseen inference values safely.",
							},
							{
								id: "ml-c-feature-scaling",
								slug: "feature-scaling",
								name: "Feature scaling & serving skew",
								description:
									"Why distance/gradient models need scaling and how versioned pipelines prevent drift.",
							},
						],
					},
				],
			},
		],
	},
};

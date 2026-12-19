/*
 * MOCK EVALUATION DATA — read only by the mock diagnostic service.
 * Never import this file from UI components: answers and rubrics must not be exposed during the test.
 */

export interface KeyIdea {
	label: string;
	terms: string[];
	missingDetail: string;
}

export interface AnswerPatternOverride {
	/** Terms where at least one must appear in the learner's response. */
	presentAny?: string[];
	/** Terms where NONE appear in the learner's response. */
	absentAll: string[];
	weaknessFeedback?: string;
	missingConceptDetail?: string;
	communicationFeedback?: string;
	priorityReason?: string;
}

export interface WrittenQuestionRubric {
	kind: "text";
	areaId: string;
	concept: string;
	strengthHeadline: string;
	strengthFeedback: string;
	weaknessHeadline: string;
	weaknessSummary: string;
	missingConceptHeadline: string;
	missingConceptDetail: string;
	communicationHeadline: string;
	communicationTerseFeedback: string;
	priorityTitle: string;
	priorityReason: string;
	practiceNext: string;
	keyIdeas: KeyIdea[];
	specificPatterns?: AnswerPatternOverride[];
}

export const diagnosticRubrics: Record<string, WrittenQuestionRubric> = {
	// ── Backend Developer ────────────────────────────────────────────────
	"be-q1": {
		kind: "text",
		areaId: "programming",
		concept: "Input validation",
		strengthHeadline: "Defensive programming",
		strengthFeedback:
			"You explained clearly why validating inputs early prevents invalid state and clearer errors.",
		weaknessHeadline: "Input validation",
		weaknessSummary:
			"Your answer described validation generally without showing how early checks stop invalid state.",
		missingConceptHeadline: "Boundary validation",
		missingConceptDetail:
			"You did not explain failing fast with clear validation errors before running core logic.",
		communicationHeadline: "Use concrete examples",
		communicationTerseFeedback:
			"Add a brief input example to show what fails when validation is skipped.",
		priorityTitle: "Input validation habits",
		priorityReason:
			"Your explanation skipped how early checks protect business logic.",
		practiceNext:
			"Write a small function that rejects invalid order quantities before computing totals.",
		keyIdeas: [
			{
				label: "rejecting invalid data early",
				terms: ["early", "before", "fail fast", "reject", "invalid", "guard"],
				missingDetail: "checking inputs before running business rules",
			},
			{
				label: "preventing corrupted state or crashes",
				terms: [
					"corrupt",
					"crash",
					"bug",
					"error",
					"safe",
					"integrity",
					"security",
				],
				missingDetail:
					"preventing corrupted data or unexpected runtime failures",
			},
			{
				label: "a concrete example",
				terms: [
					"example",
					"negative",
					"empty",
					"email",
					"price",
					"quantity",
					"null",
					"type",
				],
				missingDetail: "a concrete example of bad input",
			},
		],
	},
	"be-q2": {
		kind: "text",
		areaId: "servers",
		concept: "HTTP request lifecycle",
		strengthHeadline: "HTTP and API design",
		strengthFeedback:
			"You chose the right status codes and explained how servers handle requests.",
		weaknessHeadline: "Server request flow",
		weaknessSummary:
			"Your request walkthrough missed intermediate steps like routing, middleware, or response serialization.",
		missingConceptHeadline: "Middleware and routing",
		missingConceptDetail:
			"Your walkthrough skipped how middleware and route handlers process a request before responding.",
		communicationHeadline: "Structure step-by-step explanations",
		communicationTerseFeedback:
			"Walk through request parsing, routing, handler logic, and response headers in order.",
		priorityTitle: "Server request lifecycle",
		priorityReason:
			"Key stages between receiving a request and sending a response were missing.",
		practiceNext:
			"Trace one API request through routing, validation, handler logic, and JSON response.",
		keyIdeas: [
			{
				label: "routing the request",
				terms: ["route", "router", "endpoint", "path", "method", "url"],
				missingDetail: "matching the request method and path to a route",
			},
			{
				label: "middleware or handler processing",
				terms: [
					"middleware",
					"handler",
					"controller",
					"auth",
					"validat",
					"parse",
					"body",
					"logic",
					"database",
				],
				missingDetail: "running middleware, validation, and handler logic",
			},
			{
				label: "sending a status code and response",
				terms: ["response", "status", "header", "json", "return", "send"],
				missingDetail:
					"returning an HTTP status code, headers, and response body",
			},
		],
	},
	"be-q3": {
		kind: "text",
		areaId: "apis",
		concept: "HTTP status codes",
		strengthHeadline: "HTTP and API design",
		strengthFeedback:
			"You chose the right status codes and explained how servers handle requests.",
		weaknessHeadline: "HTTP status codes",
		weaknessSummary:
			"Your answer did not distinguish resource creation (201 Created) from a generic success response.",
		missingConceptHeadline: "Creation semantics (201 Created)",
		missingConceptDetail:
			"You did not explain how 201 Created signals that a new resource now exists on the server.",
		communicationHeadline: "Explain your reasoning",
		communicationTerseFeedback:
			"You chose 201 Created. Explain why it fits better than 200 OK.",
		priorityTitle: "Explain API decisions",
		priorityReason: "Your answer gave the status code without the reason.",
		practiceNext: "Compare 201 Created and 200 OK in two sentences.",
		keyIdeas: [
			{
				label: "201 Created status code",
				terms: ["201", "created"],
				missingDetail: "returning 201 Created",
			},
			{
				label: "explaining why it differs from 200 OK",
				terms: [
					"new resource",
					"created a new",
					"specifically",
					"200",
					"generic",
					"instead of",
					"because",
					"signals",
					"indicates",
				],
				missingDetail: "explaining why 201 is more specific than 200 OK",
			},
			{
				label: "Location header or returned resource",
				terms: ["location", "resource", "id", "order", "client", "body"],
				missingDetail: "how clients know a new record was created",
			},
		],
		specificPatterns: [
			{
				presentAny: ["201", "created"],
				absentAll: [
					"because",
					"since",
					"200",
					"generic",
					"new resource",
					"signals",
					"indicates",
					"differs",
					"specific",
				],
				communicationFeedback:
					"You chose 201 Created. Explain why it fits better than 200 OK.",
				priorityReason: "Your answer gave the status code without the reason.",
			},
		],
	},
	"be-q4": {
		kind: "text",
		areaId: "databases",
		concept: "Database transactions",
		strengthHeadline: "Database transactions",
		strengthFeedback:
			"You clearly explained transaction atomicity and why a failed payment triggers a rollback.",
		weaknessHeadline: "Database transactions",
		weaknessSummary:
			"In question 4, you described a failed payment but missed how to roll back the order.",
		missingConceptHeadline: "Transaction rollback",
		missingConceptDetail:
			"You did not explain rolling back partial writes so the database stays consistent.",
		communicationHeadline: "Explain failure recovery",
		communicationTerseFeedback:
			"State clearly what happens to earlier database writes when a later step fails.",
		priorityTitle: "Database transactions",
		priorityReason: "You missed the rollback step in question 4.",
		practiceNext: "Trace what happens to an order when payment fails.",
		keyIdeas: [
			{
				label: "rolling back the transaction",
				terms: [
					"rollback",
					"roll back",
					"rolled back",
					"undo",
					"revert",
					"abort",
				],
				missingDetail: "rolling back the uncommitted order changes",
			},
			{
				label: "all-or-nothing atomicity",
				terms: [
					"atomic",
					"all or nothing",
					"all-or-nothing",
					"commit",
					"together",
					"none of",
				],
				missingDetail: "how transactions enforce all-or-nothing commits",
			},
			{
				label: "preventing partial or inconsistent orders",
				terms: [
					"partial",
					"consisten",
					"orphan",
					"unpaid",
					"integrity",
					"previous state",
					"clean",
				],
				missingDetail: "keeping the database free of partial, unpaid orders",
			},
		],
		specificPatterns: [
			{
				presentAny: ["fail", "payment", "order"],
				absentAll: ["rollback", "roll back", "rolled back", "revert", "undo"],
				weaknessFeedback:
					"In question 4, you described a failed payment but missed how to roll back the order.",
				priorityReason: "You missed the rollback step in question 4.",
			},
		],
	},
	"be-q5": {
		kind: "text",
		areaId: "apis",
		concept: "Pagination trade-offs",
		strengthHeadline: "HTTP and API design",
		strengthFeedback:
			"You compared offset and cursor pagination trade-offs clearly with realistic use cases.",
		weaknessHeadline: "Pagination trade-offs",
		weaknessSummary:
			"Your pagination comparison missed performance or consistency trade-offs on changing datasets.",
		missingConceptHeadline: "Cursor pagination stability",
		missingConceptDetail:
			"You did not explain how cursor pagination avoids skipped or duplicate items when new rows are inserted.",
		communicationHeadline: "Contrast both approaches",
		communicationTerseFeedback:
			"Compare both options side by side and explain when you would pick each one.",
		priorityTitle: "API pagination design",
		priorityReason:
			"Your answer missed key trade-offs between offset and cursor pagination.",
		practiceNext:
			"Compare what happens on page 2 when a new record is inserted under offset vs cursor pagination.",
		keyIdeas: [
			{
				label: "offset/limit mechanics",
				terms: ["offset", "limit", "skip", "page number", "jump"],
				missingDetail: "how offset pagination works and supports page jumping",
			},
			{
				label: "cursor or keyset mechanics",
				terms: ["cursor", "keyset", "last id", "after", "pointer", "token"],
				missingDetail:
					"how cursor pagination fetches items after a stable marker",
			},
			{
				label: "performance on large tables",
				terms: ["performance", "slow", "large", "scan", "index", "scale"],
				missingDetail: "offset slowdowns on deep pages",
			},
			{
				label: "consistency under inserts",
				terms: [
					"consisten",
					"duplicate",
					"skip",
					"insert",
					"shift",
					"real-time",
					"feed",
				],
				missingDetail: "avoiding duplicates or skipped rows as data changes",
			},
		],
	},
	"be-q6": {
		kind: "text",
		areaId: "access-control",
		concept: "Resource ownership",
		strengthHeadline: "Authorization & access control",
		strengthFeedback:
			"You checked both authentication/role and whether the signed-in user owns the target order.",
		weaknessHeadline: "Access control",
		weaknessSummary:
			"In question 6, you focused on login or role checks without verifying record ownership.",
		missingConceptHeadline: "Resource ownership",
		missingConceptDetail:
			"You checked the user's role without checking who owns the record.",
		communicationHeadline: "Be explicit about authorization checks",
		communicationTerseFeedback:
			"Specify which IDs the server compares and what status code (403) it returns when denied.",
		priorityTitle: "Access control",
		priorityReason: "A role check alone can miss who owns a record.",
		practiceNext:
			"Explain how to stop one user from editing another user's order.",
		keyIdeas: [
			{
				label: "checking resource ownership",
				terms: [
					"owner",
					"ownership",
					"owns",
					"user_id",
					"userid",
					"customer_id",
					"belongs to",
					"same user",
					"their own",
				],
				missingDetail:
					"matching the order's owner ID against the authenticated user",
			},
			{
				label: "reading user identity from session or token",
				terms: [
					"session",
					"token",
					"jwt",
					"authenticated",
					"signed-in",
					"logged-in",
					"server",
				],
				missingDetail:
					"trusting the server-verified user identity rather than request body fields",
			},
			{
				label: "rejecting unauthorized updates",
				terms: [
					"403",
					"forbidden",
					"404",
					"deny",
					"reject",
					"block",
					"unauthorized",
				],
				missingDetail:
					"returning 403 Forbidden when the user does not own the record",
			},
		],
		specificPatterns: [
			{
				presentAny: ["role", "customer", "admin", "permission"],
				absentAll: [
					"owner",
					"ownership",
					"owns",
					"user_id",
					"userid",
					"belongs",
					"their own",
					"same user",
				],
				missingConceptDetail:
					"You checked the user's role without checking who owns the record.",
				priorityReason: "A role check alone can miss who owns a record.",
			},
		],
	},
	"be-q7": {
		kind: "text",
		areaId: "databases",
		concept: "Database indexing",
		strengthHeadline: "Database query performance",
		strengthFeedback:
			"You clearly balanced faster read lookups against write overhead and storage costs.",
		weaknessHeadline: "Database indexing",
		weaknessSummary:
			"Your answer missed either the read speedup or the write/storage cost of maintaining indexes.",
		missingConceptHeadline: "Index write overhead",
		missingConceptDetail:
			"You did not mention how extra indexes slow down INSERT, UPDATE, and DELETE operations and use disk space.",
		communicationHeadline: "State both sides of trade-offs",
		communicationTerseFeedback:
			"Whenever asked for trade-offs, state both the benefit and the cost clearly.",
		priorityTitle: "Database indexing trade-offs",
		priorityReason: "Your answer only covered one side of index performance.",
		practiceNext:
			"List one query that benefits from an index and one write-heavy table where extra indexes hurt.",
		keyIdeas: [
			{
				label: "faster read queries",
				terms: [
					"read",
					"select",
					"lookup",
					"search",
					"query",
					"faster",
					"filter",
				],
				missingDetail: "faster lookups and filtered reads",
			},
			{
				label: "slower writes",
				terms: [
					"write",
					"insert",
					"update",
					"delete",
					"slower",
					"maintain",
					"overhead",
				],
				missingDetail: "extra work on inserts, updates, and deletes",
			},
			{
				label: "extra storage or memory",
				terms: ["storage", "disk", "space", "memory", "size"],
				missingDetail: "additional disk and memory usage",
			},
		],
	},
	"be-q8": {
		kind: "text",
		areaId: "debugging",
		concept: "Production error debugging",
		strengthHeadline: "Systematic debugging",
		strengthFeedback:
			"You outlined a methodical plan using logs, deployment diffs, and reproduction to isolate the 500 error.",
		weaknessHeadline: "Production debugging",
		weaknessSummary:
			"Your debugging steps jumped to guessing instead of using logs, stack traces, and recent release diffs.",
		missingConceptHeadline: "Log and diff correlation",
		missingConceptDetail:
			"You did not mention checking error logs/stack traces alongside what changed in the latest deployment.",
		communicationHeadline: "Order your debugging steps",
		communicationTerseFeedback:
			"Present your investigation in a clear sequence from observing logs to reproducing and fixing.",
		priorityTitle: "Debugging server errors",
		priorityReason:
			"Your answer skipped key diagnostic signals like error logs and release diffs.",
		practiceNext:
			"Write a 4-step checklist for tracing a 500 error using logs, request payloads, and git diffs.",
		keyIdeas: [
			{
				label: "inspecting server logs and stack traces",
				terms: [
					"log",
					"stack trace",
					"trace",
					"sentry",
					"monitor",
					"error message",
				],
				missingDetail: "checking server logs and stack traces first",
			},
			{
				label: "comparing recent release changes",
				terms: [
					"release",
					"deploy",
					"commit",
					"diff",
					"change",
					"rollback",
					"config",
					"env",
				],
				missingDetail: "reviewing what changed in the deployment",
			},
			{
				label: "reproducing with affected inputs",
				terms: [
					"reproduc",
					"subset",
					"input",
					"payload",
					"user",
					"staging",
					"local",
					"test",
				],
				missingDetail: "reproducing the failure with an affected request",
			},
		],
	},
	"be-q9": {
		kind: "text",
		areaId: "servers",
		concept: "Non-blocking server design",
		strengthHeadline: "Server performance & runtime",
		strengthFeedback:
			"You explained clearly how blocking the event loop stalls concurrent requests and how to offload CPU work.",
		weaknessHeadline: "Server concurrency",
		weaknessSummary:
			"Your answer did not explain why the single-threaded event loop stalls other users or how to offload the work.",
		missingConceptHeadline: "Offloading CPU-bound work",
		missingConceptDetail:
			"You did not describe moving heavy computation to worker threads or a background job queue.",
		communicationHeadline: "Connect cause and mitigation",
		communicationTerseFeedback:
			"Explain both why the slowdown spreads to other users and which mitigation solves it.",
		priorityTitle: "Event loop concurrency",
		priorityReason:
			"Your answer missed how blocking work impacts other requests.",
		practiceNext:
			"Explain when to move a slow endpoint task into a background queue or worker thread.",
		keyIdeas: [
			{
				label: "blocking the single-threaded event loop",
				terms: [
					"event loop",
					"single thread",
					"single-thread",
					"main thread",
					"block",
				],
				missingDetail: "blocking the single-threaded event loop",
			},
			{
				label: "stalling other incoming requests",
				terms: [
					"other request",
					"wait",
					"queue",
					"latency",
					"slow",
					"freeze",
					"stalled",
				],
				missingDetail: "forcing concurrent requests to wait",
			},
			{
				label: "offloading to workers or background jobs",
				terms: [
					"worker",
					"queue",
					"background",
					"child process",
					"offload",
					"separate service",
					"async job",
				],
				missingDetail:
					"offloading CPU work to worker threads or background queues",
			},
		],
	},

	// ── Frontend Developer ───────────────────────────────────────────────
	"fe-q1": {
		kind: "text",
		areaId: "html-css",
		concept: "Flexbox vs CSS Grid",
		strengthHeadline: "HTML and CSS layout",
		strengthFeedback:
			"You clearly distinguished one-dimensional Flexbox layouts from two-dimensional CSS Grid layouts.",
		weaknessHeadline: "CSS layout selection",
		weaknessSummary:
			"Your comparison did not clearly separate one-dimensional flow from two-dimensional row-and-column grids.",
		missingConceptHeadline: "Two-dimensional grid tracks",
		missingConceptDetail:
			"You did not explain how CSS Grid controls rows and columns simultaneously.",
		communicationHeadline: "Anchor comparisons with examples",
		communicationTerseFeedback:
			"Pair each layout tool with a concrete UI example like a navbar versus a dashboard grid.",
		priorityTitle: "CSS layout choices",
		priorityReason:
			"Your answer left out when to pick Flexbox versus CSS Grid.",
		practiceNext:
			"Compare a navigation bar in Flexbox and a dashboard layout in CSS Grid in two sentences.",
		keyIdeas: [
			{
				label: "1D vs 2D layout",
				terms: [
					"one-dimensional",
					"one dimension",
					"1d",
					"two-dimensional",
					"two dimension",
					"2d",
				],
				missingDetail: "one-dimensional vs two-dimensional layout control",
			},
			{
				label: "rows and columns",
				terms: ["row", "column"],
				missingDetail: "arranging rows and columns together",
			},
			{
				label: "concrete UI examples",
				terms: [
					"navbar",
					"nav",
					"toolbar",
					"button",
					"card",
					"dashboard",
					"gallery",
					"example",
				],
				missingDetail: "a real UI example for each",
			},
		],
	},
	"fe-q2": {
		kind: "text",
		areaId: "html-css",
		concept: "Semantic HTML",
		strengthHeadline: "HTML and CSS layout",
		strengthFeedback:
			"You explained how semantic HTML improves screen-reader navigation, keyboard behavior, and maintainability.",
		weaknessHeadline: "Semantic HTML",
		weaknessSummary:
			"Your answer focused on code readability without mentioning built-in keyboard and assistive-technology support.",
		missingConceptHeadline: "Built-in element semantics",
		missingConceptDetail:
			"You did not mention how native landmarks and buttons provide keyboard focus and screen-reader roles automatically.",
		communicationHeadline: "Explain user impact",
		communicationTerseFeedback:
			"Connect semantic tags directly to what keyboard and screen-reader users experience.",
		priorityTitle: "Semantic HTML landmarks",
		priorityReason:
			"Your answer missed the accessibility benefits of native HTML elements.",
		practiceNext:
			"List three behaviors a native <button> gives you for free compared with a clickable <div>.",
		keyIdeas: [
			{
				label: "accessibility & screen readers",
				terms: [
					"accessib",
					"screen reader",
					"assistive",
					"landmark",
					"aria",
					"a11y",
				],
				missingDetail: "screen-reader landmarks and roles",
			},
			{
				label: "built-in keyboard behavior",
				terms: ["keyboard", "focus", "tab", "enter", "space"],
				missingDetail: "built-in keyboard focus and activation",
			},
			{
				label: "meaningful structure or SEO",
				terms: [
					"structure",
					"meaning",
					"seo",
					"readable",
					"maintain",
					"browser",
				],
				missingDetail: "clear document structure",
			},
		],
	},
	"fe-q3": {
		kind: "text",
		areaId: "javascript",
		concept: "Event loop and task queues",
		strengthHeadline: "Asynchronous JavaScript",
		strengthFeedback:
			"You traced the call stack, task queue, and event loop accurately.",
		weaknessHeadline: "JavaScript event loop",
		weaknessSummary:
			"Your answer mentioned a delay without explaining how the call stack empties before queued callbacks run.",
		missingConceptHeadline: "Call stack and task queue",
		missingConceptDetail:
			"You did not explain how the event loop waits for the call stack to clear before running timer callbacks.",
		communicationHeadline: "Trace execution order clearly",
		communicationTerseFeedback:
			"Walk through what runs on the call stack first and when the event loop pulls from the queue.",
		priorityTitle: "JavaScript event loop",
		priorityReason:
			"Your explanation skipped how the call stack and callback queue interact.",
		practiceNext:
			"Trace a 5-line snippet mixing console.log, setTimeout(..., 0), and Promise.resolve().",
		keyIdeas: [
			{
				label: "the call stack",
				terms: ["call stack", "stack"],
				missingDetail: "synchronous code running on the call stack",
			},
			{
				label: "the callback or task queue",
				terms: ["queue", "macrotask", "task", "callback"],
				missingDetail: "setTimeout placing the callback in the task queue",
			},
			{
				label: "the event loop waiting for sync code to finish",
				terms: ["event loop", "empty", "finish", "synchronous", "sync"],
				missingDetail: "the event loop waiting until the stack is empty",
			},
		],
	},
	"fe-q4": {
		kind: "text",
		areaId: "components",
		concept: "React state immutability",
		strengthHeadline: "React state management",
		strengthFeedback:
			"You spotted the in-place array mutation and explained why React needs a new reference to re-render.",
		weaknessHeadline: "React state updates",
		weaknessSummary:
			"In question 4, you mentioned push() but missed why keeping the same array reference stops React from re-rendering.",
		missingConceptHeadline: "Reference equality in React state",
		missingConceptDetail:
			"You did not explain that React compares the previous and next state by reference and skips re-rendering when mutated in place.",
		communicationHeadline: "Pair the cause with the fix",
		communicationTerseFeedback:
			"Explain both why React skipped the update and the exact immutable update that fixes it.",
		priorityTitle: "React state immutability",
		priorityReason:
			"Your answer in question 4 missed why mutating an array prevents re-rendering.",
		practiceNext:
			"Rewrite an array push() update using spread syntax and explain why React re-renders.",
		keyIdeas: [
			{
				label: "mutating existing state with push",
				terms: ["mutat", "push", "in place", "in-place", "modif"],
				missingDetail: "mutating the existing array directly",
			},
			{
				label: "same array reference",
				terms: ["reference", "same array", "identity", "object.is", "shallow"],
				missingDetail:
					"passing the exact same array reference back to setItems",
			},
			{
				label: "creating a new array copy",
				terms: ["new array", "spread", "...", "copy", "concat", "immutable"],
				missingDetail:
					"creating a new array such as setItems([...items, text])",
			},
		],
	},
	"fe-q5": {
		kind: "text",
		areaId: "javascript",
		concept: "Closures and lexical scope",
		strengthHeadline: "JavaScript fundamentals",
		strengthFeedback:
			"You explained closures and how block-scoped let avoids shared loop bindings cleanly.",
		weaknessHeadline: "Closures and scope",
		weaknessSummary:
			"Your answer missed how var shares one function-scoped binding across loop callbacks while let creates one per iteration.",
		missingConceptHeadline: "Per-iteration block scoping",
		missingConceptDetail:
			"You did not distinguish var's shared binding from let's per-iteration binding inside callbacks.",
		communicationHeadline: "Explain your reasoning",
		communicationTerseFeedback:
			"State the output difference and explain why var and let behave differently.",
		priorityTitle: "Closures and loop scope",
		priorityReason:
			"Your answer missed how closures capture loop variables with var vs let.",
		practiceNext:
			"Predict and explain the console output of a for-loop timer using var vs let.",
		keyIdeas: [
			{
				label: "lexical scope retention",
				terms: [
					"outer",
					"lexical",
					"remember",
					"capture",
					"scope",
					"inner function",
				],
				missingDetail:
					"how an inner function retains access to outer variables",
			},
			{
				label: "var sharing one binding",
				terms: ["var", "function scope", "shared", "same variable", "3, 3, 3"],
				missingDetail: "var sharing a single variable across iterations",
			},
			{
				label: "let creating a new block binding",
				terms: ["let", "block", "iteration", "new binding", "each"],
				missingDetail: "let creating a fresh binding per loop iteration",
			},
		],
	},
	"fe-q6": {
		kind: "text",
		areaId: "accessibility",
		concept: "Accessible focus management",
		strengthHeadline: "Web accessibility",
		strengthFeedback:
			"You covered trapping focus, Escape dismissal, and returning focus to the trigger cleanly.",
		weaknessHeadline: "Keyboard accessibility",
		weaknessSummary:
			"Your modal plan covered closing the dialog but missed trapping focus and restoring focus afterward.",
		missingConceptHeadline: "Focus trapping and restoration",
		missingConceptDetail:
			"You did not mention moving focus into the modal, trapping Tab inside it, and returning focus on close.",
		communicationHeadline: "Specify concrete keyboard flows",
		communicationTerseFeedback:
			"Walk through what happens on open, Tab navigation, Escape, and close.",
		priorityTitle: "Accessible dialog behavior",
		priorityReason:
			"Your answer missed focus trapping or returning focus when a modal closes.",
		practiceNext:
			"List the four keyboard behaviors every accessible modal dialog must support.",
		keyIdeas: [
			{
				label: "trapping focus inside the modal",
				terms: ["trap", "focus", "tab", "inside", "cycle"],
				missingDetail: "keeping Tab focus inside the open dialog",
			},
			{
				label: "Escape key dismissal",
				terms: ["escape", "esc", "close", "dismiss"],
				missingDetail: "allowing users to close with Escape",
			},
			{
				label: "restoring focus and dialog semantics",
				terms: [
					"return",
					"restore",
					"trigger",
					'role="dialog"',
					"aria-modal",
					"aria-labelledby",
					"dialog",
				],
				missingDetail:
					"restoring focus to the trigger button and setting dialog semantics",
			},
		],
	},
	"fe-q7": {
		kind: "text",
		areaId: "api-integration",
		concept: "Resilient data-fetching UI",
		strengthHeadline: "Data fetching & UX states",
		strengthFeedback:
			"You planned explicit loading, empty, and recoverable error states clearly.",
		weaknessHeadline: "Async UI states",
		weaknessSummary:
			"Your answer missed one of the key screen states (loading, empty, or error recovery).",
		missingConceptHeadline: "Error recovery and empty states",
		missingConceptDetail:
			"You did not cover both a clear empty state and a retryable error state.",
		communicationHeadline: "Cover every state explicitly",
		communicationTerseFeedback:
			"Name each UI state (loading, error with retry, empty) and what the user sees in each.",
		priorityTitle: "Data-fetching UI states",
		priorityReason:
			"One or more async screen states were missing from your answer.",
		practiceNext:
			"Sketch the loading, empty, error-with-retry, and loaded states for a product list.",
		keyIdeas: [
			{
				label: "loading indicator",
				terms: ["loading", "skeleton", "spinner", "pending"],
				missingDetail: "a loading skeleton or indicator",
			},
			{
				label: "error state with retry",
				terms: ["error", "fail", "retry", "try again"],
				missingDetail: "a clear error message with a retry action",
			},
			{
				label: "empty state",
				terms: ["empty", "no product", "no result", "zero", "nothing"],
				missingDetail: "a helpful empty state for categories with no items",
			},
		],
	},
	"fe-q8": {
		kind: "text",
		areaId: "debugging",
		concept: "Debugging React effect loops",
		strengthHeadline: "Frontend debugging",
		strengthFeedback:
			"You pinpointed unstable effect dependencies and explained how to inspect and break the render loop.",
		weaknessHeadline: "Debugging effect loops",
		weaknessSummary:
			"Your debugging steps did not check how unstable object/function references in useEffect dependencies retrigger fetches.",
		missingConceptHeadline: "Unstable effect dependencies",
		missingConceptDetail:
			"You did not mention how setting state or passing freshly created objects/functions in the dependency array causes infinite re-runs.",
		communicationHeadline: "Connect symptom to root cause",
		communicationTerseFeedback:
			"Explain both how you inspect the loop in DevTools and what change breaks it.",
		priorityTitle: "Debugging React effect loops",
		priorityReason:
			"Your answer skipped inspecting useEffect dependencies and state updates.",
		practiceNext:
			"Trace how a missing dependency array or recreated object triggers an infinite useEffect fetch.",
		keyIdeas: [
			{
				label: "inspecting Network tab or React DevTools",
				terms: ["network", "devtools", "console", "log", "profiler", "stack"],
				missingDetail: "inspecting the Network panel or React DevTools",
			},
			{
				label: "checking useEffect dependency array",
				terms: [
					"dependenc",
					"array",
					"[]",
					"unstable",
					"new object",
					"reference",
					"state",
				],
				missingDetail:
					"checking which unstable dependency retriggers the effect",
			},
			{
				label: "stabilizing or removing the loop trigger",
				terms: [
					"usecallback",
					"usememo",
					"move",
					"primitive",
					"fix",
					"guard",
					"memo",
				],
				missingDetail:
					"stabilizing dependencies or scoping the effect to primitives",
			},
		],
	},
	"fe-q9": {
		kind: "text",
		areaId: "api-integration",
		concept: "Preventing async race conditions",
		strengthHeadline: "Data fetching & UX states",
		strengthFeedback:
			"You explained how to cancel or ignore outdated search requests cleanly.",
		weaknessHeadline: "Async race conditions",
		weaknessSummary:
			"Your answer mentioned debouncing without preventing out-of-order responses from overwriting newer results.",
		missingConceptHeadline: "Request cancellation (AbortController)",
		missingConceptDetail:
			"Debouncing reduces requests, but you still need AbortController or a stale-response guard to ignore late replies.",
		communicationHeadline: "Explain why your fix works",
		communicationTerseFeedback:
			"Explain what happens to the slower in-flight request when a newer search finishes first.",
		priorityTitle: "Preventing stale search results",
		priorityReason:
			"Your answer missed cancelling or ignoring outdated responses.",
		practiceNext:
			"Write a useEffect cleanup with AbortController so outdated search requests are ignored.",
		keyIdeas: [
			{
				label: "cancelling in-flight requests",
				terms: ["abortcontroller", "abort", "cancel", "cleanup"],
				missingDetail: "cancelling earlier requests with AbortController",
			},
			{
				label: "ignoring stale responses",
				terms: [
					"ignore",
					"stale",
					"latest",
					"request id",
					"counter",
					"flag",
					"query",
				],
				missingDetail:
					"ignoring responses that no longer match the latest query",
			},
			{
				label: "reducing redundant requests",
				terms: ["debounce", "throttle", "tanstack", "react query", "cache"],
				missingDetail:
					"debouncing or using a query library that tracks request keys",
			},
		],
	},

	// ── Full-Stack Developer ─────────────────────────────────────────────
	"fs-q1": {
		kind: "text",
		areaId: "frontend-ui",
		concept: "Client vs server validation",
		strengthHeadline: "Frontend & API alignment",
		strengthFeedback:
			"You explained clearly why client validation helps UX while server validation enforces security and integrity.",
		weaknessHeadline: "Dual-layer validation",
		weaknessSummary:
			"Your answer did not contrast instant client feedback with untrusted-input protection on the server.",
		missingConceptHeadline: "Server-side trust boundary",
		missingConceptDetail:
			"Client checks can be bypassed with direct HTTP requests, so the server must always re-validate.",
		communicationHeadline: "Explain both layers clearly",
		communicationTerseFeedback:
			"Explain what each side protects against instead of naming only one benefit.",
		priorityTitle: "Client and server validation",
		priorityReason:
			"Your answer missed why client validation alone cannot protect the server.",
		practiceNext:
			"List one problem client validation prevents and one attack only server validation stops.",
		keyIdeas: [
			{
				label: "fast user feedback on client",
				terms: ["ux", "feedback", "instant", "fast", "user", "browser"],
				missingDetail: "immediate UX feedback in the browser",
			},
			{
				label: "security & integrity on server",
				terms: [
					"bypass",
					"curl",
					"security",
					"trust",
					"integrity",
					"server",
					"malicious",
				],
				missingDetail:
					"protecting the database when client checks are bypassed",
			},
		],
	},
	"fs-q2": {
		kind: "text",
		areaId: "backend-logic",
		concept: "Layered backend structure",
		strengthHeadline: "Backend architecture",
		strengthFeedback:
			"You cleanly separated HTTP concerns in route handlers from reusable business logic in services.",
		weaknessHeadline: "Backend separation of concerns",
		weaknessSummary:
			"Your answer blended HTTP parsing with business logic without showing why separating layers helps testing.",
		missingConceptHeadline: "Service-layer boundaries",
		missingConceptDetail:
			"Route handlers should parse HTTP requests and send status codes while services own reusable domain rules.",
		communicationHeadline: "Clarify responsibilities",
		communicationTerseFeedback:
			"Give one concrete example of what stays in the route versus the service.",
		priorityTitle: "Backend layering",
		priorityReason:
			"The boundary between HTTP routing and domain logic was unclear.",
		practiceNext:
			"Split an order-creation route into HTTP validation and a testable service function.",
		keyIdeas: [
			{
				label: "HTTP handling in routes",
				terms: [
					"http",
					"request",
					"response",
					"status",
					"params",
					"parse",
					"route",
				],
				missingDetail:
					"parsing HTTP requests and returning status codes in route handlers",
			},
			{
				label: "business rules in services",
				terms: [
					"business",
					"domain",
					"service",
					"reus",
					"test",
					"database",
					"logic",
				],
				missingDetail:
					"keeping reusable, testable business logic inside services",
			},
		],
	},
	"fs-q3": {
		kind: "text",
		areaId: "api-contracts",
		concept: "Validation error contracts",
		strengthHeadline: "API contracts",
		strengthFeedback:
			"You selected an appropriate 4xx status code and structured per-field error details for the UI.",
		weaknessHeadline: "Validation error responses",
		weaknessSummary:
			"Your answer did not include both a 4xx status code and structured field-level error messages.",
		missingConceptHeadline: "Structured field errors",
		missingConceptDetail:
			"Returning a consistent field-to-message error map lets the UI highlight the exact invalid inputs.",
		communicationHeadline: "Explain your contract choices",
		communicationTerseFeedback:
			"Show both the HTTP status code (400 or 422) and an example JSON error shape.",
		priorityTitle: "Consistent API error contracts",
		priorityReason:
			"Your answer gave an incomplete validation error format for the client.",
		practiceNext:
			"Design a 422/400 JSON payload that maps each invalid field name to a clear message.",
		keyIdeas: [
			{
				label: "400 or 422 status code",
				terms: ["400", "422", "bad request", "unprocessable"],
				missingDetail: "returning 400 or 422 for validation errors",
			},
			{
				label: "per-field error payload",
				terms: ["field", "json", "errors", "message", "code", "map", "array"],
				missingDetail: "returning structured per-field messages in JSON",
			},
		],
	},
	"fs-q4": {
		kind: "text",
		areaId: "databases",
		concept: "Checkout transactions",
		strengthHeadline: "Database reliability",
		strengthFeedback:
			"You clearly explained rolling back both order creation and inventory updates when checkout fails.",
		weaknessHeadline: "Database transactions",
		weaknessSummary:
			"In question 4, you described the checkout failure but missed rolling back the inventory and order writes.",
		missingConceptHeadline: "Atomic rollback",
		missingConceptDetail:
			"Without a rollback, inventory can be decremented even though the order never completed.",
		communicationHeadline: "Trace state after failure",
		communicationTerseFeedback:
			"State explicitly what happens to both the order row and stock count when an error occurs.",
		priorityTitle: "Database transactions",
		priorityReason: "You missed the rollback step in question 4.",
		practiceNext:
			"Trace an order + inventory transaction step by step when payment fails midway.",
		keyIdeas: [
			{
				label: "rolling back writes",
				terms: ["rollback", "roll back", "revert", "undo", "abort"],
				missingDetail: "rolling back uncommitted changes",
			},
			{
				label: "atomicity across order and inventory",
				terms: [
					"atomic",
					"all or nothing",
					"inventory",
					"stock",
					"consisten",
					"commit",
				],
				missingDetail: "keeping order and inventory counts consistent together",
			},
		],
	},
	"fs-q5": {
		kind: "text",
		areaId: "api-contracts",
		concept: "Optimistic vs pessimistic updates",
		strengthHeadline: "Client-server synchronization",
		strengthFeedback:
			"You weighed responsiveness against rollback risk and gave sensible examples for each pattern.",
		weaknessHeadline: "Optimistic UI trade-offs",
		weaknessSummary:
			"Your answer missed handling rollback when an optimistic update fails on the server.",
		missingConceptHeadline: "Optimistic rollback handling",
		missingConceptDetail:
			"Optimistic UI must revert cleanly on error and should be avoided for high-stakes actions like payments.",
		communicationHeadline: "Include risk examples",
		communicationTerseFeedback:
			"Contrast a low-risk action (like toggling a bookmark) with a high-stakes action (like checkout).",
		priorityTitle: "Optimistic vs server-confirmed UI",
		priorityReason:
			"Your comparison missed failure rollback or when to wait for the server.",
		practiceNext:
			"Compare a bookmark toggle vs a payment submit and explain which should wait for server confirmation.",
		keyIdeas: [
			{
				label: "instant UI update with rollback on error",
				terms: ["optimistic", "instant", "rollback", "revert", "undo", "fail"],
				missingDetail:
					"updating immediately and reverting if the server rejects it",
			},
			{
				label: "waiting for critical operations",
				terms: ["payment", "checkout", "critical", "confirm", "truth", "wait"],
				missingDetail: "waiting for server confirmation on critical mutations",
			},
		],
	},
	"fs-q6": {
		kind: "text",
		areaId: "auth",
		concept: "HttpOnly cookies & XSS/CSRF",
		strengthHeadline: "Authentication security",
		strengthFeedback:
			"You explained XSS protection from HttpOnly cookies and noted CSRF defenses clearly.",
		weaknessHeadline: "Session storage security",
		weaknessSummary:
			"Your answer missed either why HttpOnly protects against XSS or the CSRF trade-off cookies introduce.",
		missingConceptHeadline: "XSS vs CSRF trade-off",
		missingConceptDetail:
			"HttpOnly blocks JavaScript/XSS token theft, while cookies require SameSite or CSRF protection.",
		communicationHeadline: "Explain the security threat",
		communicationTerseFeedback:
			"Name the specific attack prevented (XSS) and the one to defend against (CSRF).",
		priorityTitle: "Session cookie security",
		priorityReason:
			"Your answer did not cover both XSS protection and CSRF mitigation.",
		practiceNext:
			"Compare how XSS affects localStorage vs HttpOnly cookies, and how SameSite helps.",
		keyIdeas: [
			{
				label: "XSS protection via HttpOnly",
				terms: ["xss", "javascript", "script", "read", "steal", "httponly"],
				missingDetail:
					"blocking client-side JavaScript from reading the token during XSS",
			},
			{
				label: "CSRF trade-off and SameSite",
				terms: [
					"csrf",
					"samesite",
					"cross-site",
					"cookie",
					"cors",
					"credentials",
				],
				missingDetail: "managing CSRF and SameSite/CORS settings",
			},
		],
	},
	"fs-q7": {
		kind: "text",
		areaId: "databases",
		concept: "Referential integrity",
		strengthHeadline: "Relational data modeling",
		strengthFeedback:
			"You explained how database-enforced foreign keys prevent orphan records across all writers.",
		weaknessHeadline: "Relational constraints",
		weaknessSummary:
			"Your answer did not explain why database constraints still matter when multiple scripts or concurrent requests write data.",
		missingConceptHeadline: "Database-enforced integrity",
		missingConceptDetail:
			"App checks can be skipped by migrations, race conditions, or another service; foreign keys enforce integrity at the source.",
		communicationHeadline: "Give concrete failure cases",
		communicationTerseFeedback:
			"Mention one scenario like a race condition or manual SQL script that bypasses app code.",
		priorityTitle: "Relational data integrity",
		priorityReason:
			"Your explanation missed why app-level checks alone are not enough.",
		practiceNext:
			"Describe how an orphaned order row could happen without a foreign key constraint.",
		keyIdeas: [
			{
				label: "preventing orphaned rows",
				terms: [
					"orphan",
					"invalid",
					"referential",
					"integrity",
					"consisten",
					"exist",
				],
				missingDetail: "preventing orphaned or invalid references",
			},
			{
				label: "protecting beyond one app service",
				terms: [
					"race",
					"concurrent",
					"script",
					"migration",
					"bug",
					"other service",
					"direct",
				],
				missingDetail:
					"enforcing rules even during race conditions or direct DB changes",
			},
		],
	},
	"fs-q8": {
		kind: "text",
		areaId: "debugging",
		concept: "End-to-end request tracing",
		strengthHeadline: "End-to-end debugging",
		strengthFeedback:
			"You traced the failure cleanly from browser Network inspection through server logs and database queries.",
		weaknessHeadline: "End-to-end debugging",
		weaknessSummary:
			"Your troubleshooting steps only checked one layer instead of isolating client, network, API, and DB.",
		missingConceptHeadline: "Cross-layer isolation",
		missingConceptDetail:
			"Checking the browser Network tab first immediately splits frontend bugs from backend 4xx/5xx failures.",
		communicationHeadline: "Order your triage steps",
		communicationTerseFeedback:
			"Walk step by step from the Network request status to server logs and database state.",
		priorityTitle: "End-to-end debugging",
		priorityReason:
			"Your plan missed inspecting network responses or correlating server logs.",
		practiceNext:
			"Write a 3-step checklist to isolate whether a failed Save action broke in UI, API, or DB.",
		keyIdeas: [
			{
				label: "checking browser Network/Console",
				terms: [
					"network",
					"devtools",
					"console",
					"status",
					"payload",
					"response",
				],
				missingDetail: "checking the Network tab request and response status",
			},
			{
				label: "checking server logs and DB",
				terms: ["log", "stack", "server", "database", "query", "sql"],
				missingDetail: "tracing the request in server logs and database errors",
			},
		],
	},
	"fs-q9": {
		kind: "text",
		areaId: "frontend-ui",
		concept: "Client cache invalidation",
		strengthHeadline: "Frontend state synchronization",
		strengthFeedback:
			"You clearly explained invalidating or updating the shared client cache after a mutation succeeds.",
		weaknessHeadline: "Client cache invalidation",
		weaknessSummary:
			"Your answer relied on a full reload or duplicated local state instead of updating shared query cache.",
		missingConceptHeadline: "Cache invalidation after mutations",
		missingConceptDetail:
			"Invalidating or updating the shared user query key keeps the header and form synchronized without reloading.",
		communicationHeadline: "Be specific about state sync",
		communicationTerseFeedback:
			"Explain how both the form and header read from the same source of truth.",
		priorityTitle: "Client cache synchronization",
		priorityReason:
			"Your answer did not explain updating shared cached state after a mutation.",
		practiceNext:
			"Describe how invalidating a query key updates every component displaying the user's name.",
		keyIdeas: [
			{
				label: "shared state or query cache",
				terms: [
					"cache",
					"invalidate",
					"refetch",
					"query",
					"shared",
					"context",
					"store",
				],
				missingDetail:
					"invalidating or updating the shared query cache on mutation success",
			},
			{
				label: "avoiding full page reload",
				terms: [
					"without reload",
					"update",
					"sync",
					"header",
					"source of truth",
				],
				missingDetail: "keeping multiple components in sync automatically",
			},
		],
	},

	// ── Data Analyst ─────────────────────────────────────────────────────
	"da-q1": {
		kind: "text",
		areaId: "sql",
		concept: "SQL join semantics",
		strengthHeadline: "SQL querying",
		strengthFeedback:
			"You clearly explained how LEFT JOIN preserves customers with zero orders while INNER JOIN excludes them.",
		weaknessHeadline: "SQL join accuracy",
		weaknessSummary:
			"Your answer missed how INNER JOIN drops customers with zero orders and skews averages.",
		missingConceptHeadline: "Zero-order rows in LEFT JOIN",
		missingConceptDetail:
			"You did not mention preserving unmatched rows or using COUNT(o.id) instead of COUNT(*).",
		communicationHeadline: "State metric impact",
		communicationTerseFeedback:
			"Explain how dropping unmatched customers changes total customer counts and average orders.",
		priorityTitle: "SQL join behavior",
		priorityReason:
			"Your answer missed how join choice changes zero-order customer counts.",
		practiceNext:
			"Write a LEFT JOIN query counting orders per customer and compare COUNT(*) vs COUNT(o.id).",
		keyIdeas: [
			{
				label: "LEFT JOIN keeps unmatched customers",
				terms: [
					"left join",
					"zero",
					"no order",
					"unmatched",
					"all customer",
					"null",
				],
				missingDetail: "LEFT JOIN keeping customers who have zero orders",
			},
			{
				label: "INNER JOIN drops unmatched rows",
				terms: ["inner join", "only", "match", "exclude", "drop"],
				missingDetail: "INNER JOIN excluding customers without orders",
			},
		],
	},
	"da-q2": {
		kind: "text",
		areaId: "cleaning",
		concept: "Pre-aggregation data cleaning",
		strengthHeadline: "Data cleaning rigor",
		strengthFeedback:
			"You checked for duplicate rows, null values, and standardized timestamps/timezones before summing revenue.",
		weaknessHeadline: "Data cleaning checks",
		weaknessSummary:
			"Your checklist missed one of the core pitfalls: duplicates, missing values, or inconsistent date formats.",
		missingConceptHeadline: "Deduplication and date normalization",
		missingConceptDetail:
			"Duplicate order IDs inflate revenue and inconsistent date formats or timezones shift monthly buckets.",
		communicationHeadline: "Explain why each check matters",
		communicationTerseFeedback:
			"Tie each cleaning check to the specific reporting error it prevents.",
		priorityTitle: "Revenue data cleaning",
		priorityReason:
			"Your checklist omitted key deduplication or date-normalization checks.",
		practiceNext:
			"Write three SQL checks to catch duplicate order IDs, null amounts, and invalid dates.",
		keyIdeas: [
			{
				label: "deduplicating records",
				terms: ["duplicate", "distinct", "unique", "double"],
				missingDetail: "catching duplicate order records",
			},
			{
				label: "handling nulls and formats",
				terms: [
					"null",
					"missing",
					"date",
					"timezone",
					"format",
					"currency",
					"type",
				],
				missingDetail: "handling null amounts and inconsistent date formats",
			},
		],
	},
	"da-q3": {
		kind: "text",
		areaId: "metrics",
		concept: "Metric governance",
		strengthHeadline: "Business metrics",
		strengthFeedback:
			"You spotted why conflicting filters or event definitions diverge and how to document one shared KPI.",
		weaknessHeadline: "Metric alignment",
		weaknessSummary:
			"Your answer did not explain concrete reasons numbers diverge such as time windows, filters, or event definitions.",
		missingConceptHeadline: "Canonical KPI specification",
		missingConceptDetail:
			"Teams must align on exact qualifying events, time windows, deduplication keys, and test accounts to exclude.",
		communicationHeadline: "Be specific about metric rules",
		communicationTerseFeedback:
			"Name two exact filter differences (like timezone or qualifying action) that cause mismatched counts.",
		priorityTitle: "Metric definition alignment",
		priorityReason:
			"Your answer missed concrete filter or definition causes of KPI drift.",
		practiceNext:
			"Write a 3-bullet specification for Weekly Active Users including qualifying event and exclusions.",
		keyIdeas: [
			{
				label: "conflicting filters or event rules",
				terms: [
					"filter",
					"window",
					"timezone",
					"event",
					"login",
					"bot",
					"test",
					"definition",
				],
				missingDetail:
					"different qualifying events, time windows, or excluded accounts",
			},
			{
				label: "shared documented definition",
				terms: [
					"document",
					"single source",
					"align",
					"agree",
					"view",
					"shared",
					"sql",
				],
				missingDetail:
					"documenting and sharing one canonical query or metric spec",
			},
		],
	},
	"da-q4": {
		kind: "text",
		areaId: "statistics",
		concept: "Mean vs median under skew",
		strengthHeadline: "Statistical reasoning",
		strengthFeedback:
			"You clearly explained how extreme outliers skew the mean while the median better represents typical orders.",
		weaknessHeadline: "Skewed distributions",
		weaknessSummary:
			"In question 4, you named the median without explaining how large outliers pull the mean upward.",
		missingConceptHeadline: "Outlier sensitivity of the mean",
		missingConceptDetail:
			"A handful of huge enterprise orders inflate the arithmetic mean above what most customers actually spend.",
		communicationHeadline: "Explain your reasoning",
		communicationTerseFeedback:
			"Show with a simple 5-number example why the mean moves more than the median.",
		priorityTitle: "Mean vs median interpretation",
		priorityReason:
			"Your answer in question 4 missed how skew distorts the average.",
		practiceNext:
			"Compare the mean and median of [20, 25, 30, 35, 500] and explain which reflects a typical order.",
		keyIdeas: [
			{
				label: "outliers pulling the mean upward",
				terms: [
					"outlier",
					"skew",
					"pull",
					"inflate",
					"extreme",
					"enterprise",
					"large",
				],
				missingDetail: "extreme values pulling the mean upward",
			},
			{
				label: "median representing typical middle value",
				terms: ["median", "middle", "typical", "50th", "robust", "resistant"],
				missingDetail: "the median staying resistant to outliers",
			},
		],
	},
	"da-q5": {
		kind: "text",
		areaId: "sql",
		concept: "WHERE vs HAVING",
		strengthHeadline: "SQL querying",
		strengthFeedback:
			"You accurately contrasted row-level filtering with WHERE against post-aggregation filtering with HAVING.",
		weaknessHeadline: "Aggregate filtering",
		weaknessSummary:
			"Your comparison did not clearly state that WHERE runs before GROUP BY while HAVING filters grouped results.",
		missingConceptHeadline: "SQL execution order",
		missingConceptDetail:
			"WHERE filters individual rows before grouping; HAVING filters aggregated groups like COUNT(*) > 5.",
		communicationHeadline: "Add a short SQL example",
		communicationTerseFeedback:
			"Include one short WHERE condition and one HAVING aggregate condition to make the contrast clear.",
		priorityTitle: "SQL WHERE vs HAVING",
		priorityReason:
			"The execution order between WHERE, GROUP BY, and HAVING was unclear.",
		practiceNext:
			"Write one query using WHERE status = 'paid' and HAVING SUM(amount) > 1000.",
		keyIdeas: [
			{
				label: "WHERE filters rows before GROUP BY",
				terms: ["before", "row", "where", "individual"],
				missingDetail: "WHERE filtering individual rows before grouping",
			},
			{
				label: "HAVING filters aggregated groups",
				terms: ["after", "group", "aggregate", "sum", "count", "avg", "having"],
				missingDetail: "HAVING filtering aggregated groups after GROUP BY",
			},
		],
	},
	"da-q6": {
		kind: "text",
		areaId: "visualization",
		concept: "Time-series chart selection",
		strengthHeadline: "Visual storytelling",
		strengthFeedback:
			"You chose a multi-series line chart and explained clearly why it highlights trends across channels.",
		weaknessHeadline: "Chart selection",
		weaknessSummary:
			"Your answer did not clearly justify a multi-line chart for comparing continuous weekly trends across channels.",
		missingConceptHeadline: "Trend comparison encoding",
		missingConceptDetail:
			"A line chart with one clearly labeled line per channel lets leaders compare slopes and changes over time at a glance.",
		communicationHeadline: "Justify visual choices",
		communicationTerseFeedback:
			"Explain why your chosen chart communicates trends faster than alternatives like stacked bars or pie charts.",
		priorityTitle: "Chart selection for trends",
		priorityReason:
			"Your answer did not clearly connect the chart type to comparing trends over time.",
		practiceNext:
			"Explain in two sentences why a multi-line chart beats a pie chart for weekly conversion rates.",
		keyIdeas: [
			{
				label: "choosing a line chart",
				terms: ["line chart", "line graph", "multi-line", "time series"],
				missingDetail: "selecting a multi-line chart for time-series trends",
			},
			{
				label: "comparing trends across channels",
				terms: ["trend", "over time", "week", "channel", "compare", "slope"],
				missingDetail: "comparing trends across the three channels over time",
			},
		],
	},
	"da-q7": {
		kind: "text",
		areaId: "metrics",
		concept: "Funnel drop-off diagnosis",
		strengthHeadline: "Business metrics",
		strengthFeedback:
			"You segmented the funnel by step, device, and payment/channel to isolate where conversion fell.",
		weaknessHeadline: "Funnel diagnosis",
		weaknessSummary:
			"Your investigation stayed at the overall conversion number without slicing by funnel step or segment.",
		missingConceptHeadline: "Step-level funnel segmentation",
		missingConceptDetail:
			"Breaking down drop-offs by checkout step, device/browser, and payment method reveals whether a specific failure drove the dip.",
		communicationHeadline: "Prioritize your cuts",
		communicationTerseFeedback:
			"List the first 2–3 dimensions you would slice by and what each would rule in or out.",
		priorityTitle: "Funnel drop-off analysis",
		priorityReason:
			"Your answer missed slicing conversion by checkout step and user segment.",
		practiceNext:
			"List four dimensions to slice when checkout conversion drops while traffic stays flat.",
		keyIdeas: [
			{
				label: "funnel step breakdown",
				terms: ["step", "stage", "cart", "payment", "shipping", "funnel"],
				missingDetail: "pinpointing which checkout step dropped",
			},
			{
				label: "segmenting by device, channel, or region",
				terms: [
					"device",
					"mobile",
					"browser",
					"channel",
					"segment",
					"cohort",
					"payment method",
				],
				missingDetail:
					"segmenting by device, browser, channel, or payment method",
			},
		],
	},
	"da-q8": {
		kind: "text",
		areaId: "validation",
		concept: "Data anomaly reconciliation",
		strengthHeadline: "Data validation",
		strengthFeedback:
			"You checked for duplicate rows, bad joins, and reconciled totals against the source transactional table.",
		weaknessHeadline: "Data reconciliation",
		weaknessSummary:
			"Your investigation missed checking for join fan-out or reconciling against raw source transactions.",
		missingConceptHeadline: "Join fan-out and source reconciliation",
		missingConceptDetail:
			"A sudden 2x jump after a pipeline change often comes from duplicate loads or a many-to-many join; reconcile row counts against source data.",
		communicationHeadline: "Structure validation steps",
		communicationTerseFeedback:
			"Walk through checking row counts, duplicate keys, join logic, and source totals.",
		priorityTitle: "Data anomaly checks",
		priorityReason:
			"Your answer missed duplicate-key checks and source-table reconciliation.",
		practiceNext:
			"Write a reconciliation query comparing pipeline revenue and distinct order counts against the raw orders table.",
		keyIdeas: [
			{
				label: "checking duplicates or join fan-out",
				terms: [
					"duplicate",
					"join",
					"fan-out",
					"twice",
					"row count",
					"distinct",
				],
				missingDetail: "checking for duplicate ingestion or join fan-out",
			},
			{
				label: "reconciling against source data",
				terms: [
					"source",
					"raw",
					"reconcil",
					"compare",
					"pipeline",
					"diff",
					"upstream",
				],
				missingDetail:
					"reconciling totals against raw source tables and pipeline changes",
			},
		],
	},
	"da-q9": {
		kind: "text",
		areaId: "cleaning",
		concept: "Outlier judgment",
		strengthHeadline: "Data cleaning rigor",
		strengthFeedback:
			"You distinguished data-entry errors from real extreme values instead of blindly deleting outliers.",
		weaknessHeadline: "Handling outliers",
		weaknessSummary:
			"Your answer did not separate genuine extreme records from corrupted data or mention documenting exclusions.",
		missingConceptHeadline: "Distinguishing errors vs real extremes",
		missingConceptDetail:
			"Never delete outliers automatically: verify whether they are bugs or real high-value events, and document any exclusion.",
		communicationHeadline: "Explain your decision rule",
		communicationTerseFeedback:
			"State how you investigate an outlier before deciding to keep, segment, or exclude it.",
		priorityTitle: "Outlier handling decisions",
		priorityReason:
			"Your answer missed distinguishing real extreme values from bad data.",
		practiceNext:
			"Give one example of an outlier you should remove and one you should keep and explain.",
		keyIdeas: [
			{
				label: "not deleting blindly",
				terms: ["no", "not automatically", "investigate", "verify", "check"],
				missingDetail: "investigating outliers before removing them",
			},
			{
				label: "errors vs genuine extreme values",
				terms: [
					"error",
					"bug",
					"real",
					"valid",
					"legitimate",
					"genuine",
					"segment",
					"document",
				],
				missingDetail:
					"separating corrupted values from real extreme business events",
			},
		],
	},
};

/*
 * MOCK EVALUATION DATA — read only by the mock diagnostic service.
 * Never import this file from UI components: answers must not be exposed during the assessment.
 */

export type QuestionRubric =
	| { kind: "choice"; correctOptionId: string; concept: string; advice: string }
	| {
			kind: "text";
			concept: string;
			advice: string;
			/** Key ideas a strong answer mentions. Each idea matches if any of its terms appear. */
			keyIdeas: { label: string; terms: string[] }[];
	  };

export const diagnosticRubrics: Record<string, QuestionRubric> = {
	"fe-q1": {
		kind: "choice",
		correctOptionId: "b",
		concept: "Grid template areas",
		advice:
			"Rebuild a dashboard layout with CSS Grid areas, then with Flexbox, and compare.",
	},
	"fe-q2": {
		kind: "choice",
		correctOptionId: "c",
		concept: "Landmark elements",
		advice:
			"Audit a page's landmarks with a screen reader rotor and replace generic containers.",
	},
	"fe-q3": {
		kind: "text",
		concept: "Flexbox alignment",
		advice:
			"Practice explaining layout choices with one-dimensional vs two-dimensional examples.",
		keyIdeas: [
			{
				label: "one-dimensional vs two-dimensional layout",
				terms: [
					"one-dimensional",
					"one dimension",
					"1d",
					"two-dimensional",
					"two dimension",
					"2d",
				],
			},
			{ label: "rows and columns", terms: ["row", "column"] },
			{
				label: "content-driven vs layout-driven sizing",
				terms: ["content", "track", "template"],
			},
			{
				label: "a concrete layout example",
				terms: [
					"navbar",
					"nav bar",
					"card",
					"gallery",
					"dashboard",
					"toolbar",
					"example",
				],
			},
		],
	},
	"fe-q4": {
		kind: "choice",
		correctOptionId: "b",
		concept: "Closures",
		advice:
			"Trace closure behavior with var, let and IIFEs inside loops and timers.",
	},
	"fe-q5": {
		kind: "choice",
		correctOptionId: "c",
		concept: "async/await",
		advice:
			"Refactor promise chains to async/await and back, explaining each step's timing.",
	},
	"fe-q6": {
		kind: "text",
		concept: "Event loop and task queues",
		advice:
			"Draw the call stack, task queue and microtask queue for short snippets, then explain them aloud.",
		keyIdeas: [
			{ label: "the call stack", terms: ["call stack", "stack"] },
			{
				label: "the task or callback queue",
				terms: ["queue", "task", "callback"],
			},
			{ label: "the event loop", terms: ["event loop", "loop"] },
			{
				label: "synchronous code finishing first",
				terms: ["synchronous", "sync", "finish", "empty"],
			},
		],
	},
	"fe-q7": {
		kind: "choice",
		correctOptionId: "b",
		concept: "useEffect dependencies",
		advice:
			"Predict effect timing for different dependency arrays before running the code.",
	},
	"fe-q8": {
		kind: "text",
		concept: "useState and immutability",
		advice:
			"Practice state updates with new arrays and objects using spread, map and filter.",
		keyIdeas: [
			{ label: "mutating existing state", terms: ["mutat", "push", "modif"] },
			{
				label: "same array reference",
				terms: ["reference", "same array", "same object", "identity"],
			},
			{
				label: "creating a new array",
				terms: ["new array", "spread", "...", "concat", "copy"],
			},
			{
				label: "React comparing state to decide re-render",
				terms: ["re-render", "rerender", "render", "compare", "object.is"],
			},
		],
	},
	"fe-q9": {
		kind: "text",
		concept: "Loading, empty and error states",
		advice:
			"Design a data-fetching component that handles loading, empty, error and retry states explicitly.",
		keyIdeas: [
			{ label: "a loading state", terms: ["loading", "spinner", "skeleton"] },
			{
				label: "an error state with retry",
				terms: ["error", "retry", "try again", "fail"],
			},
			{
				label: "an empty state",
				terms: ["empty", "no products", "no results", "nothing"],
			},
			{
				label: "timeouts or caching for slow responses",
				terms: ["timeout", "cache", "abort", "slow"],
			},
		],
	},
	"be-q1": {
		kind: "choice",
		correctOptionId: "b",
		concept: "Status codes",
		advice:
			"Map common API operations to status codes and justify each choice.",
	},
	"be-q2": {
		kind: "choice",
		correctOptionId: "b",
		concept: "Non-blocking I/O",
		advice:
			"Compare blocking and non-blocking file reads and observe request latency.",
	},
	"be-q3": {
		kind: "text",
		concept: "Worker threads",
		advice:
			"Profile a CPU-bound endpoint, then move the work to a worker thread or queue.",
		keyIdeas: [
			{
				label: "the single-threaded event loop",
				terms: ["single thread", "single-thread", "one thread", "event loop"],
			},
			{
				label: "blocking other requests",
				terms: ["block", "wait", "latency", "queue"],
			},
			{
				label: "worker threads or background jobs",
				terms: ["worker", "child process", "background", "queue", "offload"],
			},
			{
				label: "measuring or profiling",
				terms: ["profil", "measure", "benchmark", "monitor"],
			},
		],
	},
	"be-q4": {
		kind: "choice",
		correctOptionId: "c",
		concept: "Idempotency",
		advice:
			"Classify HTTP methods by safety and idempotency with retry scenarios.",
	},
	"be-q5": {
		kind: "text",
		concept: "Cursor pagination",
		advice:
			"Implement both pagination styles over a large table and compare consistency under inserts.",
		keyIdeas: [
			{
				label: "offset/limit mechanics",
				terms: ["offset", "limit", "skip", "page number"],
			},
			{
				label: "cursor or keyset mechanics",
				terms: ["cursor", "keyset", "last id", "after"],
			},
			{
				label: "performance on large datasets",
				terms: ["performance", "slow", "large", "scan"],
			},
			{
				label: "consistency when data changes",
				terms: ["consisten", "duplicate", "skip", "insert", "change"],
			},
		],
	},
	"be-q6": {
		kind: "text",
		concept: "Schema validation",
		advice:
			"Design a PATCH endpoint with schema validation, ownership checks and a consistent error envelope.",
		keyIdeas: [
			{ label: "a PATCH request for partial updates", terms: ["patch"] },
			{
				label: "request validation",
				terms: ["validat", "schema", "zod", "joi"],
			},
			{
				label: "authentication or ownership checks",
				terms: ["auth", "owner", "401", "403", "forbidden", "session", "token"],
			},
			{
				label: "specific error responses",
				terms: ["400", "404", "422", "error"],
			},
		],
	},
	"be-q7": {
		kind: "choice",
		correctOptionId: "a",
		concept: "Query plans",
		advice: "Use EXPLAIN to compare queries before and after adding an index.",
	},
	"be-q8": {
		kind: "choice",
		correctOptionId: "b",
		concept: "Joins",
		advice:
			"Write queries with INNER and LEFT joins and predict row counts before running them.",
	},
	"be-q9": {
		kind: "text",
		concept: "Atomicity",
		advice:
			"Model a payment flow with BEGIN, COMMIT and ROLLBACK and test failure midway.",
		keyIdeas: [
			{
				label: "all-or-nothing atomicity",
				terms: ["atomic", "all or nothing", "all-or-nothing"],
			},
			{
				label: "commit and rollback",
				terms: ["commit", "rollback", "roll back"],
			},
			{
				label: "consistency of related records",
				terms: ["consisten", "integrity", "partial"],
			},
		],
	},
};

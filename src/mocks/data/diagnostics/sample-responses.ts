/** Synthetic learner answers used to build seeded scenarios through the same report generator. */
export const sampleResponses: Record<
	string,
	Record<string, { text: string }>
> = {
	"backend-developer": {
		"be-q1": {
			text: "Validating input early before business logic prevents invalid values and errors from reaching core calculations.",
		},
		"be-q2": {
			text: "The server matches the HTTP method and path to a route, runs middleware for auth and validation, executes the handler logic against the database, and returns a JSON response with headers and a status code.",
		},
		"be-q3": {
			text: "201 Created.",
		},
		"be-q4": {
			text: "The payment fails halfway through, so the order payment does not finish and the customer sees a payment failure.",
		},
		"be-q5": {
			text: "Offset pagination uses limit and offset so users can jump to page numbers, but it gets slow on large tables and can show duplicate rows when new items are inserted. Cursor pagination uses a stable last ID pointer, staying fast and consistent on real-time feeds.",
		},
		"be-q6": {
			text: "The server should check the user's role in middleware to confirm they have customer permissions to edit orders.",
		},
		"be-q7": {
			text: "An index makes database queries faster when searching on that column.",
		},
		// be-q8 intentionally left unanswered in the default seeded scenario so Debugging stays Not assessed.
		"be-q9": {
			text: "Because Node.js runs on a single-threaded event loop, CPU-heavy work blocks other requests and increases latency. Offload the task to worker threads or a background job queue.",
		},
	},
	"frontend-developer": {
		"fe-q1": {
			text: "Flexbox is one-dimensional for rows or columns like a navbar or toolbar. CSS Grid is two-dimensional and controls rows and columns together, which fits a dashboard or card gallery.",
		},
		"fe-q2": {
			text: "Semantic elements like nav, main, and button give built-in keyboard focus, screen reader landmarks, and clear document structure without extra boilerplate.",
		},
		"fe-q3": {
			text: "Because setTimeout waits in a queue until the synchronous code finishes.",
		},
		"fe-q4": {
			text: "Calling push modifies the existing list, so the screen does not show the new item.",
		},
		"fe-q5": {
			text: "A closure lets an inner function remember variables from its outer lexical scope. With var, all loop callbacks share one function-scoped variable, whereas let creates a fresh block binding per iteration.",
		},
		"fe-q6": {
			text: "Close the modal when the user clicks the backdrop or presses the Escape button.",
		},
		"fe-q7": {
			text: "Show a loading skeleton while fetching, an error message with a retry button when the request fails, and a helpful empty state when a category has no products.",
		},
		// fe-q8 intentionally left unanswered so Debugging stays Not assessed.
		"fe-q9": {
			text: "Use AbortController in a cleanup function to cancel in-flight requests and ignore stale responses that do not match the latest search query.",
		},
	},
};

/** Question IDs flagged in seeded scenarios. */
export const sampleFlaggedQuestionIds: Record<string, string[]> = {
	"backend-developer": ["be-q6"],
	"frontend-developer": ["fe-q6"],
};

/** Number of questions answered in the "assessment in progress" dev scenario (lands on Question 4 of 9). */
export const draftScenarioAnsweredCount = 3;

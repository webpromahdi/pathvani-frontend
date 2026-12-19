import type { DiagnosticAssessment } from "@/api/contracts/learner/diagnostic";

/**
 * Curated learner-facing Skill Test definitions (9 written-answer questions per track).
 * Evaluation rubrics live separately in `rubrics.ts` and are read only by the mock service.
 * Additional selectable Career Tracks are synthesized role-specifically via `track-assessment-builder.ts`.
 */
export const diagnosticAssessments: DiagnosticAssessment[] = [
	{
		id: "diag-backend-v2",
		careerTrackSlug: "backend-developer",
		title: "Backend Developer Skill Test",
		version: "2.0.0",
		description:
			"A baseline assessment of the programming, server, API, database, access control, and debugging fundamentals required for Backend Developer roles.",
		estimatedMinutes: 25,
		timeLimitMinutes: null,
		skillCategories: [
			{
				id: "server-fundamentals",
				name: "Server fundamentals",
				description:
					"Programming basics, HTTP request handling, runtime, and debugging.",
			},
			{
				id: "api-design",
				name: "API design",
				description: "Status codes, resource design, and pagination.",
			},
			{
				id: "data",
				name: "Data & persistence",
				description: "Transactions, schema integrity, and indexing.",
			},
			{
				id: "security-scale",
				name: "Security & scale",
				description: "Authentication, authorization, and resource ownership.",
			},
		],
		questionFormats: [
			"short_explanation",
			"conceptual_comparison",
			"technical_reasoning",
			"role_scenario",
		],
		questions: [
			{
				id: "be-q1",
				skillId: "server-fundamentals",
				areaId: "programming",
				topic: "Input validation & functions",
				format: "short_explanation",
				prompt:
					"Why should a backend function validate input arguments before running business logic? Give a brief example.",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "be-q2",
				skillId: "server-fundamentals",
				areaId: "servers",
				topic: "HTTP request lifecycle",
				format: "short_explanation",
				prompt:
					"How does a backend server handle an incoming HTTP request from receiving it to returning a response?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "be-q3",
				skillId: "api-design",
				areaId: "apis",
				topic: "HTTP status codes",
				format: "short_explanation",
				prompt:
					"A client sends a POST request to create a new order. Which HTTP status code should the API return, and why does it fit better than 200 OK?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 18,
					maxLength: 2000,
				},
			},
			{
				id: "be-q4",
				skillId: "data",
				areaId: "databases",
				topic: "Database transactions",
				format: "short_explanation",
				prompt:
					"What happens to an order if the payment fails halfway through a database transaction?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "be-q5",
				skillId: "api-design",
				areaId: "apis",
				topic: "API pagination",
				format: "conceptual_comparison",
				prompt:
					"Compare offset-based and cursor-based pagination. What are the trade-offs, and when would you choose each?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 25,
					maxLength: 2000,
				},
			},
			{
				id: "be-q6",
				skillId: "security-scale",
				areaId: "access-control",
				topic: "Resource ownership",
				format: "role_scenario",
				prompt:
					"A signed-in customer sends PATCH /orders/42 to update an order. Beyond checking their role, how should the server decide whether to allow the change?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "be-q7",
				skillId: "data",
				areaId: "databases",
				topic: "Database indexing",
				format: "short_explanation",
				prompt:
					"What trade-offs should you weigh before adding an index to a frequently queried database column?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "be-q8",
				skillId: "server-fundamentals",
				areaId: "debugging",
				topic: "Debugging server errors",
				format: "role_scenario",
				prompt:
					"After a deployment, one API endpoint starts returning 500 Internal Server Error for some users. What steps would you take to isolate the root cause?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 25,
					maxLength: 2000,
				},
			},
			{
				id: "be-q9",
				skillId: "server-fundamentals",
				areaId: "servers",
				topic: "Server concurrency",
				format: "technical_reasoning",
				prompt:
					"Why can CPU-heavy work inside a request handler slow down every other request on the same Node.js server, and how would you prevent that?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 25,
					maxLength: 2000,
				},
			},
		],
	},
	{
		id: "diag-frontend-v2",
		careerTrackSlug: "frontend-developer",
		title: "Frontend Developer Skill Test",
		version: "2.0.0",
		description:
			"A baseline assessment of the HTML, CSS, JavaScript, React components, data fetching, accessibility, and debugging fundamentals required for Frontend Developer roles.",
		estimatedMinutes: 25,
		timeLimitMinutes: null,
		skillCategories: [
			{
				id: "web-foundations",
				name: "Web foundations",
				description: "Semantic HTML and responsive CSS layout.",
			},
			{
				id: "javascript",
				name: "JavaScript & TypeScript",
				description: "Language behavior, closures, and asynchronous code.",
			},
			{
				id: "react",
				name: "React",
				description:
					"Components, state immutability, effects, and data fetching.",
			},
			{
				id: "quality",
				name: "Quality & delivery",
				description: "Accessibility and frontend debugging.",
			},
		],
		questionFormats: [
			"short_explanation",
			"conceptual_comparison",
			"technical_reasoning",
			"code_analysis",
			"role_scenario",
		],
		questions: [
			{
				id: "fe-q1",
				skillId: "web-foundations",
				areaId: "html-css",
				topic: "Flexbox vs CSS Grid",
				format: "conceptual_comparison",
				prompt:
					"Compare Flexbox and CSS Grid. When would you choose each one, and what layout suits each best?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 22,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q2",
				skillId: "web-foundations",
				areaId: "html-css",
				topic: "Semantic HTML",
				format: "short_explanation",
				prompt:
					"Why should you use semantic HTML elements like <nav>, <main>, and <button> instead of styled <div> elements?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 18,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q3",
				skillId: "javascript",
				areaId: "javascript",
				topic: "Event loop & async code",
				format: "technical_reasoning",
				prompt:
					"Why does a callback scheduled with setTimeout(fn, 0) run after the surrounding synchronous code finishes?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q4",
				skillId: "react",
				areaId: "components",
				topic: "React state immutability",
				format: "code_analysis",
				prompt:
					"Calling add() does not update the rendered list. Explain why, and describe how you would fix it.",
				code: {
					language: "jsx",
					content:
						"function TodoList() {\n  const [items, setItems] = useState([])\n\n  function add(text) {\n    items.push(text)\n    setItems(items)\n  }\n\n  return <List items={items} onAdd={add} />\n}",
				},
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q5",
				skillId: "javascript",
				areaId: "javascript",
				topic: "Closures & scope",
				format: "short_explanation",
				prompt:
					"What is a closure in JavaScript, and how does using var versus let inside a loop with setTimeout change the result?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q6",
				skillId: "quality",
				areaId: "accessibility",
				topic: "Keyboard & focus management",
				format: "role_scenario",
				prompt:
					"You are building a modal dialog. Beyond visual styling, what keyboard and focus behaviors are needed so it is accessible?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q7",
				skillId: "react",
				areaId: "api-integration",
				topic: "Async UI states",
				format: "role_scenario",
				prompt:
					"A product listing API is sometimes slow, occasionally fails, and can return an empty list. How would you design the screen's states so it stays usable?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 25,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q8",
				skillId: "quality",
				areaId: "debugging",
				topic: "Debugging React renders",
				format: "role_scenario",
				prompt:
					"After adding a useEffect hook, a page starts sending repeated network requests in an infinite loop. How would you identify the cause and fix it?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 22,
					maxLength: 2000,
				},
			},
			{
				id: "fe-q9",
				skillId: "react",
				areaId: "api-integration",
				topic: "Stale responses & race conditions",
				format: "short_explanation",
				prompt:
					"When a user types quickly into a search box, an older API response can arrive after a newer one and overwrite the UI. How would you prevent this?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
		],
	},
	{
		id: "diag-fullstack-v2",
		careerTrackSlug: "full-stack-developer",
		title: "Full-Stack Developer Skill Test",
		version: "2.0.0",
		description:
			"A baseline assessment across frontend UI, backend logic, API contracts, databases, authentication, and end-to-end debugging.",
		estimatedMinutes: 25,
		timeLimitMinutes: null,
		skillCategories: [
			{
				id: "frontend-ui",
				name: "Frontend UI",
				description: "Interactive components and client state.",
			},
			{
				id: "backend-logic",
				name: "Backend logic",
				description: "Server routes, workflows, and validation.",
			},
			{
				id: "api-contracts",
				name: "API contracts",
				description: "Shared schemas, status codes, and error handling.",
			},
			{
				id: "databases",
				name: "Databases",
				description: "Relational modeling and transactions.",
			},
			{
				id: "auth",
				name: "Authentication",
				description: "Sessions, tokens, and access boundaries.",
			},
			{
				id: "debugging",
				name: "End-to-end debugging",
				description: "Tracing issues across client and server.",
			},
		],
		questionFormats: [
			"short_explanation",
			"conceptual_comparison",
			"technical_reasoning",
			"role_scenario",
		],
		questions: [
			{
				id: "fs-q1",
				skillId: "frontend-ui",
				areaId: "frontend-ui",
				topic: "Form validation UX",
				format: "short_explanation",
				prompt:
					"Why should a full-stack app validate form inputs on both the client and the server rather than only on one side?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q2",
				skillId: "backend-logic",
				areaId: "backend-logic",
				topic: "Server workflows",
				format: "short_explanation",
				prompt:
					"What responsibilities belong in a route handler versus a service layer in a backend web application?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q3",
				skillId: "api-contracts",
				areaId: "api-contracts",
				topic: "REST contracts & status codes",
				format: "short_explanation",
				prompt:
					"When a form submission fails server validation, which HTTP status code and response shape should the API return so the frontend can display field errors cleanly?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q4",
				skillId: "databases",
				areaId: "databases",
				topic: "Database transactions",
				format: "short_explanation",
				prompt:
					"What happens to an order and inventory count if checkout fails halfway through a database transaction?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q5",
				skillId: "api-contracts",
				areaId: "api-contracts",
				topic: "Optimistic updates vs server truth",
				format: "conceptual_comparison",
				prompt:
					"Compare optimistic UI updates with waiting for the server response. When is each approach appropriate?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 22,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q6",
				skillId: "auth",
				areaId: "auth",
				topic: "Session security",
				format: "role_scenario",
				prompt:
					"Why is storing a session token in an HttpOnly cookie generally safer than storing it in localStorage, and what trade-off does it introduce?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 22,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q7",
				skillId: "databases",
				areaId: "databases",
				topic: "Relational keys & joins",
				format: "short_explanation",
				prompt:
					"Why are foreign key constraints useful in a relational database even when your backend code already checks IDs?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 18,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q8",
				skillId: "debugging",
				areaId: "debugging",
				topic: "Full-stack bug triage",
				format: "role_scenario",
				prompt:
					"A user clicks Save and sees a generic error toast. How do you determine whether the bug is in the frontend, network request, API handler, or database?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 22,
					maxLength: 2000,
				},
			},
			{
				id: "fs-q9",
				skillId: "frontend-ui",
				areaId: "frontend-ui",
				topic: "Data caching & invalidation",
				format: "technical_reasoning",
				prompt:
					"After a user updates their profile via a mutation, stale data still appears in the header until a full page reload. How would you solve this cleanly?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
		],
	},
	{
		id: "diag-data-analyst-v2",
		careerTrackSlug: "data-analyst",
		title: "Data Analyst Skill Test",
		version: "2.0.0",
		description:
			"A baseline assessment of SQL queries, data cleaning, business metrics, statistics, visual storytelling, and data validation.",
		estimatedMinutes: 25,
		timeLimitMinutes: null,
		skillCategories: [
			{
				id: "sql",
				name: "SQL queries",
				description: "Joins, filtering, and aggregation.",
			},
			{
				id: "cleaning",
				name: "Data cleaning",
				description: "Handling duplicates, nulls, and inconsistent formats.",
			},
			{
				id: "metrics",
				name: "Business metrics",
				description: "KPI definitions, cohorts, and funnels.",
			},
			{
				id: "statistics",
				name: "Basic statistics",
				description: "Distributions, averages, and variance.",
			},
			{
				id: "visualization",
				name: "Visual storytelling",
				description: "Selecting clear, honest charts.",
			},
			{
				id: "validation",
				name: "Data checks",
				description: "Reconciling anomalies and missing records.",
			},
		],
		questionFormats: [
			"short_explanation",
			"conceptual_comparison",
			"technical_reasoning",
			"role_scenario",
		],
		questions: [
			{
				id: "da-q1",
				skillId: "sql",
				areaId: "sql",
				topic: "LEFT JOIN vs INNER JOIN",
				format: "conceptual_comparison",
				prompt:
					"How does a LEFT JOIN differ from an INNER JOIN when counting orders per customer, and why does that choice affect your totals?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "da-q2",
				skillId: "cleaning",
				areaId: "cleaning",
				topic: "Missing & duplicate records",
				format: "short_explanation",
				prompt:
					"Before calculating monthly revenue from a raw export, what cleaning checks should you run on nulls, duplicates, and date formats?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "da-q3",
				skillId: "metrics",
				areaId: "metrics",
				topic: "KPI definitions",
				format: "short_explanation",
				prompt:
					"Why can two teams report different 'active user' numbers from the same database, and how would you align on one reliable metric definition?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "da-q4",
				skillId: "statistics",
				areaId: "statistics",
				topic: "Mean vs median",
				format: "short_explanation",
				prompt:
					"When analyzing customer order values with a few very large enterprise purchases, why can the mean mislead stakeholders compared with the median?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "da-q5",
				skillId: "sql",
				areaId: "sql",
				topic: "WHERE vs HAVING",
				format: "conceptual_comparison",
				prompt:
					"Explain the difference between WHERE and HAVING in a SQL query with GROUP BY, and give a quick example of each.",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "da-q6",
				skillId: "visualization",
				areaId: "visualization",
				topic: "Chart selection",
				format: "role_scenario",
				prompt:
					"You need to show weekly conversion trends across three acquisition channels to leadership. Which chart type would you choose and why?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 18,
					maxLength: 2000,
				},
			},
			{
				id: "da-q7",
				skillId: "metrics",
				areaId: "metrics",
				topic: "Funnel drop-off",
				format: "role_scenario",
				prompt:
					"Checkout conversion dropped 15% this week while site traffic stayed flat. What breakdowns would you inspect first to explain the drop?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
			{
				id: "da-q8",
				skillId: "validation",
				areaId: "validation",
				topic: "Reconciling dashboard anomalies",
				format: "role_scenario",
				prompt:
					"A dashboard suddenly shows double the normal revenue for yesterday after a pipeline update. How would you investigate and verify the root cause?",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 22,
					maxLength: 2000,
				},
			},
			{
				id: "da-q9",
				skillId: "cleaning",
				areaId: "cleaning",
				topic: "Handling outliers",
				format: "technical_reasoning",
				prompt:
					"Should you automatically delete outlier rows from a dataset before reporting? Explain how you decide what to keep, flag, or exclude.",
				response: {
					type: "text",
					placeholder: "Write your answer here...",
					minWords: 20,
					maxLength: 2000,
				},
			},
		],
	},
];

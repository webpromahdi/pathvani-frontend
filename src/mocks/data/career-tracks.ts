import type { CareerTrack } from "@/api/contracts/career-track";

export const careerTracks: CareerTrack[] = [
	{
		slug: "frontend-developer",
		title: "Frontend Developer",
		icon: "layout",
		level: "Entry level",
		shortDescription:
			"Build accessible, performant user interfaces with modern JavaScript, TypeScript and React.",
		skills: [
			"HTML & CSS",
			"JavaScript",
			"TypeScript",
			"React",
			"Accessibility",
			"Testing",
		],
		overview:
			"Frontend Developers turn product requirements and designs into reliable interfaces that people use every day. This track prepares you to reason about the browser, write maintainable component code, and explain your decisions clearly in technical interviews.",
		responsibilities: [
			"Translate product designs into responsive, accessible interfaces.",
			"Build reusable components and manage application state predictably.",
			"Integrate REST APIs and handle loading, empty and error states.",
			"Diagnose rendering and performance issues using browser tooling.",
			"Write tests and review code with other engineers.",
		],
		technicalSkills: [
			{
				name: "Semantic HTML & modern CSS",
				detail:
					"Layout with Flexbox and Grid, responsive design, design tokens.",
			},
			{
				name: "JavaScript fundamentals",
				detail:
					"Scope, closures, asynchronous code, the event loop and the DOM.",
			},
			{
				name: "TypeScript",
				detail: "Typing components, API contracts and shared utilities.",
			},
			{
				name: "React",
				detail:
					"Components, hooks, state, effects, composition and data fetching.",
			},
			{
				name: "Accessibility",
				detail: "Keyboard support, focus management, ARIA and contrast.",
			},
			{
				name: "Testing & tooling",
				detail: "Unit and component tests, Git workflows and build tooling.",
			},
		],
		competencies: [
			"Builds responsive, accessible interfaces from product designs",
			"Writes maintainable, typed component code",
			"Integrates APIs with clear loading, empty and error states",
			"Debugs rendering and performance issues methodically",
			"Explains technical decisions clearly in interviews and code review",
		],
		preparationObjectives: [
			"Close the JavaScript fundamentals gaps identified in your Skill Test",
			"Practice component design and state management with realistic missions",
			"Build fluency explaining trade-offs out loud for technical interviews",
			"Demonstrate accessibility and testing habits in submitted work",
		],
		curriculum: [
			{
				id: "web-foundations",
				skill: "Web foundations",
				summary: "How the browser turns markup and styles into an interface.",
				topics: [
					{
						title: "Semantic HTML",
						description: "Document structure, landmarks and form controls.",
						concepts: [
							"Landmark elements",
							"Heading hierarchy",
							"Accessible form labels",
						],
					},
					{
						title: "CSS layout",
						description: "Box model, Flexbox, Grid and responsive breakpoints.",
						concepts: [
							"Box model",
							"Flexbox alignment",
							"Grid template areas",
							"Media queries",
						],
					},
					{
						title: "Rendering pipeline",
						description: "Parsing, layout, paint and compositing basics.",
						concepts: [
							"Reflow and repaint",
							"Critical rendering path",
							"Compositing layers",
						],
					},
				],
			},
			{
				id: "javascript",
				skill: "JavaScript & TypeScript",
				summary: "Language fundamentals that appear in almost every interview.",
				topics: [
					{
						title: "Core language",
						description: "Types, scope, closures and prototypes.",
						concepts: [
							"Scope and hoisting",
							"Closures",
							"Prototypal inheritance",
							"Equality and coercion",
						],
					},
					{
						title: "Asynchronous JavaScript",
						description: "Promises, async/await and the event loop.",
						concepts: [
							"Promises",
							"async/await",
							"Event loop and task queues",
							"Error handling in async code",
						],
					},
					{
						title: "TypeScript essentials",
						description: "Interfaces, generics, narrowing and utility types.",
						concepts: [
							"Interfaces and type aliases",
							"Generics",
							"Type narrowing",
							"Utility types",
						],
					},
				],
			},
			{
				id: "react",
				skill: "React",
				summary: "Building and reasoning about component-based interfaces.",
				topics: [
					{
						title: "Components & props",
						description: "Composition patterns and component boundaries.",
						concepts: [
							"Composition",
							"Props and children",
							"Controlled vs uncontrolled inputs",
						],
					},
					{
						title: "State & effects",
						description: "Local state, derived state and side effects.",
						concepts: [
							"useState and immutability",
							"Derived state",
							"useEffect dependencies",
							"Effect cleanup",
						],
					},
					{
						title: "Data fetching",
						description: "Loading, caching and error handling for remote data.",
						concepts: [
							"Loading, empty and error states",
							"Caching and invalidation",
							"Race conditions",
						],
					},
				],
			},
			{
				id: "quality",
				skill: "Quality & delivery",
				summary: "Practices that make frontend work dependable.",
				topics: [
					{
						title: "Accessibility",
						description:
							"Keyboard navigation, focus order and assistive technology.",
						concepts: [
							"Keyboard navigation",
							"Focus management",
							"ARIA roles and states",
						],
					},
					{
						title: "Performance",
						description: "Bundle size, rendering cost and Core Web Vitals.",
						concepts: ["Code splitting", "Memoization", "Core Web Vitals"],
					},
					{
						title: "Testing",
						description: "Component tests, test strategy and debugging.",
						concepts: [
							"Component testing",
							"Mocking network requests",
							"Test strategy",
						],
					},
				],
			},
		],
	},
	{
		slug: "backend-developer",
		title: "Backend Developer",
		icon: "server",
		level: "Entry level",
		shortDescription:
			"Design APIs, model data and build dependable server-side systems that scale with real users.",
		skills: [
			"Node.js",
			"REST APIs",
			"SQL",
			"Data modeling",
			"Authentication",
			"System design",
		],
		overview:
			"Backend Developers design the services, data models and integrations that power products. This track prepares you to build secure APIs, work confidently with databases, and discuss trade-offs in system design and debugging interviews.",
		responsibilities: [
			"Design and implement REST APIs with clear contracts.",
			"Model relational data and write efficient queries.",
			"Implement authentication, authorization and input validation.",
			"Monitor, debug and improve service reliability.",
			"Collaborate with frontend engineers on integration and API design.",
		],
		technicalSkills: [
			{
				name: "Server-side programming",
				detail: "Node.js runtime, modules, error handling and async I/O.",
			},
			{
				name: "API design",
				detail: "REST conventions, status codes, pagination and versioning.",
			},
			{
				name: "Databases",
				detail: "SQL, indexing, transactions and schema design.",
			},
			{
				name: "Security",
				detail:
					"Authentication, authorization, hashing and common vulnerabilities.",
			},
			{
				name: "Testing",
				detail: "Unit and integration tests for services and data access.",
			},
			{
				name: "System design basics",
				detail: "Caching, queues, scaling and observability.",
			},
		],
		competencies: [
			"Designs REST APIs with consistent, documented contracts",
			"Models relational data and writes efficient queries",
			"Implements secure authentication and authorization",
			"Handles failures with clear errors, logging and recovery",
			"Discusses scaling and reliability trade-offs in interviews",
		],
		preparationObjectives: [
			"Strengthen HTTP and Node.js runtime fundamentals",
			"Practice API design decisions such as validation and pagination",
			"Build confidence with SQL, schema design and transactions",
			"Explain security and system design trade-offs clearly",
		],
		curriculum: [
			{
				id: "server-fundamentals",
				skill: "Server fundamentals",
				summary: "How requests move through a backend service.",
				topics: [
					{
						title: "HTTP in depth",
						description: "Methods, headers, status codes and caching.",
						concepts: [
							"HTTP methods and semantics",
							"Status codes",
							"Caching headers",
						],
					},
					{
						title: "Node.js runtime",
						description: "Event loop, streams and asynchronous I/O.",
						concepts: [
							"Non-blocking I/O",
							"Event loop phases",
							"Streams",
							"Worker threads",
						],
					},
					{
						title: "Error handling",
						description: "Failure modes, logging and graceful recovery.",
						concepts: [
							"Operational vs programmer errors",
							"Centralized error middleware",
							"Structured logging",
						],
					},
				],
			},
			{
				id: "api-design",
				skill: "API design",
				summary: "Designing contracts that are easy to use and evolve.",
				topics: [
					{
						title: "RESTful resources",
						description: "Resource modeling, naming and relationships.",
						concepts: ["Resource naming", "Nested resources", "Idempotency"],
					},
					{
						title: "Validation",
						description: "Request validation and consistent error responses.",
						concepts: [
							"Schema validation",
							"Consistent error envelopes",
							"Input sanitization",
						],
					},
					{
						title: "Pagination & filtering",
						description: "Cursor and offset strategies and their trade-offs.",
						concepts: [
							"Offset pagination",
							"Cursor pagination",
							"Filtering and sorting parameters",
						],
					},
				],
			},
			{
				id: "data",
				skill: "Data & persistence",
				summary: "Storing and retrieving data correctly and efficiently.",
				topics: [
					{
						title: "SQL",
						description: "Joins, aggregation and query planning.",
						concepts: ["Joins", "Aggregation and GROUP BY", "Query plans"],
					},
					{
						title: "Schema design",
						description: "Normalization, constraints and migrations.",
						concepts: ["Normalization", "Constraints and keys", "Migrations"],
					},
					{
						title: "Transactions",
						description: "Isolation levels, consistency and concurrency.",
						concepts: ["Atomicity", "Isolation levels", "Deadlocks"],
					},
				],
			},
			{
				id: "security-scale",
				skill: "Security & scale",
				summary: "Protecting users and keeping systems dependable.",
				topics: [
					{
						title: "Authentication",
						description: "Sessions, tokens, password hashing and OAuth.",
						concepts: [
							"Password hashing",
							"Sessions and tokens",
							"OAuth flows",
						],
					},
					{
						title: "Authorization",
						description: "Roles, permissions and resource ownership.",
						concepts: [
							"Role-based access",
							"Resource ownership checks",
							"Least privilege",
						],
					},
					{
						title: "System design basics",
						description: "Caching, queues, horizontal scaling and monitoring.",
						concepts: [
							"Caching strategies",
							"Message queues",
							"Horizontal scaling",
							"Observability",
						],
					},
				],
			},
		],
	},
];

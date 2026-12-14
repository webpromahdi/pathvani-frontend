import type { DiagnosticAssessment } from "@/types/diagnostic"

/** Learner-facing diagnostic definitions. Answer keys live in `rubrics.ts` and are read only by the mock service. */
export const diagnosticAssessments: DiagnosticAssessment[] = [
  {
    id: "diag-frontend-v1",
    careerTrackSlug: "frontend-developer",
    title: "Frontend Developer Diagnostic",
    version: "1.0.0",
    description:
      "A baseline assessment of the web, JavaScript and React fundamentals that Frontend Developer interviews rely on.",
    estimatedMinutes: 25,
    timeLimitMinutes: null,
    skillCategories: [
      { id: "web-foundations", name: "Web foundations", description: "HTML semantics and CSS layout." },
      { id: "javascript", name: "JavaScript & TypeScript", description: "Language behavior and asynchronous code." },
      { id: "react", name: "React", description: "State, effects and data-driven interfaces." },
    ],
    questionFormats: [
      "multiple_choice",
      "conceptual_comparison",
      "code_analysis",
      "technical_reasoning",
      "role_scenario",
    ],
    questions: [
      {
        id: "fe-q1",
        skillId: "web-foundations",
        topic: "CSS layout",
        format: "multiple_choice",
        prompt: "Which CSS layout system is designed for arranging content in two dimensions, rows and columns at the same time?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "Flexbox" },
            { id: "b", label: "CSS Grid" },
            { id: "c", label: "Floats" },
            { id: "d", label: "Inline-block" },
          ],
        },
      },
      {
        id: "fe-q2",
        skillId: "web-foundations",
        topic: "Semantic HTML",
        format: "multiple_choice",
        prompt: "Which element best represents a block of primary site navigation links?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "<div class=\"nav\">" },
            { id: "b", label: "<section>" },
            { id: "c", label: "<nav>" },
            { id: "d", label: "<aside>" },
          ],
        },
      },
      {
        id: "fe-q3",
        skillId: "web-foundations",
        topic: "CSS layout",
        format: "conceptual_comparison",
        prompt: "Compare Flexbox and CSS Grid. When would you choose each one? Give an example of a layout that suits each.",
        response: { type: "text", placeholder: "Explain the difference and give one example for each…", minWords: 30, maxLength: 2000 },
      },
      {
        id: "fe-q4",
        skillId: "javascript",
        topic: "Asynchronous JavaScript",
        format: "code_analysis",
        prompt: "What does this code log to the console?",
        code: {
          language: "javascript",
          content: "for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0)\n}",
        },
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "0, 1, 2" },
            { id: "b", label: "3, 3, 3" },
            { id: "c", label: "undefined, undefined, undefined" },
            { id: "d", label: "It throws a ReferenceError" },
          ],
        },
      },
      {
        id: "fe-q5",
        skillId: "javascript",
        topic: "Asynchronous JavaScript",
        format: "multiple_choice",
        prompt: "What does the await keyword do inside an async function?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "Blocks the entire browser until the promise settles" },
            { id: "b", label: "Converts a callback into a synchronous function" },
            { id: "c", label: "Pauses that async function until the promise settles, without blocking other work" },
            { id: "d", label: "Runs the promise on a separate thread" },
          ],
        },
      },
      {
        id: "fe-q6",
        skillId: "javascript",
        topic: "Asynchronous JavaScript",
        format: "technical_reasoning",
        prompt:
          "Explain why a callback scheduled with setTimeout(fn, 0) runs after the surrounding synchronous code has finished.",
        response: { type: "text", placeholder: "Describe what happens step by step…", minWords: 30, maxLength: 2000 },
      },
      {
        id: "fe-q7",
        skillId: "react",
        topic: "State & effects",
        format: "multiple_choice",
        prompt: "When does an effect declared with useEffect(fn, []) run?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "Before every render" },
            { id: "b", label: "After the component's first render, with cleanup on unmount" },
            { id: "c", label: "After every render" },
            { id: "d", label: "Only when props change" },
          ],
        },
      },
      {
        id: "fe-q8",
        skillId: "react",
        topic: "State & effects",
        format: "code_analysis",
        prompt: "Calling add() does not update the rendered list. Explain why, and describe how you would fix it.",
        code: {
          language: "jsx",
          content:
            "function TodoList() {\n  const [items, setItems] = useState([])\n\n  function add(text) {\n    items.push(text)\n    setItems(items)\n  }\n\n  return <List items={items} onAdd={add} />\n}",
        },
        response: { type: "text", placeholder: "Explain the cause and the fix…", minWords: 25, maxLength: 2000 },
      },
      {
        id: "fe-q9",
        skillId: "react",
        topic: "Data fetching",
        format: "role_scenario",
        prompt: "How would you design this page's behavior so it stays usable in every situation?",
        scenario:
          "You are building a product listing page. The products API is sometimes slow, occasionally fails, and can return an empty list for new categories.",
        response: { type: "text", placeholder: "Describe the states you would handle and how…", minWords: 40, maxLength: 3000 },
      },
    ],
  },
  {
    id: "diag-backend-v1",
    careerTrackSlug: "backend-developer",
    title: "Backend Developer Diagnostic",
    version: "1.0.0",
    description:
      "A baseline assessment of the server, API design and data fundamentals that Backend Developer interviews rely on.",
    estimatedMinutes: 25,
    timeLimitMinutes: null,
    skillCategories: [
      { id: "server-fundamentals", name: "Server fundamentals", description: "HTTP and the Node.js runtime." },
      { id: "api-design", name: "API design", description: "Resource design, validation and pagination." },
      { id: "data", name: "Data & persistence", description: "SQL, indexing and transactions." },
    ],
    questionFormats: [
      "multiple_choice",
      "technical_reasoning",
      "conceptual_comparison",
      "role_scenario",
      "code_analysis",
      "short_explanation",
    ],
    questions: [
      {
        id: "be-q1",
        skillId: "server-fundamentals",
        topic: "HTTP in depth",
        format: "multiple_choice",
        prompt: "Which status code best indicates that a POST request successfully created a new resource?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "200 OK" },
            { id: "b", label: "201 Created" },
            { id: "c", label: "204 No Content" },
            { id: "d", label: "302 Found" },
          ],
        },
      },
      {
        id: "be-q2",
        skillId: "server-fundamentals",
        topic: "Node.js runtime",
        format: "multiple_choice",
        prompt: "Why can a single Node.js process handle many concurrent connections?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "It creates one OS thread per request" },
            { id: "b", label: "It uses non-blocking I/O coordinated by an event loop" },
            { id: "c", label: "It caches every response in memory" },
            { id: "d", label: "It runs JavaScript on the GPU" },
          ],
        },
      },
      {
        id: "be-q3",
        skillId: "server-fundamentals",
        topic: "Node.js runtime",
        format: "technical_reasoning",
        prompt: "Explain why CPU-heavy work inside a request handler can slow down every other request in a Node.js API. How would you mitigate it?",
        response: { type: "text", placeholder: "Explain the cause and a mitigation…", minWords: 30, maxLength: 2000 },
      },
      {
        id: "be-q4",
        skillId: "api-design",
        topic: "RESTful resources",
        format: "multiple_choice",
        prompt: "Which HTTP method is idempotent and typically used to replace a resource entirely?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "POST" },
            { id: "b", label: "PATCH" },
            { id: "c", label: "PUT" },
            { id: "d", label: "CONNECT" },
          ],
        },
      },
      {
        id: "be-q5",
        skillId: "api-design",
        topic: "Pagination & filtering",
        format: "conceptual_comparison",
        prompt: "Compare offset-based and cursor-based pagination. What are the trade-offs, and when would you choose each?",
        response: { type: "text", placeholder: "Compare both approaches…", minWords: 30, maxLength: 2000 },
      },
      {
        id: "be-q6",
        skillId: "api-design",
        topic: "Validation",
        format: "role_scenario",
        prompt: "Describe the endpoint you would design, including validation and the error responses it can return.",
        scenario:
          "Learners need to update parts of their own profile, such as their display name and weekly study hours. Other users must not be able to change it.",
        response: { type: "text", placeholder: "Describe the method, path, validation and errors…", minWords: 40, maxLength: 3000 },
      },
      {
        id: "be-q7",
        skillId: "data",
        topic: "SQL",
        format: "multiple_choice",
        prompt: "What is the main trade-off of adding an index to a frequently queried column?",
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "Faster reads on that column, with extra storage and slower writes" },
            { id: "b", label: "Faster writes, with slower reads" },
            { id: "c", label: "It guarantees uniqueness with no cost" },
            { id: "d", label: "It removes the need for a primary key" },
          ],
        },
      },
      {
        id: "be-q8",
        skillId: "data",
        topic: "SQL",
        format: "code_analysis",
        prompt: "What does this query return for a user who has no orders?",
        code: {
          language: "sql",
          content:
            "SELECT u.name, COUNT(o.id) AS order_count\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.name;",
        },
        response: {
          type: "single_choice",
          options: [
            { id: "a", label: "The user is excluded from the results" },
            { id: "b", label: "The user's name with order_count = 0" },
            { id: "c", label: "The user's name with order_count = NULL" },
            { id: "d", label: "The query fails because of the LEFT JOIN" },
          ],
        },
      },
      {
        id: "be-q9",
        skillId: "data",
        topic: "Transactions",
        format: "short_explanation",
        prompt: "In two or three sentences, explain what a database transaction is and why it matters when recording a payment.",
        response: { type: "text", placeholder: "Write a short explanation…", minWords: 20, maxLength: 1500 },
      },
    ],
  },
]

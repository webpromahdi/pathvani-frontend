/** Synthetic learner answers used to build seeded scenarios through the same report generator. */
export const sampleResponses: Record<string, Record<string, { optionId?: string; text?: string }>> = {
  "frontend-developer": {
    "fe-q1": { optionId: "b" },
    "fe-q2": { optionId: "c" },
    "fe-q3": {
      text: "Flexbox is one-dimensional, so I use it for a navbar or a row of buttons. Grid handles rows and columns together, which suits a dashboard or a card gallery.",
    },
    "fe-q4": { optionId: "a" },
    "fe-q5": { optionId: "c" },
    "fe-q6": { text: "Because setTimeout waits in a queue until the code is done." },
    "fe-q7": { optionId: "b" },
    "fe-q8": { text: "It pushes into the same array so React does not see a change. Use setItems([...items, text])." },
    "fe-q9": {
      text: "Show a loading skeleton while fetching. If the request fails show an error message with a retry button. If the list is empty show a friendly empty state.",
    },
  },
  "backend-developer": {
    "be-q1": { optionId: "b" },
    "be-q2": { optionId: "b" },
    "be-q3": { text: "It blocks the event loop because Node is single thread so other requests wait." },
    "be-q4": { optionId: "b" },
    "be-q5": {
      text: "Offset uses limit and offset and gets slow on large tables. Cursor pagination uses the last id so it is faster and more consistent when rows are inserted.",
    },
    "be-q6": { text: "PATCH /users/me with validation of the body and return 400 for invalid input." },
    "be-q7": { optionId: "a" },
    "be-q8": { optionId: "c" },
    "be-q9": { text: "A transaction groups queries so they commit together or rollback, so a payment is never half recorded." },
  },
}

/** Question ids answered in the "assessment in progress" scenario. */
export const draftScenarioAnsweredCount = 4

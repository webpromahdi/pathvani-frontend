/** Career-relevance explanations used when composing preparation priorities. */
export const skillRelevance: Record<string, string> = {
  "web-foundations":
    "Layout and semantic markup appear in nearly every frontend take-home task and pairing interview.",
  javascript:
    "JavaScript behavior, especially asynchronous code, is the most common source of frontend interview questions and production bugs.",
  react: "React state and data-fetching patterns are central to day-to-day frontend work and component design interviews.",
  quality: "Accessibility, performance and testing distinguish job-ready candidates in code review and system discussions.",
  "server-fundamentals": "HTTP semantics and runtime behavior underpin every backend system design and debugging interview.",
  "api-design": "Clear, consistent API contracts are what frontend teams and reviewers judge a backend developer on first.",
  data: "Correct, efficient data access is critical for reliability and is tested in most backend interviews.",
  "security-scale": "Security and scaling questions separate entry-level candidates who can be trusted with production systems.",
}

/** Skills intentionally outside the diagnostic. They are reported as not assessed, never as failed. */
export const notAssessedSkills: Record<string, { skillId: string; note: string }> = {
  "frontend-developer": {
    skillId: "quality",
    note: "Not covered by the diagnostic. Accessibility, performance and testing are assessed during preparation.",
  },
  "backend-developer": {
    skillId: "security-scale",
    note: "Not covered by the diagnostic. Security and scaling are assessed during preparation.",
  },
}

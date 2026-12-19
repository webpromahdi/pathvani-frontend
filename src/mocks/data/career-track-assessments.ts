import type { CareerTrackAssessmentArea } from "@/api/contracts/career-track";

export interface TrackAssessmentOverview {
	assessmentHeadline: string;
	assessmentAreas: CareerTrackAssessmentArea[];
}

const DEFAULT_ASSESSMENT_OVERVIEW: TrackAssessmentOverview = {
	assessmentHeadline: "Check your core role skills",
	assessmentAreas: [
		{
			id: "fundamentals",
			title: "Core fundamentals",
			description: "Essential concepts behind the role",
			icon: "code",
		},
		{
			id: "architecture",
			title: "System basics",
			description: "How key components work together",
			icon: "layers",
		},
		{
			id: "data-flow",
			title: "Data flow",
			description: "How information moves and is stored",
			icon: "arrows",
		},
		{
			id: "security",
			title: "Safety & access",
			description: "Protecting users and sensitive data",
			icon: "shield",
		},
		{
			id: "quality",
			title: "Quality habits",
			description: "Checking work before shipping",
			icon: "check",
		},
		{
			id: "troubleshooting",
			title: "Debugging",
			description: "Finding and fixing common issues",
			icon: "bug",
		},
	],
};

/**
 * Role-specific Skill Test overview and beginner-friendly assessment areas
 * (6 areas per Career Track for the 3×2 "What the test covers" grid).
 */
export const careerTrackAssessments: Record<string, TrackAssessmentOverview> = {
	"backend-developer": {
		assessmentHeadline: "Check your backend skills",
		assessmentAreas: [
			{
				id: "programming",
				title: "Programming",
				description: "Logic, loops and functions",
				icon: "code",
			},
			{
				id: "servers",
				title: "Servers",
				description: "How a server handles requests",
				icon: "server",
			},
			{
				id: "apis",
				title: "APIs",
				description: "Sending and receiving data",
				icon: "arrows",
			},
			{
				id: "databases",
				title: "Databases",
				description: "Storing and querying data",
				icon: "database",
			},
			{
				id: "access-control",
				title: "Access control",
				description: "Who can view or change data",
				icon: "shield",
			},
			{
				id: "debugging",
				title: "Debugging",
				description: "Finding and fixing errors",
				icon: "bug",
			},
		],
	},
	"frontend-developer": {
		assessmentHeadline: "Check your frontend skills",
		assessmentAreas: [
			{
				id: "html-css",
				title: "HTML & layout",
				description: "Structuring responsive web pages",
				icon: "layout",
			},
			{
				id: "javascript",
				title: "JavaScript",
				description: "Logic, async code and the DOM",
				icon: "code",
			},
			{
				id: "components",
				title: "UI components",
				description: "Managing props, state and views",
				icon: "layers",
			},
			{
				id: "api-integration",
				title: "Data fetching",
				description: "Connecting screens to APIs",
				icon: "arrows",
			},
			{
				id: "accessibility",
				title: "Accessibility",
				description: "Keyboard and screen-reader support",
				icon: "users",
			},
			{
				id: "debugging",
				title: "Debugging",
				description: "Spotting rendering and UI bugs",
				icon: "bug",
			},
		],
	},
	"full-stack-developer": {
		assessmentHeadline: "Check your full-stack skills",
		assessmentAreas: [
			{
				id: "frontend-ui",
				title: "Frontend UI",
				description: "Building interactive web screens",
				icon: "layout",
			},
			{
				id: "backend-logic",
				title: "Backend logic",
				description: "Handling server routes and workflows",
				icon: "server",
			},
			{
				id: "api-contracts",
				title: "API contracts",
				description: "Passing typed data client to server",
				icon: "arrows",
			},
			{
				id: "databases",
				title: "Databases",
				description: "Modeling tables and writing queries",
				icon: "database",
			},
			{
				id: "auth",
				title: "Authentication",
				description: "Signing users in safely",
				icon: "shield",
			},
			{
				id: "debugging",
				title: "End-to-end debugging",
				description: "Tracing issues across the stack",
				icon: "bug",
			},
		],
	},
	"mobile-application-developer": {
		assessmentHeadline: "Check your mobile development skills",
		assessmentAreas: [
			{
				id: "mobile-ui",
				title: "Mobile layouts",
				description: "Designing touch-friendly screens",
				icon: "smartphone",
			},
			{
				id: "navigation",
				title: "Navigation",
				description: "Moving smoothly between screens",
				icon: "layers",
			},
			{
				id: "networking",
				title: "App networking",
				description: "Loading API data on mobile networks",
				icon: "arrows",
			},
			{
				id: "offline-storage",
				title: "Local storage",
				description: "Saving data for offline use",
				icon: "database",
			},
			{
				id: "performance",
				title: "App smoothness",
				description: "Keeping lists and animations fast",
				icon: "gauge",
			},
			{
				id: "debugging",
				title: "Device debugging",
				description: "Fixing crashes and lifecycle bugs",
				icon: "bug",
			},
		],
	},
	"data-analyst": {
		assessmentHeadline: "Check your data analysis skills",
		assessmentAreas: [
			{
				id: "sql",
				title: "SQL queries",
				description: "Filtering, joining and grouping tables",
				icon: "database",
			},
			{
				id: "cleaning",
				title: "Data cleaning",
				description: "Fixing missing and messy values",
				icon: "table",
			},
			{
				id: "metrics",
				title: "Business metrics",
				description: "Defining accurate KPIs and funnels",
				icon: "chart",
			},
			{
				id: "statistics",
				title: "Basic statistics",
				description: "Averages, distributions and trends",
				icon: "gauge",
			},
			{
				id: "visualization",
				title: "Visual storytelling",
				description: "Picking clear charts for insights",
				icon: "layout",
			},
			{
				id: "validation",
				title: "Data checks",
				description: "Spotting errors and anomalies",
				icon: "bug",
			},
		],
	},
	"business-intelligence-analyst": {
		assessmentHeadline: "Check your BI skills",
		assessmentAreas: [
			{
				id: "data-models",
				title: "Data modeling",
				description: "Organizing fact and dimension tables",
				icon: "layers",
			},
			{
				id: "sql",
				title: "Analytical SQL",
				description: "Preparing clean reporting datasets",
				icon: "database",
			},
			{
				id: "kpis",
				title: "KPI formulas",
				description: "Calculating reliable business numbers",
				icon: "chart",
			},
			{
				id: "dashboards",
				title: "Dashboard layout",
				description: "Designing scannable executive views",
				icon: "layout",
			},
			{
				id: "governance",
				title: "Data access",
				description: "Controlling who sees which reports",
				icon: "shield",
			},
			{
				id: "reconciliation",
				title: "Number checks",
				description: "Verifying totals against source data",
				icon: "check",
			},
		],
	},
	"data-scientist": {
		assessmentHeadline: "Check your data science skills",
		assessmentAreas: [
			{
				id: "python-data",
				title: "Python & data",
				description: "Exploring and transforming datasets",
				icon: "code",
			},
			{
				id: "statistics",
				title: "Probability & stats",
				description: "Testing hypotheses with confidence",
				icon: "chart",
			},
			{
				id: "modeling",
				title: "Predictive models",
				description: "Training regression and tree models",
				icon: "brain",
			},
			{
				id: "evaluation",
				title: "Model metrics",
				description: "Measuring accuracy and error costs",
				icon: "gauge",
			},
			{
				id: "sql",
				title: "Data extraction",
				description: "Pulling clean training cohorts",
				icon: "database",
			},
			{
				id: "leakage",
				title: "Error diagnosis",
				description: "Catching overfitting and data leakage",
				icon: "bug",
			},
		],
	},
	"ai-engineer": {
		assessmentHeadline: "Check your AI engineering skills",
		assessmentAreas: [
			{
				id: "llm-integration",
				title: "LLM workflows",
				description: "Calling models with structured outputs",
				icon: "sparkles",
			},
			{
				id: "retrieval",
				title: "Retrieval & RAG",
				description: "Grounding answers in real documents",
				icon: "database",
			},
			{
				id: "prompting",
				title: "Prompt design",
				description: "Guiding reliable model behavior",
				icon: "code",
			},
			{
				id: "evals",
				title: "Evaluations",
				description: "Measuring answer quality systematically",
				icon: "check",
			},
			{
				id: "safety",
				title: "AI guardrails",
				description: "Preventing injection and data leaks",
				icon: "shield",
			},
			{
				id: "latency-cost",
				title: "Speed & cost",
				description: "Keeping responses fast and affordable",
				icon: "gauge",
			},
		],
	},
	"machine-learning-engineer": {
		assessmentHeadline: "Check your ML engineering skills",
		assessmentAreas: [
			{
				id: "ml-basics",
				title: "ML fundamentals",
				description: "Training, loss functions and tuning",
				icon: "brain",
			},
			{
				id: "features",
				title: "Feature pipelines",
				description: "Keeping training and serving consistent",
				icon: "arrows",
			},
			{
				id: "serving",
				title: "Model serving",
				description: "Running predictions behind APIs",
				icon: "server",
			},
			{
				id: "optimization",
				title: "Performance",
				description: "Managing latency and memory budgets",
				icon: "gauge",
			},
			{
				id: "mlops",
				title: "Deployment & MLOps",
				description: "Versioning and rolling out models",
				icon: "cloud",
			},
			{
				id: "monitoring",
				title: "Drift debugging",
				description: "Detecting silent model degradation",
				icon: "bug",
			},
		],
	},
	"security-analyst": {
		assessmentHeadline: "Check your security analysis skills",
		assessmentAreas: [
			{
				id: "fundamentals",
				title: "Security basics",
				description: "Confidentiality, integrity and access",
				icon: "shield",
			},
			{
				id: "web-risks",
				title: "Web vulnerabilities",
				description: "Spotting common OWASP flaws",
				icon: "bug",
			},
			{
				id: "identity",
				title: "Identity & auth",
				description: "Passwords, MFA and least privilege",
				icon: "lock",
			},
			{
				id: "network-sec",
				title: "Network safety",
				description: "Firewalls, TLS and safe traffic",
				icon: "network",
			},
			{
				id: "logs",
				title: "Log analysis",
				description: "Reading alerts and suspicious events",
				icon: "terminal",
			},
			{
				id: "response",
				title: "Incident triage",
				description: "Prioritizing and containing risks",
				icon: "clipboard",
			},
		],
	},
	"soc-analyst": {
		assessmentHeadline: "Check your SOC analyst skills",
		assessmentAreas: [
			{
				id: "siem",
				title: "Alert triage",
				description: "Separating real threats from noise",
				icon: "shield",
			},
			{
				id: "phishing",
				title: "Phishing checks",
				description: "Inspecting suspicious emails and links",
				icon: "lock",
			},
			{
				id: "endpoints",
				title: "Host telemetry",
				description: "Reading process and login events",
				icon: "terminal",
			},
			{
				id: "network-logs",
				title: "Network logs",
				description: "Spotting unusual outbound traffic",
				icon: "network",
			},
			{
				id: "attack-stages",
				title: "Threat patterns",
				description: "Mapping attacker steps and tactics",
				icon: "layers",
			},
			{
				id: "escalation",
				title: "Containment",
				description: "Documenting and escalating incidents",
				icon: "clipboard",
			},
		],
	},
	"cybersecurity-engineer": {
		assessmentHeadline: "Check your cybersecurity skills",
		assessmentAreas: [
			{
				id: "architecture",
				title: "Secure design",
				description: "Building strong trust boundaries",
				icon: "shield",
			},
			{
				id: "iam",
				title: "IAM & secrets",
				description: "Managing roles, keys and encryption",
				icon: "lock",
			},
			{
				id: "appsec",
				title: "Application security",
				description: "Preventing code-level exploits",
				icon: "code",
			},
			{
				id: "cloud-sec",
				title: "Cloud hardening",
				description: "Locking down cloud infrastructure",
				icon: "cloud",
			},
			{
				id: "devsecops",
				title: "Security automation",
				description: "Catching flaws in CI/CD pipelines",
				icon: "terminal",
			},
			{
				id: "detection",
				title: "Threat detection",
				description: "Monitoring and investigating breaches",
				icon: "bug",
			},
		],
	},
	"network-engineer": {
		assessmentHeadline: "Check your networking skills",
		assessmentAreas: [
			{
				id: "tcp-ip",
				title: "IP & subnetting",
				description: "Addressing and dividing networks",
				icon: "network",
			},
			{
				id: "switching",
				title: "Switching & VLANs",
				description: "Segmenting local network traffic",
				icon: "layers",
			},
			{
				id: "routing",
				title: "Routing",
				description: "Moving packets across networks",
				icon: "arrows",
			},
			{
				id: "core-services",
				title: "DNS & DHCP",
				description: "Resolving names and assigning IPs",
				icon: "server",
			},
			{
				id: "security",
				title: "Firewalls & VPNs",
				description: "Filtering traffic and safe tunnels",
				icon: "shield",
			},
			{
				id: "diagnostics",
				title: "Troubleshooting",
				description: "Tracing packet loss and latency",
				icon: "bug",
			},
		],
	},
	"network-administrator": {
		assessmentHeadline: "Check your network admin skills",
		assessmentAreas: [
			{
				id: "services",
				title: "DNS & DHCP ops",
				description: "Managing leases and name records",
				icon: "server",
			},
			{
				id: "wifi",
				title: "LAN & Wi-Fi",
				description: "Keeping office networks connected",
				icon: "wifi",
			},
			{
				id: "access",
				title: "Access policies",
				description: "Managing VPNs and firewall rules",
				icon: "shield",
			},
			{
				id: "monitoring",
				title: "Health monitoring",
				description: "Watching uptime and traffic alerts",
				icon: "gauge",
			},
			{
				id: "backups",
				title: "Config hygiene",
				description: "Backing up and updating devices",
				icon: "clipboard",
			},
			{
				id: "support",
				title: "Fault isolation",
				description: "Fixing everyday connectivity issues",
				icon: "bug",
			},
		],
	},
	"cloud-engineer": {
		assessmentHeadline: "Check your cloud engineering skills",
		assessmentAreas: [
			{
				id: "vpc",
				title: "Cloud networking",
				description: "Subnets, routes and load balancers",
				icon: "network",
			},
			{
				id: "compute",
				title: "Compute & storage",
				description: "Running apps and storing files",
				icon: "cloud",
			},
			{
				id: "iam",
				title: "Cloud IAM",
				description: "Granting least-privilege permissions",
				icon: "shield",
			},
			{
				id: "iac",
				title: "Infrastructure as Code",
				description: "Managing resources reproducibly",
				icon: "code",
			},
			{
				id: "reliability",
				title: "High availability",
				description: "Backups, failover and scaling",
				icon: "server",
			},
			{
				id: "cost",
				title: "Monitoring & cost",
				description: "Tracking health and cloud spend",
				icon: "gauge",
			},
		],
	},
	"devops-engineer": {
		assessmentHeadline: "Check your DevOps skills",
		assessmentAreas: [
			{
				id: "linux",
				title: "Linux & shell",
				description: "Processes, permissions and scripting",
				icon: "terminal",
			},
			{
				id: "containers",
				title: "Containers",
				description: "Packaging apps cleanly with Docker",
				icon: "layers",
			},
			{
				id: "cicd",
				title: "CI/CD pipelines",
				description: "Automating builds, tests and deploys",
				icon: "arrows",
			},
			{
				id: "cloud-infra",
				title: "Cloud & IaC",
				description: "Provisioning repeatable environments",
				icon: "cloud",
			},
			{
				id: "observability",
				title: "Observability",
				description: "Metrics, logs and actionable alerts",
				icon: "gauge",
			},
			{
				id: "incidents",
				title: "Incident debugging",
				description: "Diagnosing outages and rollbacks",
				icon: "bug",
			},
		],
	},
	"qa-tester": {
		assessmentHeadline: "Check your QA testing skills",
		assessmentAreas: [
			{
				id: "test-design",
				title: "Test case design",
				description: "Covering normal and edge scenarios",
				icon: "clipboard",
			},
			{
				id: "exploratory",
				title: "Exploratory testing",
				description: "Finding unexpected user-flow issues",
				icon: "check",
			},
			{
				id: "api-testing",
				title: "API verification",
				description: "Checking endpoints and status codes",
				icon: "arrows",
			},
			{
				id: "data-checks",
				title: "Data validation",
				description: "Verifying saved records and states",
				icon: "database",
			},
			{
				id: "usability",
				title: "UI & responsiveness",
				description: "Checking layouts across devices",
				icon: "layout",
			},
			{
				id: "bug-reports",
				title: "Bug reporting",
				description: "Writing clear steps to reproduce",
				icon: "bug",
			},
		],
	},
	"automation-test-engineer": {
		assessmentHeadline: "Check your test automation skills",
		assessmentAreas: [
			{
				id: "scripting",
				title: "Test scripting",
				description: "Writing clean, maintainable test code",
				icon: "code",
			},
			{
				id: "e2e",
				title: "Browser E2E tests",
				description: "Using reliable locators and assertions",
				icon: "layout",
			},
			{
				id: "api-auto",
				title: "API automation",
				description: "Validating contracts automatically",
				icon: "arrows",
			},
			{
				id: "fixtures",
				title: "Test data & isolation",
				description: "Keeping parallel tests independent",
				icon: "database",
			},
			{
				id: "ci",
				title: "CI integration",
				description: "Running fast automated checks in CI",
				icon: "terminal",
			},
			{
				id: "flakes",
				title: "Flake debugging",
				description: "Fixing unstable and timing-prone tests",
				icon: "bug",
			},
		],
	},
	"ui-ux-designer": {
		assessmentHeadline: "Check your UI/UX design skills",
		assessmentAreas: [
			{
				id: "user-flows",
				title: "User flows",
				description: "Structuring clear step-by-step tasks",
				icon: "layers",
			},
			{
				id: "layout",
				title: "Visual hierarchy",
				description: "Spacing, typography and alignment",
				icon: "layout",
			},
			{
				id: "design-systems",
				title: "Design systems",
				description: "Reusable components and tokens",
				icon: "palette",
			},
			{
				id: "accessibility",
				title: "Accessibility",
				description: "Contrast, focus order and clarity",
				icon: "users",
			},
			{
				id: "usability",
				title: "Usability testing",
				description: "Spotting friction with real users",
				icon: "check",
			},
			{
				id: "handoff",
				title: "Design handoff",
				description: "Specifying states for developers",
				icon: "clipboard",
			},
		],
	},
	"embedded-systems-engineer": {
		assessmentHeadline: "Check your embedded systems skills",
		assessmentAreas: [
			{
				id: "embedded-c",
				title: "Embedded C",
				description: "Pointers, bits and memory safety",
				icon: "code",
			},
			{
				id: "mcu",
				title: "Microcontrollers",
				description: "Registers, GPIO, timers and memory",
				icon: "cpu",
			},
			{
				id: "protocols",
				title: "Serial protocols",
				description: "Communicating over UART, SPI and I2C",
				icon: "arrows",
			},
			{
				id: "interrupts",
				title: "Interrupts & RTOS",
				description: "Handling real-time events safely",
				icon: "gauge",
			},
			{
				id: "reliability",
				title: "Firmware safety",
				description: "Watchdogs, power and error recovery",
				icon: "shield",
			},
			{
				id: "hw-debug",
				title: "Hardware debugging",
				description: "Tracing signal and timing issues",
				icon: "bug",
			},
		],
	},
	"it-business-analyst": {
		assessmentHeadline: "Check your business analysis skills",
		assessmentAreas: [
			{
				id: "requirements",
				title: "Requirements",
				description: "Turning business needs into specs",
				icon: "clipboard",
			},
			{
				id: "workflows",
				title: "Process mapping",
				description: "Diagramming flows and edge cases",
				icon: "layers",
			},
			{
				id: "stories",
				title: "User stories",
				description: "Writing testable acceptance criteria",
				icon: "check",
			},
			{
				id: "data-literacy",
				title: "Data & APIs",
				description: "Reading schemas and validation rules",
				icon: "database",
			},
			{
				id: "stakeholders",
				title: "Stakeholder alignment",
				description: "Balancing scope, priority and value",
				icon: "users",
			},
			{
				id: "uat",
				title: "UAT & verification",
				description: "Confirming solutions before launch",
				icon: "chart",
			},
		],
	},
};

export function getTrackAssessmentOverview(
	slug: string,
): TrackAssessmentOverview {
	const entry = careerTrackAssessments[slug] ?? DEFAULT_ASSESSMENT_OVERVIEW;
	return {
		assessmentHeadline: entry.assessmentHeadline,
		assessmentAreas: entry.assessmentAreas.map((area) => ({ ...area })),
	};
}

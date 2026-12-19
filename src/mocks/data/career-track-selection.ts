import type { CareerTrackSearchItem } from "@/api/contracts/career-track";

/**
 * Lightweight searchable Career Track catalog for the learner selection flow,
 * covering all 10 technology categories from the Pathvani project document (Section 4.2).
 */
export const careerTrackSelectionOptions: CareerTrackSearchItem[] = [
	// Software Engineering
	{
		slug: "frontend-developer",
		title: "Frontend Developer",
		category: "Software Engineering",
		icon: "layout",
	},
	{
		slug: "backend-developer",
		title: "Backend Developer",
		category: "Software Engineering",
		icon: "server",
	},
	{
		slug: "full-stack-developer",
		title: "Full-Stack Developer",
		category: "Software Engineering",
		icon: "layers",
	},
	{
		slug: "mobile-application-developer",
		title: "Mobile Application Developer",
		category: "Software Engineering",
		icon: "smartphone",
	},
	// Data and Analytics
	{
		slug: "data-analyst",
		title: "Data Analyst",
		category: "Data and Analytics",
		icon: "chart",
	},
	{
		slug: "business-intelligence-analyst",
		title: "Business Intelligence Analyst",
		category: "Data and Analytics",
		icon: "chart",
	},
	{
		slug: "data-scientist",
		title: "Data Scientist",
		category: "Data and Analytics",
		icon: "brain",
	},
	// Artificial Intelligence
	{
		slug: "ai-engineer",
		title: "AI Engineer",
		category: "Artificial Intelligence",
		icon: "brain",
	},
	{
		slug: "machine-learning-engineer",
		title: "Machine Learning Engineer",
		category: "Artificial Intelligence",
		icon: "brain",
	},
	// Cybersecurity
	{
		slug: "security-analyst",
		title: "Security Analyst",
		category: "Cybersecurity",
		icon: "shield",
	},
	{
		slug: "soc-analyst",
		title: "SOC Analyst",
		category: "Cybersecurity",
		icon: "shield",
	},
	{
		slug: "cybersecurity-engineer",
		title: "Cybersecurity Engineer",
		category: "Cybersecurity",
		icon: "shield",
	},
	// Networking
	{
		slug: "network-engineer",
		title: "Network Engineer",
		category: "Networking",
		icon: "network",
	},
	{
		slug: "network-administrator",
		title: "Network Administrator",
		category: "Networking",
		icon: "network",
	},
	// Cloud and Infrastructure
	{
		slug: "cloud-engineer",
		title: "Cloud Engineer",
		category: "Cloud and Infrastructure",
		icon: "cloud",
	},
	{
		slug: "devops-engineer",
		title: "DevOps Engineer",
		category: "Cloud and Infrastructure",
		icon: "cloud",
	},
	// Software Quality Assurance
	{
		slug: "qa-tester",
		title: "QA Tester",
		category: "Software Quality Assurance",
		icon: "check",
	},
	{
		slug: "automation-test-engineer",
		title: "Automation Test Engineer",
		category: "Software Quality Assurance",
		icon: "check",
	},
	// Product and Design
	{
		slug: "ui-ux-designer",
		title: "UI/UX Designer",
		category: "Product and Design",
		icon: "palette",
	},
	// Hardware and Electronics
	{
		slug: "embedded-systems-engineer",
		title: "Embedded Systems Engineer",
		category: "Hardware and Electronics",
		icon: "cpu",
	},
	// Technology Management
	{
		slug: "it-business-analyst",
		title: "IT Business Analyst",
		category: "Technology Management",
		icon: "briefcase",
	},
];

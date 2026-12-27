import type {
	ProfessionalBooking,
	ProfessionalEligibilityState,
	ProfessionalInterviewHistoryItem,
	ProfessionalMentor,
} from "./types";

/**
 * Reference Dhaka date in the 21–27 Dec 2026 Monday–Sunday week
 * matching reference screen 04 ("21–27 Dec · Dhaka time").
 */
export const PRO_REFERENCE_DHAKA_DATE = "2026-12-26";

export const PROFESSIONAL_MENTORS: ProfessionalMentor[] = [
	{
		id: "mentor-ayesha",
		name: "Ayesha Karim",
		initials: "AK",
		avatarUrl: "/images/interviews/mentor-ayesha.jpg",
		title: "Senior ML Engineer",
		company: "Northline AI",
		verified: true,
		nextAvailableLabel: "Sat, 26 Dec · 5:00 PM",
		focusCriteria: [
			"Model Evaluation & Metrics",
			"Applied ML Reasoning",
			"Production Trade-offs",
			"Communication Clarity",
		],
		bio: "Leads ranking and evaluation systems at Northline AI. Focuses on practical metric selection, calibration, and clear engineering communication.",
		slots: [
			{
				id: "slot-ayesha-1",
				dhakaDate: "2026-12-26",
				dayLabel: "Sat, 26 Dec",
				timeLabel: "5:00 PM",
				fullLabel: "Sat, 26 Dec · 5:00 PM",
				available: true,
			},
			{
				id: "slot-ayesha-2",
				dhakaDate: "2026-12-26",
				dayLabel: "Sat, 26 Dec",
				timeLabel: "6:15 PM",
				fullLabel: "Sat, 26 Dec · 6:15 PM",
				available: true,
			},
			{
				id: "slot-ayesha-3",
				dhakaDate: "2026-12-27",
				dayLabel: "Sun, 27 Dec",
				timeLabel: "11:00 AM",
				fullLabel: "Sun, 27 Dec · 11:00 AM",
				available: true,
			},
		],
	},
	{
		id: "mentor-farhan",
		name: "Farhan Aziz",
		initials: "FA",
		avatarUrl: "/images/interviews/mentor-farhan.jpg",
		title: "Data Scientist",
		company: "Fieldwork Labs",
		verified: true,
		nextAvailableLabel: "Sat, 26 Dec · 7:30 PM",
		focusCriteria: [
			"Statistical Foundations",
			"Experiment Design",
			"Feature Engineering",
			"Communication Clarity",
		],
		bio: "Works on experimentation and forecasting pipelines at Fieldwork Labs. Evaluates how candidates reason under noisy, real-world datasets.",
		slots: [
			{
				id: "slot-farhan-1",
				dhakaDate: "2026-12-26",
				dayLabel: "Sat, 26 Dec",
				timeLabel: "7:30 PM",
				fullLabel: "Sat, 26 Dec · 7:30 PM",
				available: true,
			},
			{
				id: "slot-farhan-2",
				dhakaDate: "2026-12-26",
				dayLabel: "Sat, 26 Dec",
				timeLabel: "8:30 PM",
				fullLabel: "Sat, 26 Dec · 8:30 PM",
				available: true,
			},
			{
				id: "slot-farhan-3",
				dhakaDate: "2026-12-27",
				dayLabel: "Sun, 27 Dec",
				timeLabel: "3:00 PM",
				fullLabel: "Sun, 27 Dec · 3:00 PM",
				available: true,
			},
		],
	},
	{
		id: "mentor-tania",
		name: "Tania Rahman",
		initials: "TR",
		avatarUrl: "/images/interviews/mentor-tania.jpg",
		title: "ML Engineering Lead",
		company: "Orbit Data",
		verified: true,
		nextAvailableLabel: "Sun, 27 Dec · 4:00 PM",
		focusCriteria: [
			"ML System Architecture",
			"Latency & Serving Reliability",
			"Monitoring & Drift",
			"Technical Judgment",
		],
		bio: "Manages ML platform infrastructure at Orbit Data. Focuses on end-to-end serving architecture, latency budgets, and failure recovery.",
		slots: [
			{
				id: "slot-tania-1",
				dhakaDate: "2026-12-27",
				dayLabel: "Sun, 27 Dec",
				timeLabel: "4:00 PM",
				fullLabel: "Sun, 27 Dec · 4:00 PM",
				available: true,
			},
			{
				id: "slot-tania-2",
				dhakaDate: "2026-12-27",
				dayLabel: "Sun, 27 Dec",
				timeLabel: "5:30 PM",
				fullLabel: "Sun, 27 Dec · 5:30 PM",
				available: true,
			},
			{
				id: "slot-tania-3",
				dhakaDate: "2026-12-27",
				dayLabel: "Sun, 27 Dec",
				timeLabel: "8:00 PM",
				fullLabel: "Sun, 27 Dec · 8:00 PM",
				available: true,
			},
		],
	},
];

export function getMentorById(
	mentorId: string,
): ProfessionalMentor | undefined {
	return PROFESSIONAL_MENTORS.find((m) => m.id === mentorId);
}

export type ProScenarioKey =
	| "locked"
	| "eligible"
	| "booked"
	| "completed"
	| "permission_lost"
	| "unrounded_borderline";

export const PRO_ELIGIBILITY_PRESETS: Record<
	ProScenarioKey,
	ProfessionalEligibilityState
> = {
	locked: {
		preMentorScore: 46,
		preMentorMax: 60,
		unlockThreshold: 51,
		checkpointsPassed: 4,
		checkpointsRequired: 5,
		passActive: true,
		passLabel: "Active",
		permissionLost: false,
	},
	eligible: {
		preMentorScore: 54.4,
		preMentorMax: 60,
		unlockThreshold: 51,
		checkpointsPassed: 5,
		checkpointsRequired: 5,
		passActive: true,
		passLabel: "Active",
		permissionLost: false,
	},
	booked: {
		preMentorScore: 54.4,
		preMentorMax: 60,
		unlockThreshold: 51,
		checkpointsPassed: 5,
		checkpointsRequired: 5,
		passActive: true,
		passLabel: "Active",
		permissionLost: false,
	},
	completed: {
		preMentorScore: 54.4,
		preMentorMax: 60,
		unlockThreshold: 51,
		checkpointsPassed: 5,
		checkpointsRequired: 5,
		passActive: true,
		passLabel: "Active",
		permissionLost: false,
	},
	permission_lost: {
		preMentorScore: 49.2,
		preMentorMax: 60,
		unlockThreshold: 51,
		checkpointsPassed: 5,
		checkpointsRequired: 5,
		passActive: true,
		passLabel: "Active",
		permissionLost: true,
	},
	unrounded_borderline: {
		preMentorScore: 50.96,
		preMentorMax: 60,
		unlockThreshold: 51,
		checkpointsPassed: 5,
		checkpointsRequired: 5,
		passActive: true,
		passLabel: "Active",
		permissionLost: false,
	},
};

export const INITIAL_PRO_HISTORY: ProfessionalInterviewHistoryItem[] = [
	{
		id: "pro-hist-01",
		mentorName: "Ayesha Karim",
		mentorTitle: "Senior ML Engineer",
		mentorCompany: "Northline AI",
		dateDhakaLabel: "19 Dec 2026 · 5:00 PM Dhaka",
		weekLabel: "14–20 Dec",
		durationMinutes: 10,
		status: "Completed",
		scorecard: {
			id: "sc-mentor-01",
			interviewId: "pro-hist-01",
			mentorName: "Ayesha Karim",
			mentorTitle: "Senior ML Engineer",
			mentorCompany: "Northline AI",
			dateDhakaLabel: "19 Dec 2026 · 5:14 PM Dhaka",
			criteria: [
				{ criterion: "Model Evaluation & Metrics", level: "proficient" },
				{ criterion: "Applied ML Reasoning", level: "proficient" },
				{ criterion: "Production Trade-offs", level: "approaching" },
				{ criterion: "Communication Clarity", level: "strong" },
			],
			strength:
				"Clearly connected precision-recall trade-offs to false-positive customer cost without prompting.",
			improvement:
				"Quantify latency and calibration checks when proposing model changes for production traffic.",
			assessmentNote:
				"Candidate demonstrated reliable evaluation fundamentals and concise communication under time constraints. Ready to deepen serving-side trade-off reasoning before the next weekly session.",
			mustHaveFlags: ["Core Evaluation Fundamentals — Verified"],
			recommendedTopics: [
				"Probability calibration (Platt vs Isotonic)",
				"Offline-online feature skew diagnostics",
			],
			disputeStatus: "none",
		},
	},
	{
		id: "pro-hist-02",
		mentorName: "Farhan Aziz",
		mentorTitle: "Data Scientist",
		mentorCompany: "Fieldwork Labs",
		dateDhakaLabel: "12 Dec 2026 · 7:30 PM Dhaka",
		weekLabel: "7–13 Dec",
		durationMinutes: 10,
		status: "Completed",
		scorecard: {
			id: "sc-mentor-02",
			interviewId: "pro-hist-02",
			mentorName: "Farhan Aziz",
			mentorTitle: "Data Scientist",
			mentorCompany: "Fieldwork Labs",
			dateDhakaLabel: "12 Dec 2026 · 7:46 PM Dhaka",
			criteria: [
				{ criterion: "Statistical Foundations", level: "proficient" },
				{ criterion: "Experiment Design", level: "approaching" },
				{ criterion: "Feature Engineering", level: "proficient" },
				{ criterion: "Communication Clarity", level: "proficient" },
			],
			strength:
				"Quickly identified data leakage inside a cross-validation pipeline and proposed pipeline-scoped transforms.",
			improvement:
				"Practice walking through sample-size power and guardrail metrics in online A/B tests.",
			assessmentNote:
				"Good fundamentals on tabular feature engineering and validation discipline. Needs slightly sharper structure on online experimentation design.",
			mustHaveFlags: ["Leakage-Free Validation — Verified"],
			recommendedTopics: ["A/B test guardrail metrics", "Statistical power"],
			disputeStatus: "none",
		},
	},
];

export const SAMPLE_BOOKED_SESSION: ProfessionalBooking = {
	id: "booking-dec-26",
	mentorId: "mentor-ayesha",
	slotId: "slot-ayesha-1",
	weekStartDate: "2026-12-21",
	dhakaDate: "2026-12-26",
	timeLabel: "Sat, 26 Dec · 5:00 PM",
	focusCriteria: PROFESSIONAL_MENTORS[0].focusCriteria,
	status: "booked",
};

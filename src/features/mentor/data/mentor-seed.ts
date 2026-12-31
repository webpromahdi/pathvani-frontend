import { buildDhakaIso } from "../lib/schedule-utils";
import type {
	ApprovedScoringGuide,
	AvailabilitySlot,
	InterviewEarningRecord,
	MentorInterview,
	MentorProfile,
	MentorScorecard,
	MentorTrackId,
	PayoutDetails,
	PayoutRecord,
	ScorecardCorrectionRequest,
	ScorecardDispute,
} from "../types";

export const APPROVED_SCORING_GUIDES: Record<
	MentorTrackId,
	ApprovedScoringGuide
> = {
	"ml-engineer": {
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		packVersion: "RKP-ML-2026.4",
		approvedAt: "2026-11-15",
		mustHaveSkills: [
			"Preventing data leakage",
			"Precision-recall & threshold selection",
			"Bias-variance diagnosis",
			"Train/validation/test splitting",
			"Feature scaling & regularization",
		],
		recommendedTopicPool: [
			"Precision & recall",
			"Class imbalance",
			"Cross-validation splits",
			"Regularization trade-offs",
			"Feature leakage audits",
			"Calibration & ROC-AUC",
			"Gradient boosting diagnostics",
		],
		feedbackRequirements: [
			"Rate all 3–4 focused criteria using observable technical behaviors.",
			"State one concrete candidate strength grounded in the live discussion.",
			"State one actionable improvement point for the candidate's next sprint.",
			"Review and approve any AI-assisted assessment note before submission.",
		],
		criteria: [
			{
				id: "ml-tech",
				name: "Technical knowledge",
				weightPercent: 30,
				observableBehaviors: {
					insufficient:
						"Confuses core ML concepts (e.g. overfitting vs underfitting, loss vs metric) even after prompting.",
					developing:
						"Recalls definitions accurately but struggles to connect them to model training choices.",
					proficient:
						"Explains core algorithms, regularization, and feature pipelines accurately with clear examples.",
					advanced:
						"Connects mathematical intuition, failure modes, and production trade-offs succinctly.",
				},
				referenceExplanation:
					"Strong candidates articulate how data distribution, model capacity, and objective functions interact rather than reciting textbook definitions.",
				commonMisconceptions: [
					"Assuming accuracy is sufficient on skewed binary classification datasets.",
					"Applying feature scaling or imputation before splitting train and test sets.",
				],
			},
			{
				id: "ml-eval",
				name: "Model evaluation",
				weightPercent: 30,
				observableBehaviors: {
					insufficient:
						"Relies solely on overall accuracy or cannot distinguish false positives from false negatives.",
					developing:
						"Defines precision and recall correctly but hesitates when selecting thresholds or cost trade-offs.",
					proficient:
						"Chooses appropriate metrics (PR-AUC, F1, calibration) and justifies threshold tuning by business cost.",
					advanced:
						"Quantifies asymmetric error costs, slice-level performance, and temporal validation drift cleanly.",
				},
				referenceExplanation:
					"Favor precision when false positives carry high user or operational cost; adjust the decision threshold on a held-out validation set.",
				commonMisconceptions: [
					"Tuning decision thresholds directly on the final test set.",
					"Treating ROC-AUC as sensitive to severe class imbalance in the same way as PR-AUC.",
				],
			},
			{
				id: "ml-problem",
				name: "Problem solving",
				weightPercent: 25,
				observableBehaviors: {
					insufficient:
						"Jumps straight to complex models without clarifying data quality, baseline, or constraints.",
					developing:
						"Identifies one or two diagnostic steps but needs guidance to structure debugging.",
					proficient:
						"Proposes a clean baseline, inspects error slices, and prioritizes high-leverage iterations.",
					advanced:
						"Structures end-to-end hypotheses systematically, isolating data, feature, and latency bottlenecks.",
				},
				referenceExplanation:
					"Effective debugging starts with a simple baseline, verifies data leakage and label integrity, then inspects error slices before increasing model complexity.",
				commonMisconceptions: [
					"Adding deeper architectures before checking label noise or leakage.",
				],
			},
			{
				id: "ml-comm",
				name: "Communication clarity",
				weightPercent: 15,
				observableBehaviors: {
					insufficient:
						"Answers are disorganized or omit reasoning steps needed to follow the technical argument.",
					developing:
						"Covers main ideas but rambles or uses imprecise terminology under follow-up questions.",
					proficient:
						"Explains trade-offs clearly in structured steps and adapts concisely to follow-ups.",
					advanced:
						"Delivers crisp, signposted answers tailored to technical and stakeholder trade-offs.",
				},
				referenceExplanation:
					"Clear communication means stating the recommendation first, backing it with 1–2 technical reasons, and acknowledging the main trade-off.",
				commonMisconceptions: [
					"Listing buzzwords without linking them to the concrete prompt scenario.",
				],
			},
		],
	},
	"data-analyst": {
		trackId: "data-analyst",
		trackName: "Data Analyst",
		packVersion: "RKP-DA-2026.3",
		approvedAt: "2026-11-10",
		mustHaveSkills: [
			"SQL joins & duplicate-grain safety",
			"NULL and missing-value handling",
			"Funnel & retention metric definitions",
			"Experiment & bias awareness",
		],
		recommendedTopicPool: [
			"SQL window functions",
			"Join grain & fan-out",
			"Metric decomposition",
			"Handling NULLs in aggregations",
			"Cohort retention tables",
			"Executive summary framing",
		],
		feedbackRequirements: [
			"Rate all 3–4 focused criteria based strictly on demonstrated reasoning.",
			"Highlight one concrete analytical strength.",
			"Provide one specific practice recommendation for the learner's sprint.",
			"Review and confirm any AI-drafted assessment note before submitting.",
		],
		criteria: [
			{
				id: "da-sql",
				name: "SQL & data querying",
				weightPercent: 35,
				observableBehaviors: {
					insufficient:
						"Cannot structure a GROUP BY or JOIN without creating unintended row duplication.",
					developing:
						"Writes standard aggregations but misses edge cases with LEFT JOIN filters or NULLs.",
					proficient:
						"Writes accurate joins, CTEs, and window functions while guarding table grain.",
					advanced:
						"Optimizes readable analytical SQL and anticipates fan-out, tie-breaking, and null traps.",
				},
				referenceExplanation:
					"Always verify primary key grain before joining fact tables and aggregate prior to joining when one-to-many relationships exist.",
				commonMisconceptions: [
					"Putting right-table predicates in WHERE instead of ON during a LEFT JOIN.",
				],
			},
			{
				id: "da-metrics",
				name: "Metric interpretation",
				weightPercent: 35,
				observableBehaviors: {
					insufficient:
						"Reports headline averages without checking denominator shifts or segments.",
					developing:
						"Breaks down a metric when prompted but struggles to separate mix shift from real decline.",
					proficient:
						"Decomposes KPIs cleanly into numerator, denominator, and cohort/segment drivers.",
					advanced:
						"Identifies Simpson's paradox, seasonality, and guardrail metrics before drawing conclusions.",
				},
				referenceExplanation:
					"A drop in overall conversion rate can come from traffic mix shifts even when every individual channel improved.",
				commonMisconceptions: [
					"Averaging percentages across unequal segment sizes.",
				],
			},
			{
				id: "da-cleaning",
				name: "Data quality & validation",
				weightPercent: 15,
				observableBehaviors: {
					insufficient:
						"Assumes raw tables are clean and skips basic sanity checks.",
					developing:
						"Checks for nulls or duplicates only after anomalies appear in charts.",
					proficient:
						"Validates row counts, date completeness, and outliers systematically before analysis.",
					advanced:
						"Defines repeatable reconciliation checks against source-of-truth totals.",
				},
				referenceExplanation:
					"Reconcile row counts, distinct entity IDs, and date continuity before computing business KPIs.",
				commonMisconceptions: [
					"Dropping rows with NULL values without verifying if missingness is systematic.",
				],
			},
			{
				id: "da-comm",
				name: "Communication clarity",
				weightPercent: 15,
				observableBehaviors: {
					insufficient:
						"Dumps query mechanics without answering the stakeholder decision question.",
					developing:
						"Shares findings accurately but buries the takeaway or skips caveats.",
					proficient:
						"Leads with the business takeaway, supporting evidence, and clear caveats.",
					advanced:
						"Frames crisp, decision-ready recommendations with next investigative steps.",
				},
				referenceExplanation:
					"Lead with the headline insight, follow with the key supporting breakdown, and close with caveats or recommended next actions.",
				commonMisconceptions: [
					"Describing every SQL step instead of answering the business question first.",
				],
			},
		],
	},
};

export const INITIAL_MENTOR_PROFILE: MentorProfile = {
	id: "mentor-rafiq-01",
	displayName: "Rafiq Islam",
	initials: "RI",
	headline: "Senior Machine Learning Engineer",
	organization: "Dhaka AI Systems · Verified Pathvani Mentor",
	approvedTracks: [
		{ id: "ml-engineer", name: "Machine Learning Engineer" },
		{ id: "data-analyst", name: "Data Analyst" },
	],
	verificationStatus: "verified",
	screeningSteps: [
		{
			label: "Identity & qualification verification",
			completedAt: "12 Sep 2026",
		},
		{ label: "Career Track expertise assessment", completedAt: "15 Sep 2026" },
		{
			label: "Trial Mock Interview & reviewer sign-off",
			completedAt: "19 Sep 2026",
		},
		{ label: "Approved Scoring Guide training", completedAt: "21 Sep 2026" },
	],
	calibrationStatus: "calibrated",
	calibrationAgreementPercent: 92,
	calibrationThresholdPercent: 85,
	lastCalibratedDate: "2026-12-02",
	calibrationValidUntil: "2027-03-31",
	sampleAssessments: [
		{
			id: "cal-sample-01",
			title: "Q4 Calibration Sample · Fraud Classifier Thresholds",
			trackId: "ml-engineer",
			trackName: "Machine Learning Engineer",
			candidateAlias: "Standardized Candidate A",
			dueDate: "2026-12-05",
			status: "completed",
			transcriptExcerpt:
				"Candidate explained train/test leakage cleanly, distinguished precision vs recall for fraud alerts, and suggested PR-AUC over accuracy, though needed one follow-up to describe threshold tuning on a separate validation slice.",
			criteria: [
				{
					id: "ml-tech",
					name: "Technical knowledge",
					prompt: "How do you prevent feature leakage in a pipeline?",
					candidateResponse:
						"Fit scalers and imputers only on training folds inside a pipeline object, never across the full dataset.",
					referenceLevel: "proficient",
				},
				{
					id: "ml-eval",
					name: "Model evaluation",
					prompt: "How would you evaluate a 1% fraud positive rate model?",
					candidateResponse:
						"Avoid accuracy; use precision-recall curves and pick the operating threshold on validation data based on manual review capacity.",
					referenceLevel: "proficient",
				},
				{
					id: "ml-problem",
					name: "Problem solving",
					prompt: "Precision dropped after launch. Where do you check first?",
					candidateResponse:
						"Check input feature drift, recent merchant distribution changes, and whether label delay skewed monitoring.",
					referenceLevel: "advanced",
				},
				{
					id: "ml-comm",
					name: "Communication clarity",
					prompt: "Explain false positives to a risk operations lead.",
					candidateResponse:
						"A false positive blocks a legitimate customer transaction, causing support friction even though fraud losses look lower.",
					referenceLevel: "proficient",
				},
			],
			submittedRatings: {
				"ml-tech": "proficient",
				"ml-eval": "proficient",
				"ml-problem": "proficient",
				"ml-comm": "proficient",
			},
			agreementPercent: 94,
			completedAtIso: "2026-12-02T14:20:00+06:00",
		},
		{
			id: "cal-sample-02",
			title: "Q1 2027 Calibration Sample · Funnel Drop Investigation",
			trackId: "data-analyst",
			trackName: "Data Analyst",
			candidateAlias: "Standardized Candidate B",
			dueDate: "2027-01-15",
			status: "assigned",
			transcriptExcerpt:
				"Candidate wrote a working LEFT JOIN query but placed a right-table filter in the WHERE clause until prompted. Decomposed checkout conversion drop accurately by device mix shift and communicated the recommendation clearly.",
			criteria: [
				{
					id: "da-sql",
					name: "SQL & data querying",
					prompt: "Count active users who had zero orders in December.",
					candidateResponse:
						"Used LEFT JOIN users to orders, filtered orders.status = 'completed' in WHERE initially, then moved it to ON after a hint.",
					referenceLevel: "developing",
				},
				{
					id: "da-metrics",
					name: "Metric interpretation",
					prompt:
						"Overall conversion fell 3% while mobile and web stayed flat. Why?",
					candidateResponse:
						"Mix shift: a campaign brought much higher share of lower-converting mobile traffic, pulling down the blended average.",
					referenceLevel: "proficient",
				},
				{
					id: "da-cleaning",
					name: "Data quality & validation",
					prompt:
						"What checks do you run before publishing a weekly KPI report?",
					candidateResponse:
						"Verify latest partition timestamp, distinct user counts against billing, and check for duplicate order IDs.",
					referenceLevel: "proficient",
				},
				{
					id: "da-comm",
					name: "Communication clarity",
					prompt: "Summarize your finding for a product manager in 30 seconds.",
					candidateResponse:
						"Headline: checkout flow is healthy. Blended conversion dipped because mobile traffic grew 40%; recommend optimizing mobile checkout next.",
					referenceLevel: "advanced",
				},
			],
		},
	],
};

function makeMlPrompts() {
	return [
		{
			criterionId: "ml-tech",
			criterionName: "Technical knowledge",
			question:
				"Why should feature scaling and missing-value imputation be fit only on the training split?",
			referenceAnswer:
				"Fitting transformers on the full dataset leaks test distribution statistics (mean, variance, medians) into training, inflating validation metrics and hiding generalization errors.",
			followUpQuestions: [
				"How would you enforce this cleanly inside k-fold cross-validation?",
				"Which preprocessing steps are safe before splitting, if any?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["ml-engineer"].criteria[0].observableBehaviors,
		},
		{
			criterionId: "ml-eval",
			criterionName: "Model evaluation",
			question:
				"When would you prioritize precision over recall in a spam filter?",
			referenceAnswer:
				"Favor precision when blocking a legitimate email would be costly. A higher threshold reduces false positives but may miss some spam.",
			followUpQuestions: [
				"How would you choose the exact probability threshold before shipping?",
				"Why can overall accuracy mislead on a 98% non-spam inbox?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["ml-engineer"].criteria[1].observableBehaviors,
		},
		{
			criterionId: "ml-problem",
			criterionName: "Problem solving",
			question:
				"Your gradient boosted classifier scores 0.94 offline but drops sharply in production. Walk through your first three checks.",
			referenceAnswer:
				"First audit feature parity and leakage between offline and serving pipelines; second inspect input feature drift or schema nulls; third review slice-level errors and delayed label shifts.",
			followUpQuestions: [
				"How do you tell training-serving skew apart from real user behavior drift?",
				"What simple baseline helps isolate whether the issue is data or model complexity?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["ml-engineer"].criteria[2].observableBehaviors,
		},
		{
			criterionId: "ml-comm",
			criterionName: "Communication clarity",
			question:
				"Explain the trade-off between raising the classification threshold and user experience to a non-technical product manager.",
			referenceAnswer:
				"Raising the threshold makes the filter more cautious: fewer important messages get wrongly hidden, though a few extra spam emails may reach the inbox.",
			followUpQuestions: [
				"What single metric pair would you put on their weekly dashboard?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["ml-engineer"].criteria[3].observableBehaviors,
		},
	];
}

function makeDataAnalystPrompts(includeValidation = true) {
	const all = [
		{
			criterionId: "da-sql",
			criterionName: "SQL & data querying",
			question:
				"How can a LEFT JOIN accidentally behave like an INNER JOIN, and how do you avoid inflating SUM totals across a one-to-many join?",
			referenceAnswer:
				"Filtering on a right-table column in WHERE drops unmatched NULL rows; place it in the ON clause. To avoid fan-out inflation, aggregate the many-side table in a CTE before joining.",
			followUpQuestions: [
				"How does COUNT(*) differ from COUNT(column) after a LEFT JOIN?",
				"How would you verify your join didn't duplicate order rows?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["data-analyst"].criteria[0].observableBehaviors,
		},
		{
			criterionId: "da-metrics",
			criterionName: "Metric interpretation",
			question:
				"Weekly checkout conversion fell from 4.8% to 4.1%, yet both mobile and desktop conversion stayed flat. What happened?",
			referenceAnswer:
				"Traffic mix shift (Simpson's paradox): a larger share of sessions came from the lower-converting device segment, lowering the blended conversion rate without any funnel regression.",
			followUpQuestions: [
				"What follow-up segmentation would you run to confirm the hypothesis?",
				"Which guardrail metric should accompany checkout conversion?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["data-analyst"].criteria[1].observableBehaviors,
		},
		{
			criterionId: "da-cleaning",
			criterionName: "Data quality & validation",
			question:
				"Before sharing a monthly revenue dashboard, what three data validation checks do you run?",
			referenceAnswer:
				"Check partition freshness and missing dates, reconcile net revenue totals against finance/payment settlement logs, and verify primary key uniqueness and unexpected NULL spikes.",
			followUpQuestions: [
				"When should you impute missing values vs flag them explicitly?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["data-analyst"].criteria[2].observableBehaviors,
		},
		{
			criterionId: "da-comm",
			criterionName: "Communication clarity",
			question:
				"Deliver a 30-second executive takeaway on a retention drop in Dhaka sign-ups.",
			referenceAnswer:
				"Lead with the headline impact, pinpoint the primary cohort or funnel step driving the drop, note data caveats, and suggest one concrete product experiment.",
			followUpQuestions: [
				"What detail would you keep in an appendix instead of the opening summary?",
			],
			scoringNotes:
				APPROVED_SCORING_GUIDES["data-analyst"].criteria[3].observableBehaviors,
		},
	];
	return includeValidation ? all : [all[0], all[1], all[3]];
}

/**
 * Unified schedule for Mon 28 Dec 2026 – Sun 3 Jan 2027 (Asia/Dhaka):
 * Mon 28: 3 slots (all completed)
 * Tue 29: 2 slots (all completed)
 * Wed 30: 6 slots (7:00 Completed, 7:30 Completed, 8:00 Booked Nadia, 8:30 Booked Tanvir, 8:45 Available, 9:00 Booked Sadia)
 * Thu 31: 4 slots (7:00 Booked Zarin, 8:00 Booked Arif, 8:30 Available, 9:00 Available)
 * Fri 01: 0 slots
 * Sat 02: 0 slots
 * Sun 03: 3 slots (7:00, 7:30, 8:00 Available)
 */
export const INITIAL_AVAILABILITY_SLOTS: AvailabilitySlot[] = [
	// Mon 28 Dec 2026 — 3 slots (completed)
	{
		id: "slot-mon-1",
		date: "2026-12-28",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "completed",
		interviewId: "int-hist-mon-1",
	},
	{
		id: "slot-mon-2",
		date: "2026-12-28",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "completed",
		interviewId: "int-hist-mon-2",
	},
	{
		id: "slot-mon-3",
		date: "2026-12-28",
		startMinute: 21 * 60,
		endMinute: 21 * 60 + 10,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "completed",
		interviewId: "int-hist-mon-3",
	},
	// Tue 29 Dec 2026 — 2 slots (completed)
	{
		id: "slot-tue-1",
		date: "2026-12-29",
		startMinute: 19 * 60 + 30,
		endMinute: 19 * 60 + 40,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "completed",
		interviewId: "int-hist-tue-1",
	},
	{
		id: "slot-tue-2",
		date: "2026-12-29",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "completed",
		interviewId: "int-hist-tue-2",
	},
	// Wed 30 Dec 2026 — 6 slots (matching Screenshot 02 verbatim!)
	{
		id: "slot-wed-1",
		date: "2026-12-30",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "completed",
		interviewId: "int-pending-1",
	},
	{
		id: "slot-wed-2",
		date: "2026-12-30",
		startMinute: 19 * 60 + 30,
		endMinute: 19 * 60 + 40,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "completed",
		interviewId: "int-pending-2",
	},
	{
		id: "slot-wed-3",
		date: "2026-12-30",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "booked",
		interviewId: "int-nadia",
	},
	{
		id: "slot-wed-4",
		date: "2026-12-30",
		startMinute: 20 * 60 + 30,
		endMinute: 20 * 60 + 40,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "booked",
		interviewId: "int-tanvir",
	},
	{
		id: "slot-wed-5",
		date: "2026-12-30",
		startMinute: 20 * 60 + 45,
		endMinute: 20 * 60 + 55,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "available",
	},
	{
		id: "slot-wed-6",
		date: "2026-12-30",
		startMinute: 21 * 60,
		endMinute: 21 * 60 + 10,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "booked",
		interviewId: "int-sadia",
	},
	// Thu 31 Dec 2026 — 4 slots
	{
		id: "slot-thu-1",
		date: "2026-12-31",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "booked",
		interviewId: "int-zarin",
	},
	{
		id: "slot-thu-2",
		date: "2026-12-31",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "booked",
		interviewId: "int-arif",
	},
	{
		id: "slot-thu-3",
		date: "2026-12-31",
		startMinute: 20 * 60 + 30,
		endMinute: 20 * 60 + 40,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "available",
	},
	{
		id: "slot-thu-4",
		date: "2026-12-31",
		startMinute: 21 * 60,
		endMinute: 21 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "available",
	},
	// Sun 3 Jan 2027 — 3 available slots
	{
		id: "slot-sun-1",
		date: "2027-01-03",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "available",
	},
	{
		id: "slot-sun-2",
		date: "2027-01-03",
		startMinute: 19 * 60 + 30,
		endMinute: 19 * 60 + 40,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		status: "available",
	},
	{
		id: "slot-sun-3",
		date: "2027-01-03",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		status: "available",
	},
];

export const INITIAL_INTERVIEWS: MentorInterview[] = [
	// NEXT INTERVIEW — Nadia Rahman (Wed 30 Dec, 8:00–8:10 PM)
	{
		id: "int-nadia",
		slotId: "slot-wed-3",
		candidateId: "cand-nadia",
		candidateName: "Nadia Rahman",
		candidateInitials: "NR",
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		date: "2026-12-30",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-30", 20 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-30", 20 * 60 + 10),
		status: "upcoming",
		startsInMinutes: 2,
		criteriaPrompts: makeMlPrompts(),
		preparation: {
			preMentorScore: 54.6,
			preMentorMax: 60,
			checkpointsPassed: 6,
			checkpointsRequired: 6,
			weeklySprintConsistency: "92% (6 of 6 planned sessions)",
			completedQuestsCount: 28,
			focusTopics: [
				"Model evaluation",
				"Precision & recall",
				"Feature leakage prevention",
			],
			weakAreas: [
				"Threshold selection on imbalanced datasets",
				"PR-AUC vs ROC-AUC",
			],
			recentHighlight:
				"Completed Chapter Checkpoint on Supervised Evaluation independently with 88% mastery.",
			previousProInterviewsCount: 1,
		},
		issueReports: [],
	},
	// UPCOMING 1 — Tanvir Ahmed (Wed 30 Dec, 8:30 PM)
	{
		id: "int-tanvir",
		slotId: "slot-wed-4",
		candidateId: "cand-tanvir",
		candidateName: "Tanvir Ahmed",
		candidateInitials: "TA",
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		date: "2026-12-30",
		startMinute: 20 * 60 + 30,
		endMinute: 20 * 60 + 40,
		scheduledStartIso: buildDhakaIso("2026-12-30", 20 * 60 + 30),
		scheduledEndIso: buildDhakaIso("2026-12-30", 20 * 60 + 40),
		status: "upcoming",
		criteriaPrompts: makeMlPrompts(),
		preparation: {
			preMentorScore: 52.4,
			preMentorMax: 60,
			checkpointsPassed: 6,
			checkpointsRequired: 6,
			weeklySprintConsistency: "86% (5 of 6 planned sessions)",
			completedQuestsCount: 24,
			focusTopics: [
				"Bias-variance trade-off",
				"Cross-validation splits",
				"Production drift checks",
			],
			weakAreas: ["Regularization hyperparameter trade-offs"],
			recentHighlight:
				"Strong performance in Feature Engineering missions; first professional mock interview.",
			previousProInterviewsCount: 0,
		},
		issueReports: [],
	},
	// UPCOMING 2 — Sadia Afrin (Wed 30 Dec, 9:00 PM)
	{
		id: "int-sadia",
		slotId: "slot-wed-6",
		candidateId: "cand-sadia",
		candidateName: "Sadia Afrin",
		candidateInitials: "SA",
		trackId: "data-analyst",
		trackName: "Data Analyst",
		date: "2026-12-30",
		startMinute: 21 * 60,
		endMinute: 21 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-30", 21 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-30", 21 * 60 + 10),
		status: "upcoming",
		criteriaPrompts: makeDataAnalystPrompts(true),
		preparation: {
			preMentorScore: 53.8,
			preMentorMax: 60,
			checkpointsPassed: 5,
			checkpointsRequired: 5,
			weeklySprintConsistency: "90% (5 of 5 planned sessions)",
			completedQuestsCount: 26,
			focusTopics: [
				"SQL window functions",
				"Funnel conversion decomposition",
				"Executive summary clarity",
			],
			weakAreas: ["Handling NULLs in LEFT JOIN filters"],
			recentHighlight:
				"Passed SQL Analytics Checkpoint on first independent attempt.",
			previousProInterviewsCount: 2,
		},
		issueReports: [],
	},
	// UPCOMING 3 — Zarin Tasnim (Thu 31 Dec, 7:00 PM)
	{
		id: "int-zarin",
		slotId: "slot-thu-1",
		candidateId: "cand-zarin",
		candidateName: "Zarin Tasnim",
		candidateInitials: "ZT",
		trackId: "data-analyst",
		trackName: "Data Analyst",
		date: "2026-12-31",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-31", 19 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-31", 19 * 60 + 10),
		status: "upcoming",
		criteriaPrompts: makeDataAnalystPrompts(false), // 3 criteria example
		preparation: {
			preMentorScore: 51.9,
			preMentorMax: 60,
			checkpointsPassed: 5,
			checkpointsRequired: 5,
			weeklySprintConsistency: "84% (4 of 5 planned sessions)",
			completedQuestsCount: 22,
			focusTopics: ["Cohort retention tables", "Join grain & fan-out"],
			weakAreas: ["Mix-shift vs true funnel drop"],
			recentHighlight:
				"Improved Peer Mock Interview communication rating to Proficient this week.",
			previousProInterviewsCount: 1,
		},
		issueReports: [],
	},
	// UPCOMING 4 — Arif Hasan (Thu 31 Dec, 8:00 PM)
	{
		id: "int-arif",
		slotId: "slot-thu-2",
		candidateId: "cand-arif",
		candidateName: "Arif Hasan",
		candidateInitials: "AH",
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		date: "2026-12-31",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-31", 20 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-31", 20 * 60 + 10),
		status: "upcoming",
		criteriaPrompts: makeMlPrompts(),
		preparation: {
			preMentorScore: 55.2,
			preMentorMax: 60,
			checkpointsPassed: 6,
			checkpointsRequired: 6,
			weeklySprintConsistency: "95% (6 of 6 planned sessions)",
			completedQuestsCount: 31,
			focusTopics: ["Gradient boosting diagnostics", "Calibration & ROC-AUC"],
			weakAreas: ["Explaining error costs concisely to stakeholders"],
			recentHighlight:
				"Completed 3 consecutive Targeted Reviews on Class Imbalance with full mastery.",
			previousProInterviewsCount: 2,
		},
		issueReports: [],
	},
	// PENDING SCORECARD 1 — Farhana Yasmin (Wed 30 Dec, 7:00 PM, Data Analyst — 3 criteria)
	{
		id: "int-pending-1",
		slotId: "slot-wed-1",
		candidateId: "cand-farhana",
		candidateName: "Farhana Yasmin",
		candidateInitials: "FY",
		trackId: "data-analyst",
		trackName: "Data Analyst",
		date: "2026-12-30",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-30", 19 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-30", 19 * 60 + 10),
		status: "awaiting_scorecard",
		completedAtIso: buildDhakaIso("2026-12-30", 19 * 60 + 10),
		criteriaPrompts: makeDataAnalystPrompts(false),
		preparation: {
			preMentorScore: 52.8,
			preMentorMax: 60,
			checkpointsPassed: 5,
			checkpointsRequired: 5,
			weeklySprintConsistency: "88% (5 of 5 planned sessions)",
			completedQuestsCount: 25,
			focusTopics: ["SQL joins & grain", "Metric decomposition"],
			weakAreas: ["Aggregate-before-join optimization"],
			recentHighlight:
				"Finished SQL Window Functions module with 86% accuracy.",
			previousProInterviewsCount: 1,
		},
		issueReports: [],
	},
	// PENDING SCORECARD 2 — Mahmudul Hasan (Wed 30 Dec, 7:30 PM, ML Engineer — 4 criteria)
	{
		id: "int-pending-2",
		slotId: "slot-wed-2",
		candidateId: "cand-mahmudul",
		candidateName: "Mahmudul Hasan",
		candidateInitials: "MH",
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		date: "2026-12-30",
		startMinute: 19 * 60 + 30,
		endMinute: 19 * 60 + 40,
		scheduledStartIso: buildDhakaIso("2026-12-30", 19 * 60 + 30),
		scheduledEndIso: buildDhakaIso("2026-12-30", 19 * 60 + 40),
		status: "awaiting_scorecard",
		completedAtIso: buildDhakaIso("2026-12-30", 19 * 60 + 40),
		criteriaPrompts: makeMlPrompts(),
		preparation: {
			preMentorScore: 53.1,
			preMentorMax: 60,
			checkpointsPassed: 6,
			checkpointsRequired: 6,
			weeklySprintConsistency: "85% (5 of 6 planned sessions)",
			completedQuestsCount: 27,
			focusTopics: ["Data leakage audits", "Model evaluation"],
			weakAreas: ["Communicating threshold trade-offs"],
			recentHighlight:
				"Passed Supervised Learning Checkpoint independently on second attempt.",
			previousProInterviewsCount: 1,
		},
		issueReports: [],
	},
	// HISTORY — Tue 29 Dec, 8:00 PM (ML Engineer)
	{
		id: "int-hist-tue-2",
		slotId: "slot-tue-2",
		candidateId: "cand-imran",
		candidateName: "Imran Chowdhury",
		candidateInitials: "IC",
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		date: "2026-12-29",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-29", 20 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-29", 20 * 60 + 10),
		status: "completed",
		completedAtIso: buildDhakaIso("2026-12-29", 20 * 60 + 10),
		criteriaPrompts: makeMlPrompts(),
		preparation: {
			preMentorScore: 54.0,
			preMentorMax: 60,
			checkpointsPassed: 6,
			checkpointsRequired: 6,
			weeklySprintConsistency: "91% (5 of 5 planned sessions)",
			completedQuestsCount: 29,
			focusTopics: ["Model evaluation", "Problem solving"],
			weakAreas: ["Calibration plots"],
			recentHighlight: "Completed 3 Peer Mock Interviews with Proficient avg.",
			previousProInterviewsCount: 2,
		},
		issueReports: [],
	},
	// HISTORY — Tue 29 Dec, 7:30 PM (Data Analyst)
	{
		id: "int-hist-tue-1",
		slotId: "slot-tue-1",
		candidateId: "cand-nusrat",
		candidateName: "Nusrat Jahan",
		candidateInitials: "NJ",
		trackId: "data-analyst",
		trackName: "Data Analyst",
		date: "2026-12-29",
		startMinute: 19 * 60 + 30,
		endMinute: 19 * 60 + 40,
		scheduledStartIso: buildDhakaIso("2026-12-29", 19 * 60 + 30),
		scheduledEndIso: buildDhakaIso("2026-12-29", 19 * 60 + 40),
		status: "completed",
		completedAtIso: buildDhakaIso("2026-12-29", 19 * 60 + 40),
		criteriaPrompts: makeDataAnalystPrompts(true),
		preparation: {
			preMentorScore: 56.1,
			preMentorMax: 60,
			checkpointsPassed: 5,
			checkpointsRequired: 5,
			weeklySprintConsistency: "96% (5 of 5 planned sessions)",
			completedQuestsCount: 33,
			focusTopics: ["SQL window functions", "Metric interpretation"],
			weakAreas: ["Handling missing dates in cohort queries"],
			recentHighlight: "Ranked top 10% in Batch consistency.",
			previousProInterviewsCount: 3,
		},
		issueReports: [],
	},
	// HISTORY — Mon 28 Dec, 9:00 PM (Data Analyst)
	{
		id: "int-hist-mon-3",
		slotId: "slot-mon-3",
		candidateId: "cand-shakib",
		candidateName: "Shakib Al Mamun",
		candidateInitials: "SM",
		trackId: "data-analyst",
		trackName: "Data Analyst",
		date: "2026-12-28",
		startMinute: 21 * 60,
		endMinute: 21 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-28", 21 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-28", 21 * 60 + 10),
		status: "completed",
		completedAtIso: buildDhakaIso("2026-12-28", 21 * 60 + 10),
		criteriaPrompts: makeDataAnalystPrompts(true),
		preparation: {
			preMentorScore: 51.5,
			preMentorMax: 60,
			checkpointsPassed: 5,
			checkpointsRequired: 5,
			weeklySprintConsistency: "82% (4 of 5 planned sessions)",
			completedQuestsCount: 21,
			focusTopics: ["Join grain & fan-out", "Data quality & validation"],
			weakAreas: ["Null filtering in outer joins"],
			recentHighlight:
				"Unlocked Final Boss this week after restoring 51+ score.",
			previousProInterviewsCount: 1,
		},
		issueReports: [],
	},
	// HISTORY — Mon 28 Dec, 8:00 PM (Data Analyst)
	{
		id: "int-hist-mon-2",
		slotId: "slot-mon-2",
		candidateId: "cand-tasnia",
		candidateName: "Tasnia Kabir",
		candidateInitials: "TK",
		trackId: "data-analyst",
		trackName: "Data Analyst",
		date: "2026-12-28",
		startMinute: 20 * 60,
		endMinute: 20 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-28", 20 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-28", 20 * 60 + 10),
		status: "completed",
		completedAtIso: buildDhakaIso("2026-12-28", 20 * 60 + 10),
		criteriaPrompts: makeDataAnalystPrompts(false),
		preparation: {
			preMentorScore: 53.4,
			preMentorMax: 60,
			checkpointsPassed: 5,
			checkpointsRequired: 5,
			weeklySprintConsistency: "89% (5 of 5 planned sessions)",
			completedQuestsCount: 27,
			focusTopics: ["Executive summary framing", "Metric decomposition"],
			weakAreas: ["Leading with the recommendation"],
			recentHighlight: "Consistent Weekly Sprint streak for 4 weeks.",
			previousProInterviewsCount: 2,
		},
		issueReports: [],
	},
	// HISTORY — Mon 28 Dec, 7:00 PM (ML Engineer)
	{
		id: "int-hist-mon-1",
		slotId: "slot-mon-1",
		candidateId: "cand-rafi",
		candidateName: "Rafiul Karim",
		candidateInitials: "RK",
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		date: "2026-12-28",
		startMinute: 19 * 60,
		endMinute: 19 * 60 + 10,
		scheduledStartIso: buildDhakaIso("2026-12-28", 19 * 60),
		scheduledEndIso: buildDhakaIso("2026-12-28", 19 * 60 + 10),
		status: "completed",
		completedAtIso: buildDhakaIso("2026-12-28", 19 * 60 + 10),
		criteriaPrompts: makeMlPrompts(),
		preparation: {
			preMentorScore: 55.8,
			preMentorMax: 60,
			checkpointsPassed: 6,
			checkpointsRequired: 6,
			weeklySprintConsistency: "94% (6 of 6 planned sessions)",
			completedQuestsCount: 34,
			focusTopics: ["Bias-variance diagnosis", "Production drift checks"],
			weakAreas: ["Serving latency trade-offs"],
			recentHighlight: "Third qualifying Mentor Mock Interview completed.",
			previousProInterviewsCount: 2,
		},
		issueReports: [],
	},
];

export const INITIAL_SCORECARDS: Record<string, MentorScorecard> = {
	// Pre-seeded draft for Nadia Rahman matching Screenshot 05 closely once opened!
	"int-nadia": {
		interviewId: "int-nadia",
		status: "draft",
		ratings: {
			"ml-tech": "proficient",
			"ml-eval": "developing",
			"ml-problem": "proficient",
			"ml-comm": "advanced",
		},
		strength: "Explains trade-offs clearly.",
		improvement: "Practise choosing decision thresholds.",
		assessmentNote:
			"Nadia explained false positives clearly. Practise comparing thresholds on imbalanced datasets.",
		mustHaveFlags: [],
		recommendedTopics: ["Precision & recall", "Class imbalance"],
		aiDraftUsed: false,
		updatedAtIso: buildDhakaIso("2026-12-30", 20 * 60 + 10),
		countedTowardVerification: true,
	},
	// Pending Scorecard 1 — partial draft ready for recovery/completion
	"int-pending-1": {
		interviewId: "int-pending-1",
		status: "draft",
		ratings: {
			"da-sql": "proficient",
			"da-metrics": "developing",
			"da-comm": null,
		},
		strength: "Aggregated order totals cleanly in a CTE before joining.",
		improvement: "Check traffic mix shift before diagnosing funnel drops.",
		assessmentNote: "",
		mustHaveFlags: [],
		recommendedTopics: ["Metric decomposition"],
		aiDraftUsed: false,
		updatedAtIso: buildDhakaIso("2026-12-30", 19 * 60 + 12),
		countedTowardVerification: true,
	},
	// Pending Scorecard 2 — fresh empty draft
	"int-pending-2": {
		interviewId: "int-pending-2",
		status: "draft",
		ratings: {
			"ml-tech": null,
			"ml-eval": null,
			"ml-problem": null,
			"ml-comm": null,
		},
		strength: "",
		improvement: "",
		assessmentNote: "",
		mustHaveFlags: [],
		recommendedTopics: [],
		aiDraftUsed: false,
		updatedAtIso: buildDhakaIso("2026-12-30", 19 * 60 + 41),
		countedTowardVerification: true,
	},
	// Submitted read-only scorecards for History
	"int-hist-tue-2": {
		interviewId: "int-hist-tue-2",
		status: "submitted",
		ratings: {
			"ml-tech": "proficient",
			"ml-eval": "developing",
			"ml-problem": "proficient",
			"ml-comm": "proficient",
		},
		strength:
			"Identified train/test scaling leakage immediately without hints.",
		improvement:
			"Quantify precision-recall trade-offs using validation curves.",
		assessmentNote:
			"Imran demonstrated strong pipeline hygiene and structured debugging. Spending one sprint on PR-AUC and threshold calibration will close his main gap.",
		mustHaveFlags: ["Precision-recall & threshold selection"],
		recommendedTopics: ["Precision & recall", "Calibration & ROC-AUC"],
		aiDraftUsed: true,
		updatedAtIso: buildDhakaIso("2026-12-29", 20 * 60 + 18),
		submittedAtIso: buildDhakaIso("2026-12-29", 20 * 60 + 18),
		countedTowardVerification: true,
	},
	"int-hist-tue-1": {
		interviewId: "int-hist-tue-1",
		status: "submitted",
		ratings: {
			"da-sql": "advanced",
			"da-metrics": "proficient",
			"da-cleaning": "proficient",
			"da-comm": "advanced",
		},
		strength:
			"Led with the executive takeaway and backed it with segment data.",
		improvement:
			"Mention partition latency checks when explaining KPI freshness.",
		assessmentNote:
			"Nusrat handled window functions and Simpson's paradox smoothly. Ready for senior-style analytical case prompts.",
		mustHaveFlags: [],
		recommendedTopics: ["Cohort retention tables"],
		aiDraftUsed: false,
		updatedAtIso: buildDhakaIso("2026-12-29", 19 * 60 + 49),
		submittedAtIso: buildDhakaIso("2026-12-29", 19 * 60 + 49),
		countedTowardVerification: true,
	},
	"int-hist-mon-3": {
		interviewId: "int-hist-mon-3",
		status: "submitted",
		ratings: {
			"da-sql": "developing",
			"da-metrics": "proficient",
			"da-cleaning": "developing",
			"da-comm": "proficient",
		},
		strength:
			"Clear business framing once the metric breakdown was established.",
		improvement: "Practice keeping LEFT JOIN filters in the ON clause.",
		assessmentNote:
			"Shakib reasoned well about channel mix shift, but needs tighter SQL edge-case discipline around NULL handling and join grain.",
		mustHaveFlags: ["SQL joins & duplicate-grain safety"],
		recommendedTopics: [
			"Join grain & fan-out",
			"Handling NULLs in aggregations",
		],
		aiDraftUsed: true,
		updatedAtIso: buildDhakaIso("2026-12-28", 21 * 60 + 19),
		submittedAtIso: buildDhakaIso("2026-12-28", 21 * 60 + 19),
		countedTowardVerification: true,
	},
	"int-hist-mon-2": {
		interviewId: "int-hist-mon-2",
		status: "submitted",
		ratings: {
			"da-sql": "proficient",
			"da-metrics": "proficient",
			"da-comm": "developing",
		},
		strength: "Accurate SQL debugging and systematic funnel decomposition.",
		improvement:
			"State the headline insight before walking through query steps.",
		assessmentNote:
			"Tasnia's analytical foundation is solid. Structuring answers top-down will make her technical communication more persuasive.",
		mustHaveFlags: [],
		recommendedTopics: ["Executive summary framing"],
		aiDraftUsed: false,
		updatedAtIso: buildDhakaIso("2026-12-28", 20 * 60 + 16),
		submittedAtIso: buildDhakaIso("2026-12-28", 20 * 60 + 16),
		countedTowardVerification: true,
	},
	"int-hist-mon-1": {
		interviewId: "int-hist-mon-1",
		status: "submitted",
		ratings: {
			"ml-tech": "advanced",
			"ml-eval": "proficient",
			"ml-problem": "advanced",
			"ml-comm": "proficient",
		},
		strength:
			"Structured production drift debugging from data integrity down to slice metrics.",
		improvement:
			"Tie offline metric gains more tightly to serving latency budgets.",
		assessmentNote:
			"Rafiul delivered a confident, thorough interview across all four criteria and meets professional verification benchmarks.",
		mustHaveFlags: [],
		recommendedTopics: ["Gradient boosting diagnostics"],
		aiDraftUsed: false,
		updatedAtIso: buildDhakaIso("2026-12-28", 19 * 60 + 17),
		submittedAtIso: buildDhakaIso("2026-12-28", 19 * 60 + 17),
		countedTowardVerification: true,
	},
};

export const INITIAL_DISPUTES: ScorecardDispute[] = [
	{
		id: "disp-01",
		interviewId: "int-hist-tue-2",
		candidateName: "Imran Chowdhury",
		trackName: "Machine Learning Engineer",
		interviewDateLabel: "29 Dec 2026 · 8:00 PM",
		raisedAtIso: "2026-12-30T10:15:00+06:00",
		reason:
			"Candidate asked for clarification on the Model Evaluation rating ('Developing'), noting they mentioned PR-AUC during the follow-up.",
		status: "under_review",
		mentorResponse:
			"Candidate named PR-AUC after prompting but did not explain how to pick the operating threshold on a held-out validation set. Rating aligns with Scoring Guide RKP-ML-2026.4.",
	},
	{
		id: "disp-02",
		interviewId: "int-hist-mon-3",
		candidateName: "Shakib Al Mamun",
		trackName: "Data Analyst",
		interviewDateLabel: "28 Dec 2026 · 9:00 PM",
		raisedAtIso: "2026-12-29T09:40:00+06:00",
		reason:
			"Candidate reported a brief 20-second microphone drop during the SQL validation question.",
		status: "resolved",
		mentorResponse:
			"Confirmed audio reconnected cleanly within 20 seconds and extra time was given for the SQL response.",
		resolutionNote:
			"Platform Admin upheld original scorecard; no redo required as full response time was provided.",
		resolvedAtIso: "2026-12-29T16:10:00+06:00",
	},
];

export const INITIAL_CORRECTIONS: ScorecardCorrectionRequest[] = [
	{
		id: "corr-01",
		interviewId: "int-hist-mon-2",
		candidateName: "Tasnia Kabir",
		trackName: "Data Analyst",
		requestedAtIso: "2026-12-28T21:05:00+06:00",
		affectedSection: "Recommended topics",
		reason:
			"Added 'Metric decomposition' alongside 'Executive summary framing' for better sprint alignment.",
		proposedSummary:
			"Append 'Metric decomposition' to recommended preparation topics (no criterion rating change).",
		status: "approved",
		adminNote:
			"Recorded as append-only scorecard correction ledger entry #SC-418.",
	},
];

/**
 * 24 December 2026 interviews × ৳500 = ৳12,000 Earned this month.
 * 6 Pending × ৳500 = ৳3,000 Pending payment.
 * 18 Released in Dec (৳9,000) + Oct & Nov paid batches (৳39,000) = ৳48,000 Total received!
 * Top 6 rows match Screenshot 03 verbatim.
 */
export const INITIAL_EARNINGS: InterviewEarningRecord[] = [
	// Page 1 (rows 1–6 match Screenshot 03 verbatim)
	{
		id: "earn-01",
		interviewId: "int-pending-2",
		date: "2026-12-30",
		monthKey: "2026-12",
		startMinute: 19 * 60 + 30,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		candidateName: "Mahmudul Hasan",
		amountBdt: 500,
		status: "pending",
		scorecardSubmitted: false,
	},
	{
		id: "earn-02",
		interviewId: "int-pending-1",
		date: "2026-12-30",
		monthKey: "2026-12",
		startMinute: 19 * 60,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		candidateName: "Farhana Yasmin",
		amountBdt: 500,
		status: "pending",
		scorecardSubmitted: false,
	},
	{
		id: "earn-03",
		interviewId: "int-hist-tue-2",
		date: "2026-12-29",
		monthKey: "2026-12",
		startMinute: 20 * 60,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		candidateName: "Imran Chowdhury",
		amountBdt: 500,
		status: "pending",
		scorecardSubmitted: true,
	},
	{
		id: "earn-04",
		interviewId: "int-hist-mon-3",
		date: "2026-12-28",
		monthKey: "2026-12",
		startMinute: 21 * 60,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		candidateName: "Shakib Al Mamun",
		amountBdt: 500,
		status: "released",
		payoutId: "pay-2026-12-w4",
		scorecardSubmitted: true,
	},
	{
		id: "earn-05",
		date: "2026-12-27",
		monthKey: "2026-12",
		startMinute: 19 * 60,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		candidateName: "Mehedi Hasan",
		amountBdt: 500,
		status: "released",
		payoutId: "pay-2026-12-w4",
		scorecardSubmitted: true,
	},
	{
		id: "earn-06",
		date: "2026-12-26",
		monthKey: "2026-12",
		startMinute: 20 * 60,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		candidateName: "Anika Tabassum",
		amountBdt: 500,
		status: "released",
		payoutId: "pay-2026-12-w4",
		scorecardSubmitted: true,
	},
	// Remaining 18 December 2026 interviews (3 pending + 15 released -> total 6 pending = ৳3,000, 18 released = ৳9,000, total Dec = 24 = ৳12,000)
	{
		id: "earn-07",
		interviewId: "int-hist-tue-1",
		date: "2026-12-29",
		monthKey: "2026-12",
		startMinute: 19 * 60 + 30,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		candidateName: "Nusrat Jahan",
		amountBdt: 500,
		status: "pending",
		scorecardSubmitted: true,
	},
	{
		id: "earn-08",
		interviewId: "int-hist-mon-2",
		date: "2026-12-28",
		monthKey: "2026-12",
		startMinute: 20 * 60,
		trackId: "data-analyst",
		trackName: "Data Analyst",
		candidateName: "Tasnia Kabir",
		amountBdt: 500,
		status: "pending",
		scorecardSubmitted: true,
	},
	{
		id: "earn-09",
		interviewId: "int-hist-mon-1",
		date: "2026-12-28",
		monthKey: "2026-12",
		startMinute: 19 * 60,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		candidateName: "Rafiul Karim",
		amountBdt: 500,
		status: "pending",
		scorecardSubmitted: true,
	},
	...[
		{
			d: "2026-12-24",
			m: 19 * 60 + 30,
			t: "ml-engineer" as const,
			n: "Samira Haque",
			p: "pay-2026-12-w4",
		},
		{
			d: "2026-12-23",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Ashraful Islam",
			p: "pay-2026-12-w4",
		},
		{
			d: "2026-12-22",
			m: 19 * 60,
			t: "ml-engineer" as const,
			n: "Tanjila Akter",
			p: "pay-2026-12-w4",
		},
		{
			d: "2026-12-21",
			m: 20 * 60 + 30,
			t: "data-analyst" as const,
			n: "Fahim Rahman",
			p: "pay-2026-12-w3",
		},
		{
			d: "2026-12-20",
			m: 19 * 60,
			t: "ml-engineer" as const,
			n: "Lamia Sultana",
			p: "pay-2026-12-w3",
		},
		{
			d: "2026-12-19",
			m: 21 * 60,
			t: "ml-engineer" as const,
			n: "Sajid Hossain",
			p: "pay-2026-12-w3",
		},
		{
			d: "2026-12-18",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Nabila Chowdhury",
			p: "pay-2026-12-w3",
		},
		{
			d: "2026-12-16",
			m: 19 * 60 + 30,
			t: "ml-engineer" as const,
			n: "Hasibul Alam",
			p: "pay-2026-12-w3",
		},
		{
			d: "2026-12-15",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Maliha Karim",
			p: "pay-2026-12-w3",
		},
		{
			d: "2026-12-13",
			m: 19 * 60,
			t: "ml-engineer" as const,
			n: "Shafiqul Bari",
			p: "pay-2026-12-w2",
		},
		{
			d: "2026-12-12",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Raisa Nawar",
			p: "pay-2026-12-w2",
		},
		{
			d: "2026-12-10",
			m: 19 * 60 + 30,
			t: "ml-engineer" as const,
			n: "Jawadul Haque",
			p: "pay-2026-12-w2",
		},
		{
			d: "2026-12-08",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Mim Akter",
			p: "pay-2026-12-w2",
		},
		{
			d: "2026-12-06",
			m: 19 * 60,
			t: "ml-engineer" as const,
			n: "Nafis Iqbal",
			p: "pay-2026-12-w2",
		},
		{
			d: "2026-12-04",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Sadia Islam",
			p: "pay-2026-12-w2",
		},
	].map(
		(row, idx): InterviewEarningRecord => ({
			id: `earn-dec-${idx + 10}`,
			date: row.d,
			monthKey: "2026-12",
			startMinute: row.m,
			trackId: row.t,
			trackName:
				row.t === "ml-engineer" ? "Machine Learning Engineer" : "Data Analyst",
			candidateName: row.n,
			amountBdt: 500,
			status: "released",
			payoutId: row.p,
			scorecardSubmitted: true,
		}),
	),
	// November 2026 sample records (for month filter exploration)
	...[
		{
			d: "2026-11-28",
			m: 20 * 60,
			t: "ml-engineer" as const,
			n: "Arefin Shuvo",
		},
		{
			d: "2026-11-25",
			m: 19 * 60 + 30,
			t: "data-analyst" as const,
			n: "Farzana Akter",
		},
		{ d: "2026-11-22", m: 20 * 60, t: "ml-engineer" as const, n: "Tarek Aziz" },
		{
			d: "2026-11-18",
			m: 21 * 60,
			t: "data-analyst" as const,
			n: "Sumaiya Rahman",
		},
		{
			d: "2026-11-14",
			m: 19 * 60,
			t: "ml-engineer" as const,
			n: "Adnan Kabir",
		},
		{
			d: "2026-11-10",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Mehnaz Tabassum",
		},
	].map(
		(row, idx): InterviewEarningRecord => ({
			id: `earn-nov-${idx + 1}`,
			date: row.d,
			monthKey: "2026-11",
			startMinute: row.m,
			trackId: row.t,
			trackName:
				row.t === "ml-engineer" ? "Machine Learning Engineer" : "Data Analyst",
			candidateName: row.n,
			amountBdt: 500,
			status: "released",
			payoutId: "pay-2026-11",
			scorecardSubmitted: true,
		}),
	),
	// October 2026 sample records
	...[
		{
			d: "2026-10-29",
			m: 20 * 60,
			t: "data-analyst" as const,
			n: "Nayeem Uddin",
		},
		{ d: "2026-10-24", m: 19 * 60, t: "ml-engineer" as const, n: "Rifat Ara" },
		{
			d: "2026-10-19",
			m: 20 * 60 + 30,
			t: "ml-engineer" as const,
			n: "Kamrul Hasan",
		},
		{
			d: "2026-10-12",
			m: 19 * 60 + 30,
			t: "data-analyst" as const,
			n: "Tahmina Yasmin",
		},
	].map(
		(row, idx): InterviewEarningRecord => ({
			id: `earn-oct-${idx + 1}`,
			date: row.d,
			monthKey: "2026-10",
			startMinute: row.m,
			trackId: row.t,
			trackName:
				row.t === "ml-engineer" ? "Machine Learning Engineer" : "Data Analyst",
			candidateName: row.n,
			amountBdt: 500,
			status: "released",
			payoutId: "pay-2026-10",
			scorecardSubmitted: true,
		}),
	),
];

/** Sum of paid payouts = ৳3,000 + ৳3,000 + ৳3,000 + ৳21,000 + ৳18,000 = ৳48,000 Total received! */
export const INITIAL_PAYOUTS: PayoutRecord[] = [
	{
		id: "pay-2026-12-w4",
		referenceCode: "PV-PAY-2026-124",
		payoutDate: "2026-12-28",
		periodLabel: "22 Dec – 28 Dec 2026",
		monthKey: "2026-12",
		interviewCount: 6,
		ratePerInterviewBdt: 500,
		totalAmountBdt: 3000,
		methodLabel: "Dutch-Bangla Bank",
		accountMask: "•••• 4821",
		status: "paid",
	},
	{
		id: "pay-2026-12-w3",
		referenceCode: "PV-PAY-2026-119",
		payoutDate: "2026-12-21",
		periodLabel: "15 Dec – 21 Dec 2026",
		monthKey: "2026-12",
		interviewCount: 6,
		ratePerInterviewBdt: 500,
		totalAmountBdt: 3000,
		methodLabel: "Dutch-Bangla Bank",
		accountMask: "•••• 4821",
		status: "paid",
	},
	{
		id: "pay-2026-12-w2",
		referenceCode: "PV-PAY-2026-112",
		payoutDate: "2026-12-14",
		periodLabel: "1 Dec – 14 Dec 2026",
		monthKey: "2026-12",
		interviewCount: 6,
		ratePerInterviewBdt: 500,
		totalAmountBdt: 3000,
		methodLabel: "Dutch-Bangla Bank",
		accountMask: "•••• 4821",
		status: "paid",
	},
	{
		id: "pay-2026-11",
		referenceCode: "PV-PAY-2026-104",
		payoutDate: "2026-11-30",
		periodLabel: "1 Nov – 30 Nov 2026",
		monthKey: "2026-11",
		interviewCount: 42,
		ratePerInterviewBdt: 500,
		totalAmountBdt: 21000,
		methodLabel: "Dutch-Bangla Bank",
		accountMask: "•••• 4821",
		status: "paid",
	},
	{
		id: "pay-2026-10",
		referenceCode: "PV-PAY-2026-091",
		payoutDate: "2026-10-31",
		periodLabel: "1 Oct – 31 Oct 2026",
		monthKey: "2026-10",
		interviewCount: 36,
		ratePerInterviewBdt: 500,
		totalAmountBdt: 18000,
		methodLabel: "Dutch-Bangla Bank",
		accountMask: "•••• 4821",
		status: "paid",
	},
];

export const INITIAL_PAYOUT_DETAILS: PayoutDetails = {
	method: "bank_transfer",
	institutionName: "Dutch-Bangla Bank PLC",
	accountHolderName: "Rafiq Islam",
	accountMask: "•••• 4821",
	routingNote: "Banani Branch, Dhaka · BEFTN Settlement",
	scheduleNote:
		"Released weekly on Mondays (Asia/Dhaka) after qualifying Scorecards are submitted.",
	illustrativeRateBdt: 500,
};

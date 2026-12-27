import type {
	DiscoverConceptCard,
	DiscoverWorkedExample,
	LearnerSafeChallenge,
	MissionType,
} from "@/api/contracts/learner/career-quest";
import type {
	LocalMissionChallengeEvaluationMeta,
	LocalSkillProgressMissionDefinition,
	SkillTopicActionType,
} from "@/features/learner/skill-progress/types";

interface CompactMissionSeed {
	id: string;
	skillId: string;
	skillName: string;
	topicName: string;
	actionType: SkillTopicActionType;
	estimatedMinutes: number;
	headline: string;
	context: string;
	outcomes: string[];
	definition: string;
	conceptCards: DiscoverConceptCard[];
	workedExample: DiscoverWorkedExample;
	keyPrinciples: string[];
	commonMisconceptions: string[];
	challenges: Array<{
		id: string;
		shortTitle: string;
		scenario: string;
		prompt: string;
		options: Array<{ id: string; label: string }>;
		correctOptionId: string;
		hintText: string;
		workedExampleText: string;
		correctExplanation: string;
		incorrectExplanation: string;
		takeawayTip: string;
	}>;
	nextMission: { id: string; title: string; estimatedMinutes: number } | null;
}

function buildLocalMissionDefinition(
	seed: CompactMissionSeed,
): LocalSkillProgressMissionDefinition {
	const missionType: MissionType =
		seed.actionType === "review" ? "review" : "standard";

	const challenges: LearnerSafeChallenge[] = seed.challenges.map((ch) => ({
		id: ch.id,
		shortTitle: ch.shortTitle,
		challengeType: "scenario_based",
		responseMode: "single_choice",
		prompt: ch.prompt,
		scenario: ch.scenario,
		code: null,
		codeStarter: null,
		codeLanguage: null,
		options: ch.options,
		placeholder: null,
		minWords: null,
		maxLength: null,
		maxPoints: 50,
		hasHint: true,
		hasWorkedExample: true,
		hasSimplerPractice: false,
		revealedHint: null,
		revealedWorkedExample: null,
		revealedSimplerPractice: null,
		isRetryVariant: false,
		isEvaluated: false,
		evaluation: null,
		followUpQuestions: [],
	}));

	const challengeMeta: Record<string, LocalMissionChallengeEvaluationMeta> = {};
	for (const ch of seed.challenges) {
		challengeMeta[ch.id] = {
			challengeId: ch.id,
			correctOptionId: ch.correctOptionId,
			hintText: ch.hintText,
			workedExampleText: ch.workedExampleText,
			correctExplanation: ch.correctExplanation,
			incorrectExplanation: ch.incorrectExplanation,
			takeawayTip: ch.takeawayTip,
		};
	}

	return {
		actionType: seed.actionType,
		nextMission: seed.nextMission,
		challengeMeta,
		mission: {
			id: seed.id,
			careerTrackId: "track-ml-engineer",
			packId: "pack-ml-engineer-v1",
			packVersion: "1.0.0",
			contentVersion: "1.0.0",
			scoringGuideRef: null,
			skillNodeId: seed.skillId,
			skillName: seed.skillName,
			skillSlug: seed.skillId,
			chapterNodeId: seed.skillId,
			chapterName: seed.topicName,
			conceptNodeId: seed.id,
			conceptName: seed.topicName,
			missionType,
			difficulty: seed.actionType === "explore" ? "beginner" : "intermediate",
			title: seed.topicName,
			briefHeadline: seed.headline,
			missionBrief: seed.context,
			workplaceContext: seed.context,
			expectedOutcome: seed.outcomes[0] ?? null,
			learningOutcomes: seed.outcomes,
			estimatedMinutes: seed.estimatedMinutes,
			passThreshold: 70,
			maxPoints: challenges.length * 50,
			maxXp: seed.actionType === "review" ? 25 : 40,
			challengeCount: challenges.length,
			restrictsAssistanceDuringAttempt: false,
			isScoringEligibleMission: true,
			reviewStatus: "approved",
			validationStatus: "valid",
			questDate: null,
			sortOrder: 1,
			discoverStage: {
				definition: seed.definition,
				conceptCards: seed.conceptCards,
				workedExample: seed.workedExample,
				keyPrinciples: seed.keyPrinciples,
				terminology: [],
				example: null,
				codeExample: null,
				commonMisconceptions: seed.commonMisconceptions,
				whenUsed: null,
				interviewAngle: null,
				recommendedResources: [],
			},
			challenges,
		},
	};
}

const MISSION_SEEDS: CompactMissionSeed[] = [
	{
		id: "sp-precision-vs-recall",
		skillId: "skill-model-evaluation",
		skillName: "Model evaluation",
		topicName: "Precision vs. recall",
		actionType: "review",
		estimatedMinutes: 5,
		headline: "Stop mixing up false positives and false negatives",
		context:
			"You are reviewing an email spam classifier before rollout. Product leadership cares deeply about not sending real customer invoices to the spam folder, while security wants to catch phishing campaigns.",
		outcomes: [
			"Distinguish precision (purity of positive predictions) from recall (coverage of actual positives)",
			"Map false positives and false negatives to concrete product risk",
			"Choose the right primary metric for asymmetric error costs",
		],
		definition:
			"Precision measures how many predicted positives are truly positive, while recall measures how many actual positives the model successfully caught.",
		conceptCards: [
			{
				title: "Precision",
				summary:
					"Of all emails the model flagged as spam, what fraction were genuinely spam? Penalizes false positives.",
				formulaOrSyntax: "Precision = TP / (TP + FP)",
			},
			{
				title: "Recall",
				summary:
					"Of all actual spam emails that arrived, what fraction did the model catch? Penalizes false negatives.",
				formulaOrSyntax: "Recall = TP / (TP + FN)",
			},
		],
		workedExample: {
			scenario:
				"A spam filter inspects 100 emails (20 real spam, 80 legitimate). It flags 15 emails as spam: 12 are real spam (TP = 12) and 3 are legitimate customer invoices (FP = 3). It misses 8 spam emails (FN = 8).",
			highlights: [
				"Precision = 12 / (12 + 3) = 80% — 20% of flagged emails were false alarms",
				"Recall = 12 / (12 + 8) = 60% — 40% of real spam slipped into the inbox",
			],
			note: "If hiding a legitimate invoice is far worse than letting an occasional spam email through, optimize precision first.",
		},
		keyPrinciples: [
			"High precision minimizes false positives (false alarms).",
			"High recall minimizes false negatives (missed cases).",
			"Raising a decision threshold usually increases precision while decreasing recall.",
		],
		commonMisconceptions: [
			"Confusing the denominators: precision divides by predicted positives (TP + FP), whereas recall divides by actual positives (TP + FN).",
			"Treating accuracy as a substitute for precision and recall on imbalanced datasets.",
		],
		challenges: [
			{
				id: "ch-pvr-1",
				shortTitle: "Spam filter error cost",
				scenario:
					"Users complain that important bank alerts and job offers are landing in the spam folder.",
				prompt:
					"Which error type is causing this complaint, and which metric directly captures how well you avoid it?",
				options: [
					{
						id: "a",
						label: "False positives — improve precision",
					},
					{
						id: "b",
						label: "False negatives — improve recall",
					},
					{
						id: "c",
						label: "True negatives — improve specificity only",
					},
					{
						id: "d",
						label: "False negatives — improve precision",
					},
				],
				correctOptionId: "a",
				hintText:
					"Legitimate emails are negative examples that the filter wrongly predicted as positive (spam).",
				workedExampleText:
					"Legitimate email -> predicted spam = False Positive (FP). Precision = TP / (TP + FP) drops whenever FP increases.",
				correctExplanation:
					"Marking legitimate bank alerts as spam is a false positive. Because precision is TP / (TP + FP), raising precision directly reduces legitimate emails sent to spam.",
				incorrectExplanation:
					"A legitimate email wrongly flagged as spam is a false positive (not a false negative). Precision = TP / (TP + FP) is the metric that penalizes false positives.",
				takeawayTip:
					"Ask yourself: is the pain caused by a false alarm (FP -> Precision) or a missed case (FN -> Recall)?",
			},
			{
				id: "ch-pvr-2",
				shortTitle: "Calculating recall under imbalance",
				scenario:
					"A fraud detector flags 50 transactions: 40 are genuine fraud and 10 are valid purchases. Later audits reveal 60 additional fraud transactions went undetected.",
				prompt: "What is the model's recall on this batch?",
				options: [
					{ id: "a", label: "80% (40 / 50)" },
					{ id: "b", label: "40% (40 / 100)" },
					{ id: "c", label: "60% (60 / 100)" },
					{ id: "d", label: "36% (40 / 110)" },
				],
				correctOptionId: "b",
				hintText:
					"Find the total number of actual fraud cases first: caught fraud (TP) plus missed fraud (FN).",
				workedExampleText:
					"TP = 40, FP = 10, FN = 60. Recall = TP / (TP + FN) = 40 / (40 + 60) = 40%.",
				correctExplanation:
					"There were 100 actual fraud cases (40 caught + 60 missed). Catching 40 of 100 gives 40% recall (while precision is 40/50 = 80%).",
				incorrectExplanation:
					"Recall uses actual positives in the denominator (TP + FN = 40 + 60 = 100), not predicted positives (TP + FP = 50). So recall is 40 / 100 = 40%.",
				takeawayTip:
					"Precision asks 'of what I flagged' (TP + FP); recall asks 'of what actually existed' (TP + FN).",
			},
		],
		nextMission: {
			id: "sp-confusion-matrix",
			title: "Confusion matrix",
			estimatedMinutes: 6,
		},
	},
	{
		id: "sp-confusion-matrix",
		skillId: "skill-model-evaluation",
		skillName: "Model evaluation",
		topicName: "Confusion matrix",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Diagnose classifier mistakes from a confusion matrix",
		context:
			"Your multi-class ticket router achieved 88% overall accuracy, yet support engineers report that urgent billing outages are frequently routed to general inquiries.",
		outcomes: [
			"Read binary and multi-class confusion matrices without transposing rows and columns",
			"Spot class-specific failure patterns hidden by aggregate accuracy",
		],
		definition:
			"A confusion matrix tabulates actual labels against predicted labels so you can inspect exactly which classes get mistaken for one another.",
		conceptCards: [
			{
				title: "Row vs. Column Totals",
				summary:
					"When rows represent actual labels, each row sums to the true support of that class; each column sums to predicted counts.",
				formulaOrSyntax: "Row sum = TP + FN | Col sum = TP + FP",
			},
			{
				title: "Off-Diagonal Diagnostics",
				summary:
					"Large off-diagonal cells reveal systematic confusion between two specific classes rather than random noise.",
				formulaOrSyntax: "Error concentration = M[true, pred] / RowSum[true]",
			},
		],
		workedExample: {
			scenario:
				"Out of 40 urgent outage tickets, the model predicted 26 as Urgent, 12 as General Inquiry, and 2 as Feature Request.",
			highlights: [
				"Per-class recall for Urgent is 26 / 40 = 65%",
				"Most errors flow specifically into General Inquiry, pointing to overlapping text features",
			],
		},
		keyPrinciples: [
			"Always check whether rows or columns represent ground truth before computing ratios.",
			"Normalize by row to compare per-class recall across imbalanced classes.",
		],
		commonMisconceptions: [
			"Assuming high overall accuracy implies acceptable performance on rare critical classes.",
		],
		challenges: [
			{
				id: "ch-cm-1",
				shortTitle: "Reading row-normalized errors",
				scenario:
					"In a confusion matrix where rows are actual labels and columns are predictions, the 'Urgent' row shows: [Urgent: 18, Billing: 2, General: 10].",
				prompt:
					"What is the recall for the 'Urgent' class, and where are most missed urgent tickets going?",
				options: [
					{
						id: "a",
						label:
							"60% recall; most missed urgent tickets are predicted as General",
					},
					{
						id: "b",
						label:
							"90% recall; most missed urgent tickets are predicted as Billing",
					},
					{
						id: "c",
						label: "54% recall; errors are evenly split across all classes",
					},
				],
				correctOptionId: "a",
				hintText:
					"Sum the entire 'Urgent' row to get the total actual urgent tickets.",
				workedExampleText:
					"Total actual Urgent = 18 + 2 + 10 = 30. Correctly predicted = 18 -> 18 / 30 = 60%.",
				correctExplanation:
					"Total actual Urgent tickets is 30 (18 + 2 + 10), so recall is 18 / 30 = 60%, with 10 misrouted to General.",
				incorrectExplanation:
					"Sum the row for total actual Urgent tickets: 18 + 2 + 10 = 30. Recall is 18 / 30 = 60%, and the largest off-diagonal count (10) is in the General column.",
				takeawayTip:
					"Inspect the largest off-diagonal cells first to find the highest-leverage data or feature fixes.",
			},
		],
		nextMission: {
			id: "sp-choosing-a-threshold",
			title: "Choosing a threshold",
			estimatedMinutes: 7,
		},
	},
	{
		id: "sp-choosing-a-threshold",
		skillId: "skill-model-evaluation",
		skillName: "Model evaluation",
		topicName: "Choosing a threshold",
		actionType: "explore",
		estimatedMinutes: 7,
		headline: "Tune decision thresholds instead of defaulting to 0.50",
		context:
			"A churn-prediction classifier outputs calibrated probabilities between 0 and 1. Your retention team can only call the top 500 at-risk subscribers each week.",
		outcomes: [
			"Understand how moving the probability threshold shifts precision and recall",
			"Align thresholds with operational capacity and business cost matrices",
		],
		definition:
			"Binary classifiers output scores or probabilities; converting them into actions requires selecting a decision threshold matched to real-world constraints.",
		conceptCards: [
			{
				title: "Higher Threshold (e.g., 0.80)",
				summary:
					"Model only acts when highly confident. Reduces false positives (higher precision) at the cost of missing borderline cases (lower recall).",
				formulaOrSyntax: "Predict 1 if P(y=1|x) >= 0.80",
			},
			{
				title: "Lower Threshold (e.g., 0.20)",
				summary:
					"Model flags more candidates. Captures more true positives (higher recall) but produces more false alarms (lower precision).",
				formulaOrSyntax: "Predict 1 if P(y=1|x) >= 0.20",
			},
		],
		workedExample: {
			scenario:
				"At threshold 0.50, the model flags 2,000 customers, exceeding the call center's 500-call weekly capacity.",
			highlights: [
				"Raising the threshold to ~0.78 limits alerts to the highest-risk 500 accounts",
				"Precision improves and agents focus on the accounts most likely to churn",
			],
		},
		keyPrinciples: [
			"0.50 is rarely optimal under class imbalance or capacity limits.",
			"Select the threshold on a validation set, never on the final test set.",
		],
		commonMisconceptions: [
			"Retraining the entire model when simply adjusting the decision threshold solves the precision-recall balance.",
		],
		challenges: [
			{
				id: "ch-thr-1",
				shortTitle: "Threshold direction for medical screening",
				scenario:
					"An early disease-screening model is missing too many true positive cases at its current threshold of 0.50, and follow-up confirmatory tests are inexpensive.",
				prompt:
					"How should you adjust the decision threshold on the validation set?",
				options: [
					{
						id: "a",
						label: "Lower the threshold (e.g., toward 0.25) to increase recall",
					},
					{
						id: "b",
						label: "Raise the threshold (e.g., toward 0.85) to increase recall",
					},
					{
						id: "c",
						label:
							"Keep the threshold fixed at 0.50 because probabilities cannot be thresholded elsewhere",
					},
				],
				correctOptionId: "a",
				hintText:
					"Lowering the threshold makes the model flag more patients as positive, reducing missed cases (FN).",
				workedExampleText:
					"Threshold down -> more predicted positives -> fewer false negatives -> higher recall.",
				correctExplanation:
					"Lowering the threshold flags more at-risk patients for inexpensive follow-up testing, reducing false negatives and raising recall.",
				incorrectExplanation:
					"Raising the threshold makes the model stricter and decreases recall. Lowering the threshold flags more candidates and increases recall.",
				takeawayTip:
					"Threshold tuning is a post-training decision step—always validate it on held-out data separate from the test set.",
			},
		],
		nextMission: {
			id: "sp-business-to-ml-metrics",
			title: "Translating business goals to ML metrics",
			estimatedMinutes: 6,
		},
	},
];

function createStandardTopicMission(params: {
	id: string;
	skillId: string;
	skillName: string;
	topicName: string;
	actionType: SkillTopicActionType;
	estimatedMinutes: number;
	headline: string;
	context: string;
	definition: string;
	principleA: { title: string; summary: string; formula?: string };
	principleB: { title: string; summary: string; formula?: string };
	workedScenario: string;
	workedHighlight: string;
	prompt: string;
	options: Array<{ id: string; label: string }>;
	correctOptionId: string;
	hintText: string;
	explanation: string;
	takeawayTip: string;
	nextMission: { id: string; title: string; estimatedMinutes: number } | null;
}): CompactMissionSeed {
	return {
		id: params.id,
		skillId: params.skillId,
		skillName: params.skillName,
		topicName: params.topicName,
		actionType: params.actionType,
		estimatedMinutes: params.estimatedMinutes,
		headline: params.headline,
		context: params.context,
		outcomes: [
			`Apply ${params.topicName.toLowerCase()} in production ML scenarios`,
			"Spot common failure modes before they impact model reliability",
		],
		definition: params.definition,
		conceptCards: [
			{
				title: params.principleA.title,
				summary: params.principleA.summary,
				formulaOrSyntax: params.principleA.formula,
			},
			{
				title: params.principleB.title,
				summary: params.principleB.summary,
				formulaOrSyntax: params.principleB.formula,
			},
		],
		workedExample: {
			scenario: params.workedScenario,
			highlights: [params.workedHighlight],
		},
		keyPrinciples: [params.principleA.summary, params.principleB.summary],
		commonMisconceptions: [
			`Optimizing ${params.topicName.toLowerCase()} in isolation without validating downstream product impact.`,
		],
		challenges: [
			{
				id: `ch-${params.id}-1`,
				shortTitle: params.topicName,
				scenario: params.context,
				prompt: params.prompt,
				options: params.options,
				correctOptionId: params.correctOptionId,
				hintText: params.hintText,
				workedExampleText: params.workedHighlight,
				correctExplanation: params.explanation,
				incorrectExplanation: params.explanation,
				takeawayTip: params.takeawayTip,
			},
		],
		nextMission: params.nextMission,
	};
}

const ADDITIONAL_SEEDS: CompactMissionSeed[] = [
	createStandardTopicMission({
		id: "sp-business-to-ml-metrics",
		skillId: "skill-ml-problem-framing",
		skillName: "ML problem framing and engineering lifecycle",
		topicName: "Translating business goals to ML metrics",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Align offline loss functions with product outcomes",
		context:
			"An e-commerce search team wants to increase completed purchases per session rather than raw clicks on clickbait listings.",
		definition:
			"Effective ML framing maps a business KPI to a measurable modeling objective plus guardrail metrics.",
		principleA: {
			title: "Optimization Metric",
			summary:
				"Choose a differentiable or rank-based target that correlates with the real business outcome.",
			formula: "NDCG@k weighted by purchase conversion",
		},
		principleB: {
			title: "Guardrail Metrics",
			summary:
				"Track bounce rate, latency, and returns so model gains do not come at the expense of trust.",
		},
		workedScenario:
			"Switching from click-through rate (CTR) to purchase-weighted NDCG@10 lifted conversion by 4.2% while reducing quick-back clicks.",
		workedHighlight:
			"Clicks without purchases are a proxy trap when titles overpromise.",
		prompt:
			"Which modeling target best aligns with increasing completed purchases without promoting clickbait?",
		options: [
			{
				id: "a",
				label: "Maximize raw click-through rate on position 1",
			},
			{
				id: "b",
				label:
					"Optimize conversion-weighted ranking (e.g., purchase-weighted NDCG@k) with bounce-rate guardrails",
			},
			{
				id: "c",
				label:
					"Optimize overall classification accuracy across all catalog items",
			},
		],
		correctOptionId: "b",
		hintText:
			"Prefer objectives weighted toward the actual downstream conversion event, paired with quality guardrails.",
		explanation:
			"Conversion-weighted ranking directly rewards items users buy, while bounce-rate guardrails prevent clickbait regressions.",
		takeawayTip:
			"Always pair a primary proxy metric with at least one guardrail metric.",
		nextMission: {
			id: "sp-offline-vs-online-eval",
			title: "Offline vs. online evaluation",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-offline-vs-online-eval",
		skillId: "skill-ml-problem-framing",
		skillName: "ML problem framing and engineering lifecycle",
		topicName: "Offline vs. online evaluation",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Why offline AUC gains sometimes fail in A/B tests",
		context:
			"Your new recommendation model improves offline validation AUC by 3%, yet shows zero lift in a 2-week online A/B test.",
		definition:
			"Offline evaluation replays historical logs quickly, whereas online evaluation measures real user behavior under live feedback loops and latency constraints.",
		principleA: {
			title: "Offline Replay",
			summary:
				"Fast and safe for filtering candidate models, but vulnerable to exposure bias and stale feedback.",
		},
		principleB: {
			title: "Online A/B Testing",
			summary:
				"Captures live user reactions, position bias, and serving latency effects on actual KPIs.",
		},
		workedScenario:
			"A heavy deep model improved offline NDCG by 2% but added 180ms serving latency, causing mobile users to abandon the feed before results loaded.",
		workedHighlight:
			"End-to-end latency and exposure bias only become visible in online experiments.",
		prompt:
			"Which cause most commonly explains an offline metric gain that fails to materialize in an online A/B test?",
		options: [
			{
				id: "a",
				label:
					"Exposure bias in historical logs or added serving latency degrading live user engagement",
			},
			{
				id: "b",
				label: "Using cross-validation instead of a single random split",
			},
			{
				id: "c",
				label: "Normalizing numeric features before model training",
			},
		],
		correctOptionId: "a",
		hintText:
			"Think about what changes when a model serves live traffic instead of scoring static historical logs.",
		explanation:
			"Historical logs only reflect items the previous policy showed (exposure bias), and live latency or feedback loops can erase small offline improvements.",
		takeawayTip:
			"Use offline metrics to prune ideas, and online experiments to validate real business impact.",
		nextMission: {
			id: "sp-baseline-modeling",
			title: "Baseline modeling and iteration",
			estimatedMinutes: 5,
		},
	}),
	createStandardTopicMission({
		id: "sp-baseline-modeling",
		skillId: "skill-ml-problem-framing",
		skillName: "ML problem framing and engineering lifecycle",
		topicName: "Baseline modeling and iteration",
		actionType: "review",
		estimatedMinutes: 5,
		headline: "Ship a simple, verifiable baseline before deep architectures",
		context:
			"You are starting a new tabular risk-scoring project with 6 weeks to launch a production pipeline.",
		definition:
			"A strong baseline establishes an end-to-end data, evaluation, and serving benchmark before adding model complexity.",
		principleA: {
			title: "Heuristic & Simple Baselines",
			summary:
				"Start with a rule-based benchmark or regularized linear/tree model to verify labels and pipeline wiring.",
		},
		principleB: {
			title: "Error-Driven Iteration",
			summary:
				"Inspect the baseline's worst errors to decide whether data quality, features, or model capacity is the true bottleneck.",
		},
		workedScenario:
			"Building a logistic regression baseline in day 2 uncovered a broken timestamp join that would have invalidated weeks of neural network tuning.",
		workedHighlight:
			"Fast baselines surface data bugs early and quantify whether complexity pays off.",
		prompt:
			"What is the highest-value first milestone when starting a new production ML problem?",
		options: [
			{
				id: "a",
				label: "Fine-tune the largest transformer architecture available",
			},
			{
				id: "b",
				label:
					"Build a simple end-to-end baseline with a clean validation split to verify data and establish a benchmark",
			},
			{
				id: "c",
				label:
					"Run an exhaustive hyperparameter grid search before checking label quality",
			},
		],
		correctOptionId: "b",
		hintText:
			"Without a benchmark and verified data pipeline, you cannot tell if a complex model is actually helping.",
		explanation:
			"An end-to-end simple baseline validates your data pipeline, exposes leakage or label bugs early, and gives every subsequent iteration a clear benchmark.",
		takeawayTip:
			"Beat a simple baseline with evidence before justifying operational complexity.",
		nextMission: {
			id: "sp-bias-variance-tradeoff",
			title: "Bias-variance tradeoff",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-bias-variance-tradeoff",
		skillId: "skill-supervised-learning",
		skillName: "Supervised learning and classical algorithms",
		topicName: "Bias-variance tradeoff",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Diagnose underfitting vs. overfitting from learning curves",
		context:
			"Your gradient-boosted model reaches 99.1% training accuracy but stalls at 71.4% validation accuracy.",
		definition:
			"High bias reflects underfitting (missing true signal), whereas high variance reflects overfitting (memorizing training noise).",
		principleA: {
			title: "High Bias (Underfitting)",
			summary:
				"Both training and validation errors remain high; add informative features or increase model capacity.",
		},
		principleB: {
			title: "High Variance (Overfitting)",
			summary:
				"Training error is very low while validation error stays high; add regularization, simplify trees, or gather more data.",
		},
		workedScenario:
			"Limiting max tree depth from 14 to 5 and adding L2 leaf regularization narrowed the train-val gap from 28 points to 4 points while raising validation AUC.",
		workedHighlight:
			"A wide train-to-validation gap is the classic signature of high variance.",
		prompt:
			"Given 99.1% training accuracy and 71.4% validation accuracy, which intervention targets the root problem?",
		options: [
			{
				id: "a",
				label: "Increase model depth further to fit the training set better",
			},
			{
				id: "b",
				label:
					"Reduce variance via stronger regularization, shallower depth, or more diverse training data",
			},
			{
				id: "c",
				label: "Remove validation checks and train for more epochs",
			},
		],
		correctOptionId: "b",
		hintText:
			"Look at the 27.7-point gap between training and validation performance.",
		explanation:
			"Near-perfect training performance paired with poor validation performance signals high variance (overfitting). Stronger regularization, constrained complexity, or more training data directly addresses it.",
		takeawayTip:
			"Always compare training error against validation error before choosing your next fix.",
		nextMission: {
			id: "sp-regularization-l1-l2",
			title: "Regularization (L1 vs. L2)",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-regularization-l1-l2",
		skillId: "skill-supervised-learning",
		skillName: "Supervised learning and classical algorithms",
		topicName: "Regularization (L1 vs. L2)",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Choose between L1 sparsity and L2 shrinkage",
		context:
			"You have 1,200 engineered features for a linear credit model and want to automatically drop noisy irrelevant features for interpretability.",
		definition:
			"L1 (Lasso) adds an absolute-value weight penalty that drives weights to exact zero; L2 (Ridge) adds a squared penalty that smoothly shrinks correlated weights.",
		principleA: {
			title: "L1 (Lasso)",
			summary:
				"Encourages sparse weight vectors, performing built-in feature selection.",
			formula: "Loss + lambda * sum(|w_i|)",
		},
		principleB: {
			title: "L2 (Ridge)",
			summary:
				"Shrinks large weights smoothly and shares weight across correlated predictors.",
			formula: "Loss + lambda * sum(w_i^2)",
		},
		workedScenario:
			"Applying L1 regularization zeroed out 940 noisy features while maintaining validation AUC, making the model far easier to audit.",
		workedHighlight:
			"Use L1 (or Elastic Net) when exact feature sparsity matters; use L2 to stabilize collinear features.",
		prompt:
			"Which regularization penalty directly encourages exact zero weights for feature selection?",
		options: [
			{ id: "a", label: "L1 (Lasso) regularization" },
			{ id: "b", label: "L2 (Ridge) regularization" },
			{ id: "c", label: "Feature scaling alone without a weight penalty" },
		],
		correctOptionId: "a",
		hintText:
			"Think about the diamond-shaped L1 constraint region whose corners lie on the coordinate axes.",
		explanation:
			"L1 regularization penalizes the sum of absolute weights, producing corners on the axes that push irrelevant coefficients to exact zero.",
		takeawayTip:
			"Scale numeric features before applying L1 or L2 so penalties treat all features fairly.",
		nextMission: {
			id: "sp-gradient-boosted-trees",
			title: "Gradient boosted decision trees",
			estimatedMinutes: 7,
		},
	}),
	createStandardTopicMission({
		id: "sp-gradient-boosted-trees",
		skillId: "skill-supervised-learning",
		skillName: "Supervised learning and classical algorithms",
		topicName: "Gradient boosted decision trees",
		actionType: "practice",
		estimatedMinutes: 7,
		headline: "Balance learning rate, tree depth, and early stopping",
		context:
			"Your tabular pricing model uses gradient boosted trees and starts degrading on validation loss after 400 boosting rounds.",
		definition:
			"Gradient boosting builds shallow trees sequentially, where each new tree fits the negative gradient (residuals) of the previous ensemble.",
		principleA: {
			title: "Sequential Residual Fitting",
			summary:
				"Each tree corrects errors left by earlier trees, reducing bias step by step.",
		},
		principleB: {
			title: "Shrinkage & Early Stopping",
			summary:
				"Smaller learning rates paired with early stopping on a validation set curb overfitting.",
		},
		workedScenario:
			"Lowering learning rate from 0.2 to 0.05 with early stopping at 50 non-improving rounds cut validation RMSE by 6%.",
		workedHighlight:
			"Unlike random forests, adding too many boosted trees can overfit.",
		prompt:
			"What is the safest way to stop a gradient boosted tree ensemble from overfitting as rounds increase?",
		options: [
			{
				id: "a",
				label:
					"Use a smaller learning rate with early stopping monitored on a held-out validation set",
			},
			{
				id: "b",
				label: "Increase max_depth to 25 so each tree fits in fewer rounds",
			},
			{
				id: "c",
				label: "Disable subsampling and train for 10,000 fixed iterations",
			},
		],
		correctOptionId: "a",
		hintText:
			"Monitoring validation loss lets you halt boosting right when generalization peaks.",
		explanation:
			"Lower shrinkage (learning rate) makes smaller updates per tree, and early stopping halts training once validation loss stops improving.",
		takeawayTip:
			"Keep individual boosted trees shallow and let early stopping pick the iteration count.",
		nextMission: {
			id: "sp-vectorized-numpy",
			title: "Vectorized NumPy operations",
			estimatedMinutes: 5,
		},
	}),
	createStandardTopicMission({
		id: "sp-vectorized-numpy",
		skillId: "skill-python-numpy-probability",
		skillName: "Python, NumPy and probability",
		topicName: "Vectorized NumPy operations",
		actionType: "practice",
		estimatedMinutes: 5,
		headline: "Eliminate Python loops with broadcasting and vectorization",
		context:
			"A feature-normalization script loops over 2 million rows in pure Python and takes 45 seconds per batch.",
		definition:
			"NumPy vectorization delegates array math to compiled C loops over contiguous memory, avoiding per-element Python interpreter overhead.",
		principleA: {
			title: "Broadcasting Rules",
			summary:
				"Dimensions match from the trailing axis when equal or when one dimension is 1.",
			formula: "(N, D) - (1, D) -> (N, D)",
		},
		principleB: {
			title: "Memory & Speed",
			summary:
				"Vectorized operations run 10x-100x faster than Python for-loops on numeric arrays.",
		},
		workedScenario:
			"Replacing a row-by-row loop with `(X - X.mean(axis=0)) / X.std(axis=0)` dropped runtime from 45s to 0.12s.",
		workedHighlight:
			"Axis-aware reductions plus broadcasting remove nested loops cleanly.",
		prompt:
			"Given matrix X of shape (10000, 32) and column means mu of shape (32,), what does `X - mu` do in NumPy?",
		options: [
			{
				id: "a",
				label: "Raises a shape mismatch error unless mu is tiled manually",
			},
			{
				id: "b",
				label:
					"Broadcasts mu across all 10,000 rows and subtracts each column's mean",
			},
			{
				id: "c",
				label: "Subtracts mu from only the first 32 rows",
			},
		],
		correctOptionId: "b",
		hintText:
			"Check NumPy's trailing-dimension broadcasting alignment between (10000, 32) and (32,).",
		explanation:
			"Trailing dimensions match (32 == 32), so NumPy broadcasts mu across all 10,000 rows without allocating a duplicated copy of mu.",
		takeawayTip:
			"Verify shapes explicitly with `.shape` whenever broadcasting along `axis=0` vs `axis=1`.",
		nextMission: {
			id: "sp-bayes-conditional-prob",
			title: "Bayes' theorem and conditional probability",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-bayes-conditional-prob",
		skillId: "skill-python-numpy-probability",
		skillName: "Python, NumPy and probability",
		topicName: "Bayes' theorem and conditional probability",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Account for base rates when interpreting classifier alerts",
		context:
			"A rare-defect detector has 99% sensitivity and 95% specificity, yet most flagged items on the assembly line turn out to be defect-free.",
		definition:
			"Bayes' theorem combines the prior base rate with the likelihood to compute the posterior probability given observed evidence.",
		principleA: {
			title: "Posterior Probability",
			summary:
				"Update your belief after observing a test result by weighting likelihood by the base rate.",
			formula: "P(A|B) = P(B|A) * P(A) / P(B)",
		},
		principleB: {
			title: "Base-Rate Fallacy",
			summary:
				"When positives are very rare, even a small false-positive rate produces many false alarms.",
		},
		workedScenario:
			"With a 0.5% defect base rate, a 5% false-positive rate generates ~10x more false alarms than true detections.",
		workedHighlight:
			"High sensitivity does not guarantee high precision when the prior P(A) is tiny.",
		prompt:
			"Why can a test with 99% recall still have low precision when predicting a rare event (0.2% prevalence)?",
		options: [
			{
				id: "a",
				label:
					"Because even a small false-positive rate across the 99.8% negative population creates many false alarms",
			},
			{
				id: "b",
				label: "Because Bayes' theorem ignores the false-positive rate",
			},
			{
				id: "c",
				label: "Because recall and precision must always sum to 1",
			},
		],
		correctOptionId: "a",
		hintText:
			"Compare the absolute number of true positives vs. false positives when negatives outnumber positives 500 to 1.",
		explanation:
			"When negatives vastly outnumber positives, a modest false-positive rate yields far more false positives than true positives, lowering P(Defect | Flagged).",
		takeawayTip:
			"Always check class prevalence before interpreting a classifier's alert probability.",
		nextMission: {
			id: "sp-probability-distributions",
			title: "Probability distributions and expectation",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-probability-distributions",
		skillId: "skill-python-numpy-probability",
		skillName: "Python, NumPy and probability",
		topicName: "Probability distributions and expectation",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Match output distributions to loss functions",
		context:
			"You are modeling daily order counts per store, which are non-negative integers skewed with occasional spikes.",
		definition:
			"Choosing a distribution aligned with your target's support and variance structure determines the proper maximum-likelihood loss.",
		principleA: {
			title: "Distribution-Loss Link",
			summary:
				"Gaussian -> MSE, Bernoulli -> Binary Cross-Entropy, Poisson -> Count deviance.",
		},
		principleB: {
			title: "Expectation & Skew",
			summary:
				"In heavy-tailed targets, mean (MSE) is pulled by outliers whereas median (MAE) stays robust.",
		},
		workedScenario:
			"Switching a delivery-time model from MSE to MAE/quantile loss prevented rare 4-hour delays from skewing typical 30-minute ETAs.",
		workedHighlight:
			"Loss functions encode statistical assumptions about noise.",
		prompt:
			"For a heavily right-skewed continuous target where extreme outliers shouldn't dominate typical predictions, which loss targets the conditional median?",
		options: [
			{ id: "a", label: "Mean Absolute Error (L1 / MAE)" },
			{ id: "b", label: "Mean Squared Error (L2 / MSE)" },
			{ id: "c", label: "Binary Cross-Entropy" },
		],
		correctOptionId: "a",
		hintText:
			"Think about whether the mean or the median minimizes absolute deviations.",
		explanation:
			"Minimizing Mean Absolute Error estimates the conditional median, making predictions far less sensitive to extreme right-tail outliers than MSE.",
		takeawayTip: "Inspect the target histogram before defaulting to MSE.",
		nextMission: {
			id: "sp-preventing-data-leakage",
			title: "Preventing data leakage in pipelines",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-preventing-data-leakage",
		skillId: "skill-data-preprocessing",
		skillName: "Data preprocessing and feature engineering",
		topicName: "Preventing data leakage in pipelines",
		actionType: "review",
		estimatedMinutes: 6,
		headline: "Stop validation leakage from preprocessing and future fields",
		context:
			"Your churn classifier scores 0.96 AUC in cross-validation, but drops to 0.68 AUC during live staging.",
		definition:
			"Data leakage happens when information from the validation/test split or from after the prediction timestamp sneaks into training features.",
		principleA: {
			title: "Fit Only on Train",
			summary:
				"Scalers, imputers, and encoders must call `.fit()` strictly inside each training fold.",
		},
		principleB: {
			title: "Point-in-Time Features",
			summary:
				"Exclude any column updated after the prediction cutoff (e.g., cancellation survey date).",
		},
		workedScenario:
			"Fitting a target encoder on the full dataset before splitting leaked validation labels into training, inflating CV AUC by +0.18.",
		workedHighlight:
			"Wrap every preprocessor inside a Pipeline so cross-validation fits transforms per fold.",
		prompt: "Which preprocessing practice introduces train-test leakage?",
		options: [
			{
				id: "a",
				label:
					"Computing StandardScaler mean and variance on the entire dataset before splitting into train and test",
			},
			{
				id: "b",
				label:
					"Fitting StandardScaler inside a scikit-learn Pipeline during cross-validation",
			},
			{
				id: "c",
				label: "Applying a time-based train/validation split for forecasting",
			},
		],
		correctOptionId: "a",
		hintText:
			"Test statistics should never influence parameters learned during training.",
		explanation:
			"Fitting scalers or imputers before splitting leaks test distribution statistics into training. Always fit transforms strictly on the training split.",
		takeawayTip:
			"If a validation score looks suspiciously high, audit for leakage before celebrating.",
		nextMission: {
			id: "sp-missing-values-outliers",
			title: "Handling missing values and outliers",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-missing-values-outliers",
		skillId: "skill-data-preprocessing",
		skillName: "Data preprocessing and feature engineering",
		topicName: "Handling missing values and outliers",
		actionType: "practice",
		estimatedMinutes: 6,
		headline: "Preserve signal when data is missing not at random",
		context:
			"In a loan-default dataset, 28% of applicants have a blank 'prior_credit_history_months' field—mostly first-time borrowers.",
		definition:
			"Missingness itself can carry predictive signal; blindly dropping rows or imputing without an indicator can erase that information.",
		principleA: {
			title: "Missingness Indicators",
			summary:
				"Pair median/model imputation with a binary `is_missing` flag when missingness is informative.",
		},
		principleB: {
			title: "Robust Scaling & Clipping",
			summary:
				"Use winsorization or RobustScaler (IQR) so extreme sensor/income outliers don't distort linear models.",
		},
		workedScenario:
			"Adding an `income_missing` binary flag alongside median imputation improved default-risk AUC by 2.4 points.",
		workedHighlight:
			"Never drop rows with informative missingness—you would bias the training distribution.",
		prompt:
			"Why is dropping all rows with missing 'prior_credit_history_months' risky for this loan-default model?",
		options: [
			{
				id: "a",
				label:
					"It removes first-time borrowers systematically, biasing the model away from a key live segment",
			},
			{
				id: "b",
				label: "Tree models cannot handle missingness indicators",
			},
			{
				id: "c",
				label: "Dropping rows always increases training dataset size",
			},
		],
		correctOptionId: "a",
		hintText:
			"Ask whether the missing rows belong to a specific real-world user segment that will also appear in production.",
		explanation:
			"Missing credit history is Missing Not At Random (first-time borrowers). Dropping those rows blinds the model to an entire segment it must score in production.",
		takeawayTip:
			"Always check whether missing values correlate with the target before choosing an imputation strategy.",
		nextMission: {
			id: "sp-encoding-categorical-features",
			title: "Encoding categorical features",
			estimatedMinutes: 5,
		},
	}),
	createStandardTopicMission({
		id: "sp-encoding-categorical-features",
		skillId: "skill-data-preprocessing",
		skillName: "Data preprocessing and feature engineering",
		topicName: "Encoding categorical features",
		actionType: "practice",
		estimatedMinutes: 5,
		headline: "Encode low- and high-cardinality categories safely",
		context:
			"A marketplace dataset includes `payment_method` (4 values) and `merchant_id` (18,000 unique values), with new merchants onboarding daily.",
		definition:
			"Different categorical encoders balance dimensionality, ordering assumptions, and unseen-category handling.",
		principleA: {
			title: "Low-Cardinality Categories",
			summary:
				"One-hot encoding works cleanly for small unordered sets with `handle_unknown='ignore'`.",
		},
		principleB: {
			title: "High-Cardinality Categories",
			summary:
				"Use out-of-fold target encoding, frequency encoding, or feature hashing to avoid huge sparse matrices.",
		},
		workedScenario:
			"Replacing 18,000 one-hot merchant columns with out-of-fold smoothed target encoding cut memory usage by 90% and improved generalization.",
		workedHighlight:
			"Always configure unseen-category handling so newly onboarded IDs don't crash inference.",
		prompt:
			"Why is plain ordinal integer encoding (0, 1, 2, 3) a poor choice for `payment_method` in a linear regression model?",
		options: [
			{
				id: "a",
				label:
					"It imposes a false numeric ordering and equal spacing between unrelated categories",
			},
			{
				id: "b",
				label: "Linear models cannot accept integer inputs",
			},
			{
				id: "c",
				label: "It creates too many columns for 4 categories",
			},
		],
		correctOptionId: "a",
		hintText:
			"Think about how a linear model multiplies a single weight `w` by the integer code assigned to each category.",
		explanation:
			"A linear model assumes category 3 has 3x the effect of category 1. Unordered low-cardinality categories should be one-hot encoded instead.",
		takeawayTip:
			"Test how your encoder behaves on brand-new category values before deploying.",
		nextMission: {
			id: "sp-kmeans-clustering",
			title: "K-means clustering and initialization",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-kmeans-clustering",
		skillId: "skill-unsupervised-learning",
		skillName: "Unsupervised learning",
		topicName: "K-means clustering and initialization",
		actionType: "explore",
		estimatedMinutes: 6,
		headline: "Segment users reliably with K-means++ and feature scaling",
		context:
			"You are clustering customers using `annual_spend_bdt` (1,000–500,000) and `sessions_per_week` (1–20) without ground-truth labels.",
		definition:
			"K-means partitions observations into K clusters by minimizing within-cluster squared Euclidean distance to cluster centroids.",
		principleA: {
			title: "Scale Before Distance",
			summary:
				"Euclidean distance is dominated by large-magnitude features unless features are standardized first.",
		},
		principleB: {
			title: "K-means++ Initialization",
			summary:
				"Spreads initial centroids apart to avoid poor local minima and speed up convergence.",
		},
		workedScenario:
			"Before scaling, clusters split purely by spend; after StandardScaler + K-means++, four clear engagement-and-spend personas emerged.",
		workedHighlight:
			"Evaluate K with silhouette score and domain usefulness, not inertia alone.",
		prompt:
			"Why must you standardize `annual_spend_bdt` and `sessions_per_week` before running K-means?",
		options: [
			{
				id: "a",
				label:
					"Without scaling, Euclidean distance will be overwhelmingly dominated by annual_spend_bdt",
			},
			{
				id: "b",
				label: "K-means only accepts values between 0 and 1",
			},
			{
				id: "c",
				label: "Scaling automatically picks the optimal number of clusters K",
			},
		],
		correctOptionId: "a",
		hintText:
			"Compare a 10,000-unit difference in spend against a 5-unit difference in weekly sessions inside Euclidean distance.",
		explanation:
			"K-means minimizes squared Euclidean distance, so a feature measured in hundreds of thousands completely swamps a feature ranging from 1 to 20 unless scaled.",
		takeawayTip:
			"Any distance-based algorithm (K-means, KNN, PCA) requires thoughtful feature scaling.",
		nextMission: {
			id: "sp-pca-dimensionality",
			title: "Principal Component Analysis (PCA)",
			estimatedMinutes: 7,
		},
	}),
	createStandardTopicMission({
		id: "sp-pca-dimensionality",
		skillId: "skill-unsupervised-learning",
		skillName: "Unsupervised learning",
		topicName: "Principal Component Analysis (PCA)",
		actionType: "explore",
		estimatedMinutes: 7,
		headline: "Compress correlated features while preserving variance",
		context:
			"Your telemetry pipeline captures 120 highly correlated sensor readings per second and needs compact embeddings for visualization and faster downstream training.",
		definition:
			"PCA projects standardized data onto orthogonal directions (principal components) ordered by the amount of variance they explain.",
		principleA: {
			title: "Orthogonal Variance Directions",
			summary:
				"PC1 captures maximum variance; each subsequent PC is orthogonal and captures the next largest share.",
		},
		principleB: {
			title: "Unsupervised Tradeoff",
			summary:
				"High-variance directions are not guaranteed to be the most predictive of a supervised label.",
		},
		workedScenario:
			"Retaining the top 14 components captured 95% of sensor variance and reduced downstream training time by 6x.",
		workedHighlight:
			"Always center (and usually standardize) features before fitting PCA—and fit PCA only on training data.",
		prompt:
			"What is an important limitation to remember when using PCA before a supervised classifier?",
		options: [
			{
				id: "a",
				label:
					"PCA maximizes input variance without seeing labels, so low-variance components could still carry predictive signal",
			},
			{
				id: "b",
				label: "PCA requires labeled target values during fitting",
			},
			{
				id: "c",
				label: "Principal components remain highly correlated with each other",
			},
		],
		correctOptionId: "a",
		hintText:
			"Remember that PCA is unsupervised—it never looks at the target variable `y`.",
		explanation:
			"Because PCA ignores target labels, a direction with small overall variance can sometimes hold critical class-separation signal.",
		takeawayTip:
			"Check explained variance ratio AND downstream validation performance when picking `n_components`.",
		nextMission: {
			id: "sp-anomaly-detection",
			title: "Anomaly detection techniques",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-anomaly-detection",
		skillId: "skill-unsupervised-learning",
		skillName: "Unsupervised learning",
		topicName: "Anomaly detection techniques",
		actionType: "explore",
		estimatedMinutes: 6,
		headline: "Spot rare system failures when labeled anomalies are scarce",
		context:
			"Your payment gateway processes 1M normal transactions daily and only a handful of novel attack patterns appear each quarter.",
		definition:
			"Unsupervised anomaly detectors model normal behavior (via density, reconstruction error, or isolation paths) and flag points that deviate strongly.",
		principleA: {
			title: "Isolation Forest",
			summary:
				"Anomalies require fewer random splits to isolate than dense normal points.",
		},
		principleB: {
			title: "Alert Triage Thresholds",
			summary:
				"Calibrate anomaly score cutoffs to match analyst review bandwidth and track precision over time.",
		},
		workedScenario:
			"An Isolation Forest trained on latency, amount, and velocity features flagged a credential-stuffing spike 40 minutes before rule alerts fired.",
		workedHighlight:
			"Keep a small labeled validation set of known incidents to tune anomaly thresholds.",
		prompt:
			"Why does Isolation Forest isolate anomalies faster than normal points?",
		options: [
			{
				id: "a",
				label:
					"Anomalies are rare and far from dense clusters, so random feature splits separate them in shorter path lengths",
			},
			{
				id: "b",
				label: "It requires 50% anomalous labels during training",
			},
			{
				id: "c",
				label:
					"It computes pairwise distances between every pair of rows in O(n^2) time",
			},
		],
		correctOptionId: "a",
		hintText:
			"Picture slicing a scatter plot with random horizontal and vertical lines—isolated points end up alone quickly.",
		explanation:
			"Points lying far from dense normal clusters get isolated with very few random partitions, resulting in shorter average tree path lengths.",
		takeawayTip:
			"Even unsupervised anomaly detectors need a small labeled incident set to validate alert precision.",
		nextMission: {
			id: "sp-data-concept-drift",
			title: "Detecting data and concept drift",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-data-concept-drift",
		skillId: "skill-model-deployment-monitoring",
		skillName: "Model deployment and monitoring",
		topicName: "Detecting data and concept drift",
		actionType: "explore",
		estimatedMinutes: 6,
		headline: "Distinguish input shift from changing ground-truth behavior",
		context:
			"Three months after launch, a demand-forecasting model's error doubles during a sudden macroeconomic shift, even though upstream feature schemas are intact.",
		definition:
			"Data (covariate) drift occurs when input feature distributions P(X) change; concept drift occurs when the relationship P(Y|X) itself changes.",
		principleA: {
			title: "Data (Covariate) Drift",
			summary:
				"Input distributions shift (detectable immediately via PSI or KS tests before labels arrive).",
			formula: "P_prod(X) != P_train(X)",
		},
		principleB: {
			title: "Concept Drift",
			summary:
				"The meaning of the same inputs changes over time (requires delayed ground-truth labels to confirm).",
			formula: "P_prod(Y|X) != P_train(Y|X)",
		},
		workedScenario:
			"After a pricing policy change, customers with the same session history churned twice as often—a concept drift caught by tracking weekly cohort calibration.",
		workedHighlight:
			"Monitor input distributions continuously AND ground-truth performance as soon as labels arrive.",
		prompt:
			"Users have the same browsing features as last quarter, but after a competitor cuts prices, those same users convert at half the rate. Which type of drift is this?",
		options: [
			{ id: "a", label: "Concept drift — P(Y|X) changed" },
			{ id: "b", label: "Schema drift — a column type changed" },
			{ id: "c", label: "Pure data leakage during serving" },
		],
		correctOptionId: "a",
		hintText:
			"Notice that the input features X look similar, while the outcome Y given X shifted.",
		explanation:
			"When the conditional relationship between features and outcomes changes (P(Y|X)), the model experiences concept drift and needs retraining on recent labeled data.",
		takeawayTip:
			"Input drift monitors give early warnings, while label-based performance monitors catch concept drift.",
		nextMission: {
			id: "sp-serving-latency-batching",
			title: "Serving latency and batching strategies",
			estimatedMinutes: 7,
		},
	}),
	createStandardTopicMission({
		id: "sp-serving-latency-batching",
		skillId: "skill-model-deployment-monitoring",
		skillName: "Model deployment and monitoring",
		topicName: "Serving latency and batching strategies",
		actionType: "explore",
		estimatedMinutes: 7,
		headline: "Choose batch, real-time, or dynamic-batching inference",
		context:
			"You are designing inference infrastructure for two workloads: nightly email recommendations (2M users) and live fraud scoring at checkout (<80ms p99 SLA).",
		definition:
			"Inference architecture balances latency (p95/p99 response time), throughput (requests/sec), and cost using offline batching, real-time serving, or micro-batching.",
		principleA: {
			title: "Offline Batch Inference",
			summary:
				"Precomputes predictions on a schedule and caches them in a fast store—lowest serving latency and cost when freshness permits.",
		},
		principleB: {
			title: "Online Real-Time & Dynamic Batching",
			summary:
				"Scores live context on demand; dynamic micro-batching boosts GPU throughput while capping wait time.",
		},
		workedScenario:
			"Moving nightly recommendations to batch precomputation cut GPU spend by 75% and lowered API p99 latency to 8ms cache lookups.",
		workedHighlight:
			"Always optimize p95/p99 tail latency—not just average latency—for user-facing ML APIs.",
		prompt:
			"Which serving strategy best fits nightly personalized digest emails for 2 million users?",
		options: [
			{
				id: "a",
				label:
					"Offline batch inference writing predictions to a lookup store ahead of send time",
			},
			{
				id: "b",
				label:
					"Synchronous single-item GPU inference triggered one email at a time",
			},
			{
				id: "c",
				label: "Training the model from scratch on every API request",
			},
		],
		correctOptionId: "a",
		hintText:
			"Nightly digests do not need millisecond live context per request.",
		explanation:
			"Batch inference maximizes throughput, lowers infrastructure cost, and decouples model execution from email delivery spikes.",
		takeawayTip:
			"Use offline batching whenever real-time request context is not strictly required.",
		nextMission: {
			id: "sp-shadow-canary-rollouts",
			title: "Shadow deployments and canary rollouts",
			estimatedMinutes: 6,
		},
	}),
	createStandardTopicMission({
		id: "sp-shadow-canary-rollouts",
		skillId: "skill-model-deployment-monitoring",
		skillName: "Model deployment and monitoring",
		topicName: "Shadow deployments and canary rollouts",
		actionType: "explore",
		estimatedMinutes: 6,
		headline: "De-risk production model releases before 100% traffic",
		context:
			"You trained a v2 credit-scoring model that outperforms v1 offline, and you want to verify production latency and score distributions with zero user impact first.",
		definition:
			"Shadow deployments mirror live traffic to the new model without affecting users; canary rollouts gradually shift a small percentage of live traffic with automatic rollback guards.",
		principleA: {
			title: "Shadow Deployment",
			summary:
				"Receives mirrored live requests and logs predictions/latency while the existing model still serves users.",
		},
		principleB: {
			title: "Canary Rollout",
			summary:
				"Serves 1%–5% of real traffic first, escalating only when latency, error, and business guardrails pass.",
		},
		workedScenario:
			"A 48-hour shadow run caught a feature-store serialization bug that produced NaN scores on mobile payloads before a single customer was affected.",
		workedHighlight:
			"Shadow verifies infrastructure and distributions safely; canary verifies real user impact gradually.",
		prompt:
			"Which rollout pattern lets you validate a new model's live latency and prediction distribution with zero risk to end users?",
		options: [
			{
				id: "a",
				label:
					"Shadow deployment (mirroring live traffic while serving the current production model)",
			},
			{
				id: "b",
				label: "Immediate 100% cutover without rollback triggers",
			},
			{
				id: "c",
				label: "Skipping staging because offline validation AUC improved",
			},
		],
		correctOptionId: "a",
		hintText:
			"Think about which pattern runs on real traffic without returning its predictions to users.",
		explanation:
			"In a shadow deployment, the candidate model scores mirrored live requests in parallel while users continue receiving the proven model's output.",
		takeawayTip:
			"Pair shadow testing -> small canary -> automated rollback thresholds for safe ML releases.",
		nextMission: null,
	}),
];

const LOCAL_SKILL_PROGRESS_MISSIONS = new Map<
	string,
	LocalSkillProgressMissionDefinition
>(
	[...MISSION_SEEDS, ...ADDITIONAL_SEEDS].map((seed) => [
		seed.id,
		buildLocalMissionDefinition(seed),
	]),
);

export function getSkillProgressMission(
	missionId: string,
): LocalSkillProgressMissionDefinition | null {
	return LOCAL_SKILL_PROGRESS_MISSIONS.get(missionId) ?? null;
}

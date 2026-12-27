import { getParticipantById } from "./participants";
import type {
	InterviewQuestion,
	PeerInterviewHistoryItem,
	PrivatePracticeMatch,
	ScheduledPeerRoom,
	ScoringRubricItem,
} from "./types";

const STANDARD_RUBRIC: ScoringRubricItem[] = [
	{
		level: "developing",
		label: "Developing",
		description:
			"Recalls terms vaguely, misses key trade-offs, or confuses core definitions.",
	},
	{
		level: "approaching",
		label: "Approaching",
		description:
			"Explains the main concept correctly but needs prompting on edge cases or practical impact.",
	},
	{
		level: "proficient",
		label: "Proficient",
		description:
			"Clearly explains the concept, connects it to real user/business cost, and handles follow-ups well.",
	},
	{
		level: "strong",
		label: "Strong",
		description:
			"Articulates clear trade-offs, quantifies threshold/metric choices, and anticipates failure modes.",
	},
];

export const INITIAL_PEER_ROOMS: ScheduledPeerRoom[] = [
	{
		id: "room-01",
		roomLabel: "Room 01",
		topic: "Model evaluation",
		topicId: "model-evaluation",
		timeLabel: "Today, 8:00 PM",
		dhakaTimeShort: "8:00 PM Dhaka time",
		dhakaDate: "2026-12-26",
		batchLabel: "Batch 12",
		capacity: 6,
		turnDurationSeconds: 300,
		defaultCountdownSeconds: 84, // 01:24 matching reference screen 02
		// 5 existing members before Mahdi joins to take the 6th seat
		members: [
			{
				participantId: "learner-nadia",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-arif",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-riya",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-hasan",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-sadia",
				status: "waiting",
				consentedToShared: true,
			},
		],
	},
	{
		id: "room-02",
		roomLabel: "Room 02",
		topic: "Feature engineering",
		topicId: "feature-engineering",
		timeLabel: "Today, 8:30 PM",
		dhakaTimeShort: "8:30 PM Dhaka time",
		dhakaDate: "2026-12-26",
		batchLabel: "Batch 12",
		capacity: 6,
		turnDurationSeconds: 300,
		defaultCountdownSeconds: 1800,
		members: [
			{
				participantId: "learner-tanvir",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-farhana",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-rafi",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-mehjabin",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-shafiq",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-lamia",
				status: "ready",
				consentedToShared: true,
			},
		],
	},
	{
		id: "room-03",
		roomLabel: "Room 03",
		topic: "Deep learning basics",
		topicId: "deep-learning",
		timeLabel: "Today, 9:00 PM",
		dhakaTimeShort: "9:00 PM Dhaka time",
		dhakaDate: "2026-12-26",
		batchLabel: "Batch 12",
		capacity: 6,
		turnDurationSeconds: 300,
		defaultCountdownSeconds: 240,
		members: [
			{
				participantId: "learner-arif",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-riya",
				status: "ready",
				consentedToShared: true,
			},
		],
	},
	{
		id: "room-04",
		roomLabel: "Room 04",
		topic: "ML system design",
		topicId: "ml-system-design",
		timeLabel: "Tomorrow, 6:00 PM",
		dhakaTimeShort: "6:00 PM Dhaka time",
		dhakaDate: "2026-12-27",
		batchLabel: "Batch 12",
		capacity: 6,
		turnDurationSeconds: 300,
		defaultCountdownSeconds: 300,
		members: [
			{
				participantId: "learner-tanvir",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-farhana",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-rafi",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-lamia",
				status: "waiting",
				consentedToShared: true,
			},
		],
	},
	{
		id: "room-05",
		roomLabel: "Room 05",
		topic: "Bias-variance & regularization",
		topicId: "bias-variance",
		timeLabel: "Tomorrow, 7:00 PM",
		dhakaTimeShort: "7:00 PM Dhaka time",
		dhakaDate: "2026-12-27",
		batchLabel: "Batch 12",
		capacity: 6,
		turnDurationSeconds: 300,
		defaultCountdownSeconds: 300,
		members: [
			{
				participantId: "learner-hasan",
				status: "ready",
				consentedToShared: true,
			},
		],
	},
	{
		id: "room-06",
		roomLabel: "Room 06",
		topic: "Deployment & monitoring",
		topicId: "deployment-monitoring",
		timeLabel: "Tomorrow, 8:00 PM",
		dhakaTimeShort: "8:00 PM Dhaka time",
		dhakaDate: "2026-12-27",
		batchLabel: "Batch 12",
		capacity: 6,
		turnDurationSeconds: 300,
		defaultCountdownSeconds: 300,
		members: [
			{
				participantId: "learner-nadia",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-tanvir",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-mehjabin",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-lamia",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-shafiq",
				status: "ready",
				consentedToShared: true,
			},
			{
				participantId: "learner-farhana",
				status: "ready",
				consentedToShared: true,
			},
		],
	},
];

export const PEER_QUESTION_BANK: Record<string, InterviewQuestion[]> = {
	"model-evaluation": [
		{
			id: "me-q1",
			topicId: "model-evaluation",
			difficulty: "Core",
			prompt:
				"When would you prioritize precision over recall in a spam filter?",
			referenceAnswer:
				"Prioritize precision when false positives carry a higher user cost than false negatives—for example, when misclassifying an important invoice, interview invite, or OTP email as spam is far worse than letting an occasional spam email reach the inbox. Raising the decision threshold improves precision while trading off some recall.",
			requiredConcepts: [
				"Definition of false positive vs false negative in spam filtering",
				"Asymmetric business/user cost of blocking legitimate emails",
				"Decision threshold tuning trade-off between precision and recall",
			],
			commonMisconceptions: [
				"Claiming high accuracy alone guarantees a good spam filter",
				"Confusing false positives with missed spam messages",
			],
			followUpQuestions: [
				"How would you choose the operating threshold on a precision-recall curve for an enterprise inbox?",
				"What metric would you report alongside precision so recall does not collapse silently?",
				"How would your priority change for phishing or malware detection instead of promotional spam?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "me-q2",
			topicId: "model-evaluation",
			difficulty: "Core",
			prompt:
				"Why can ROC-AUC look misleadingly optimistic on a heavily imbalanced fraud dataset?",
			referenceAnswer:
				"ROC-AUC plots TPR against FPR = FP / (FP + TN). When true negatives vastly outnumber positives, even a large number of false positives produces a tiny FPR, making the curve look high. Precision-Recall AUC focuses on the positive class and immediately reveals a drop in precision.",
			requiredConcepts: [
				"Large true negative denominator suppresses FPR",
				"Precision-Recall curve / PR-AUC as the preferred diagnostic",
				"Baseline PR-AUC equals the positive class prevalence",
			],
			commonMisconceptions: [
				"Saying ROC-AUC is always invalid for imbalanced data even when ranking is all that matters",
			],
			followUpQuestions: [
				"What is the PR-AUC of a random classifier if fraud prevalence is 0.5%?",
				"When is ROC-AUC still useful despite class imbalance?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "me-q3",
			topicId: "model-evaluation",
			difficulty: "Applied",
			prompt:
				"How does data leakage occur during k-fold cross-validation, and how do you prevent it?",
			referenceAnswer:
				"Leakage happens when preprocessing steps like scaling, imputation, target encoding, or feature selection are fitted on the full dataset before splitting folds. Validation statistics then bleed into training. Prevent it by wrapping all stateful transforms inside a pipeline fit strictly on each training fold.",
			requiredConcepts: [
				"Fit transforms only on training fold, transform validation fold",
				"Common culprits: scalers, SMOTE/oversampling, target encoding",
				"GroupKFold or time-based splits when samples are correlated",
			],
			commonMisconceptions: [
				"Thinking train/test split alone eliminates leakage during hyperparameter tuning",
			],
			followUpQuestions: [
				"What happens if you apply SMOTE before cross-validation splitting?",
				"How would you validate a model predicting next-week demand across multiple stores?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "me-q4",
			topicId: "model-evaluation",
			difficulty: "Applied",
			prompt:
				"What is probability calibration, and why does a well-ranking classifier still need it?",
			referenceAnswer:
				"A model with high ROC-AUC can rank positives above negatives while still outputting miscalibrated probabilities (e.g., predicting 0.8 when true frequency is 0.45). Calibration aligns predicted probabilities with empirical frequencies using Platt scaling or isotonic regression on a held-out calibration set.",
			requiredConcepts: [
				"Ranking quality vs probability reliability",
				"Brier score, log loss, and reliability diagrams",
				"Platt scaling vs isotonic regression and overfitting risk",
			],
			commonMisconceptions: [
				"Assuming softmax or tree leaf proportions are automatically well calibrated",
			],
			followUpQuestions: [
				"Why should you calibrate on a separate validation split rather than the training set?",
				"When would isotonic regression overfit compared to Platt scaling?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "me-q5",
			topicId: "model-evaluation",
			difficulty: "Scenario",
			prompt:
				"Your offline F1 score improved by 4%, yet online conversion dropped after launch. How do you investigate?",
			referenceAnswer:
				"Check for offline-online skew: feature computation differences, training-serving drift, selection bias in offline labels, or proxy metric mismatch where F1 does not align with downstream conversion. Inspect slice metrics, latency budgets, and logging integrity before rolling back or retraining.",
			requiredConcepts: [
				"Training-serving skew and feature freshness mismatch",
				"Offline proxy metric vs online business KPI alignment",
				"Sliced evaluation and guardrail metrics (latency, error rate)",
			],
			commonMisconceptions: [
				"Immediately assuming the online A/B test was underpowered without checking feature pipelines",
			],
			followUpQuestions: [
				"How would you verify whether feature skew caused the regression?",
				"What guardrail metrics would you attach to the next rollout?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "me-q6",
			topicId: "model-evaluation",
			difficulty: "Core",
			prompt:
				"When would you prefer MAE over RMSE when evaluating a delivery-time regression model?",
			referenceAnswer:
				"MAE treats all errors linearly and optimizes toward the median, making it robust to occasional extreme delivery outliers (e.g., storms or road closures). RMSE squares residuals, heavily penalizing rare large delays—use RMSE if extreme late deliveries carry disproportionate customer churn cost.",
			requiredConcepts: [
				"Linear vs squared error penalty on outliers",
				"Median (MAE) vs mean (RMSE) target estimation",
				"Aligning loss/metric choice with customer SLA impact",
			],
			commonMisconceptions: [
				"Saying RMSE is always better because it is differentiable everywhere",
			],
			followUpQuestions: [
				"How would quantile loss help if under-predicting delivery time is worse than over-predicting?",
				"Why might MAPE fail if some target values are close to zero?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
	],
	"deep-learning": [
		{
			id: "dl-q1",
			topicId: "deep-learning",
			difficulty: "Core",
			prompt:
				"Why do residual connections make very deep neural networks much easier to train?",
			referenceAnswer:
				"Skip connections let gradients flow directly backward through identity paths, mitigating vanishing gradients and allowing layers to learn residual refinements rather than full identity mappings.",
			requiredConcepts: [
				"Gradient highway / vanishing gradient mitigation",
				"Learning F(x) + x makes identity mapping easy",
				"Smoother loss landscape in deep architectures",
			],
			commonMisconceptions: [
				"Claiming residual connections reduce parameter count directly",
			],
			followUpQuestions: [
				"What happens if input and output dimensions differ across a residual block?",
				"How does BatchNorm interact with pre-activation vs post-activation residual blocks?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "dl-q2",
			topicId: "deep-learning",
			difficulty: "Applied",
			prompt:
				"When would you choose Layer Normalization over Batch Normalization?",
			referenceAnswer:
				"LayerNorm normalizes across features within each individual example, so it does not depend on batch size or sequence length statistics. It is preferred for Transformers, RNNs, and small-batch or online inference workloads.",
			requiredConcepts: [
				"Normalization axis: per-sample features vs cross-batch statistics",
				"Batch size independence and train/eval consistency",
				"Standard choice in Transformers and variable-length sequences",
			],
			commonMisconceptions: [
				"Thinking BatchNorm uses batch statistics at inference time instead of running estimates",
			],
			followUpQuestions: [
				"Why does BatchNorm degrade when batch size drops to 2 or 4?",
				"Where does RMSNorm simplify LayerNorm?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "dl-q3",
			topicId: "deep-learning",
			difficulty: "Core",
			prompt:
				"How does dropout behave differently during training versus inference?",
			referenceAnswer:
				"During training, inverted dropout randomly zeroes activations with probability p and scales remaining activations by 1/(1-p). During inference, dropout is disabled so the full network runs deterministically without extra scaling.",
			requiredConcepts: [
				"Random activation masking during training only",
				"Inverted dropout scaling preserves expected activation magnitude",
				"Deterministic full network at inference (eval mode)",
			],
			commonMisconceptions: [
				"Leaving dropout active at inference without realizing it adds randomness",
			],
			followUpQuestions: [
				"Why is dropout less common right after BatchNorm in modern CNNs?",
				"What is Monte Carlo dropout used for?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
	],
	"ml-system-design": [
		{
			id: "sd-q1",
			topicId: "ml-system-design",
			difficulty: "Scenario",
			prompt:
				"How would you design a two-stage recommendation pipeline for 10 million catalog items under 80ms latency?",
			referenceAnswer:
				"Split into fast candidate generation (ANN vector retrieval / two-tower embeddings reducing 10M items to ~500 candidates in <20ms) followed by a richer ranking model scoring those ~500 items with cross-features, then a lightweight business-rules re-ranking stage.",
			requiredConcepts: [
				"Retrieval vs ranking separation for latency scalability",
				"Two-tower embeddings + ANN index (FAISS/HNSW)",
				"Feature store caching and re-ranking diversity/freshness rules",
			],
			commonMisconceptions: [
				"Scoring all 10M items with a heavy GBDT or deep interaction network online",
			],
			followUpQuestions: [
				"How do you handle cold-start items added in the last 10 minutes?",
				"What offline metrics match retrieval versus ranking stages?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "sd-q2",
			topicId: "ml-system-design",
			difficulty: "Applied",
			prompt:
				"How do you detect and respond to covariate drift vs concept drift in production?",
			referenceAnswer:
				"Monitor input feature distributions (PSI, KS test, missing rates) for covariate drift even before labels arrive, and track delayed ground-truth metrics or slice performance for concept drift where P(y|x) changes. Trigger root-cause checks before automated retraining.",
			requiredConcepts: [
				"Covariate drift P(x) vs concept drift P(y|x)",
				"Label delay challenge and proxy monitoring",
				"Automated alerting, rollback, and validated retraining cadence",
			],
			commonMisconceptions: [
				"Assuming input distribution shift always means accuracy dropped",
			],
			followUpQuestions: [
				"What if ground-truth labels take 30 days to arrive?",
				"How do you prevent a broken upstream schema change from poisoning a scheduled retrain?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
	],
	"bias-variance": [
		{
			id: "bv-q1",
			topicId: "bias-variance",
			difficulty: "Core",
			prompt:
				"How do L1 and L2 regularization differ in how they shrink model weights?",
			referenceAnswer:
				"L1 adds a penalty proportional to |w|, whose diamond-shaped constraint boundary drives weak feature weights exactly to zero (producing sparsity). L2 penalizes w^2, shrinking weights smoothly toward zero without exact sparsity and distributing weight across correlated features.",
			requiredConcepts: [
				"Sparsity/feature selection with L1 vs smooth shrinkage with L2",
				"Geometric or gradient intuition (constant subgradient vs proportional gradient)",
				"Feature scaling requirement before applying regularization",
			],
			commonMisconceptions: [
				"Forgetting to standardize features before tuning L1/L2 penalties",
			],
			followUpQuestions: [
				"When would Elastic Net be preferable to pure L1?",
				"Why should the bias/intercept term usually not be regularized?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
		{
			id: "bv-q2",
			topicId: "bias-variance",
			difficulty: "Core",
			prompt:
				"Your training error is 1.5% and validation error is 18%. Which levers would you try first?",
			referenceAnswer:
				"This signals high variance (overfitting). Start by checking data leakage/split integrity, adding more training data or augmentation, increasing regularization, reducing model capacity (e.g., tree depth or early stopping), and pruning noisy features.",
			requiredConcepts: [
				"Diagnosing high variance from large train-val gap",
				"Regularization, simpler capacity, early stopping, more data",
				"Distinguishing distribution mismatch from pure overfitting",
			],
			commonMisconceptions: [
				"Adding more features or training longer when already overfitting",
			],
			followUpQuestions: [
				"How would learning curves tell you whether collecting more data will help?",
				"What changes if both train and validation error are 18%?",
			],
			scoringGuide: STANDARD_RUBRIC,
		},
	],
};

export function getQuestionsForTopic(topicId: string): InterviewQuestion[] {
	return (
		PEER_QUESTION_BANK[topicId] ?? PEER_QUESTION_BANK["model-evaluation"] ?? []
	);
}

export const INITIAL_PEER_HISTORY: PeerInterviewHistoryItem[] = [
	{
		id: "peer-hist-01",
		roomLabel: "Room 02",
		mode: "shared",
		topic: "Feature engineering",
		dateDhakaLabel: "24 Dec 2026 · 8:00 PM Dhaka",
		partnerName: "Nadia Rahman",
		yourRole: "Role swap",
		scored: true,
		status: "Completed",
		receivedScorecard: {
			id: "sc-peer-rec-01",
			sessionId: "sess-prev-01",
			turnId: "turn-prev-04",
			interviewerId: "learner-nadia",
			candidateId: "learner-mahdi",
			topic: "Feature engineering",
			submittedAtDhaka: "24 Dec 2026 · 8:32 PM Dhaka",
			overallLevel: "proficient",
			criteria: {
				technicalAccuracy: "proficient",
				conceptualUnderstanding: "strong",
				logicalReasoning: "proficient",
				communicationClarity: "approaching",
			},
			strength:
				"Explained out-of-fold target encoding clearly and caught the leakage pitfall right away.",
			improvement:
				"Keep initial answers tighter before diving into edge cases so there is more time for follow-ups.",
			note: "Solid grasp of tabular feature pipelines and cardinality trade-offs. Good calm delivery.",
			recommendedConcepts: [
				"Frequency encoding vs target encoding",
				"Smoothing priors for rare categories",
			],
			disputeStatus: "none",
		},
		submittedScorecard: {
			id: "sc-peer-sub-01",
			sessionId: "sess-prev-01",
			turnId: "turn-prev-01",
			interviewerId: "learner-mahdi",
			candidateId: "learner-nadia",
			topic: "Feature engineering",
			submittedAtDhaka: "24 Dec 2026 · 8:28 PM Dhaka",
			overallLevel: "proficient",
			criteria: {
				technicalAccuracy: "proficient",
				conceptualUnderstanding: "proficient",
				logicalReasoning: "strong",
				communicationClarity: "proficient",
			},
			strength:
				"Structured missing-value imputation choices by missingness mechanism (MCAR vs MNAR).",
			improvement:
				"Mention adding a missingness indicator flag for tree models when missingness carries signal.",
			note: "Clear reasoning throughout follow-ups on time-series leakage.",
			recommendedConcepts: ["Missingness indicator features"],
			disputeStatus: "none",
		},
	},
	{
		id: "peer-hist-02",
		roomLabel: "Private 1-on-1",
		mode: "private",
		topic: "Bias-variance & regularization",
		dateDhakaLabel: "21 Dec 2026 · 7:30 PM Dhaka",
		partnerName: "Arif Hossain",
		yourRole: "Role swap",
		scored: true,
		status: "Completed",
		receivedScorecard: {
			id: "sc-peer-rec-02",
			sessionId: "sess-prev-02",
			turnId: "turn-prev-02",
			interviewerId: "learner-arif",
			candidateId: "learner-mahdi",
			topic: "Bias-variance & regularization",
			submittedAtDhaka: "21 Dec 2026 · 7:55 PM Dhaka",
			overallLevel: "approaching",
			criteria: {
				technicalAccuracy: "proficient",
				conceptualUnderstanding: "approaching",
				logicalReasoning: "approaching",
				communicationClarity: "proficient",
			},
			strength:
				"Connected regularization strength directly to learning-curve diagnostics.",
			improvement:
				"Clarify why L1 induces sparsity geometrically compared to L2 shrinkage.",
			note: "Good pace and open to follow-up probes on correlated features.",
			recommendedConcepts: ["L1 vs L2 geometry", "Elastic Net trade-offs"],
			disputeStatus: "none",
		},
	},
];

export const PRIVATE_PRACTICE_TOPICS = [
	{ id: "model-evaluation", label: "Model evaluation" },
	{ id: "deep-learning", label: "Deep learning basics" },
	{ id: "ml-system-design", label: "ML system design" },
	{ id: "bias-variance", label: "Bias-variance & regularization" },
] as const;

export function findPrivatePracticeMatch(params: {
	topicId: string;
	difficulty: "Foundational" | "Standard" | "Challenging";
	format: "role_swap" | "candidate_only" | "interviewer_only";
	timeLabel: string;
}): PrivatePracticeMatch {
	const topicEntry =
		PRIVATE_PRACTICE_TOPICS.find((t) => t.id === params.topicId) ??
		PRIVATE_PRACTICE_TOPICS[0];

	// Squad-first matching, then Batch fallback (per Turn-Rules-and-Tests.md).
	const squadMatch =
		params.topicId === "model-evaluation" || params.topicId === "bias-variance";
	const partner = getParticipantById(
		squadMatch ? "learner-arif" : "learner-farhana",
	);

	return {
		id: `private-match-${params.topicId}-${params.format}`,
		partner,
		source: squadMatch ? "squad" : "batch",
		topic: topicEntry.label,
		topicId: topicEntry.id,
		difficulty: params.difficulty,
		format: params.format,
		timeLabel: params.timeLabel,
		// Keep existing duration rules for private 1-on-1 sessions (~20 min role swap, ~10 min single role).
		durationMinutes: params.format === "role_swap" ? 20 : 10,
	};
}

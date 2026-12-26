import type { QuestMission } from "@/api/contracts/learner/career-quest";

const PACK_ID = "rkp_ml_engineer_v1";
const PACK_VERSION = "1.0.0";
const GUIDE_REF = "sg_ml_engineer_v1";

/**
 * Realistic, interconnected Machine Learning Engineer Career Quest missions,
 * Chapter Checkpoints, and Daily Quests grounded in Role Knowledge Pack `rkp_ml_engineer_v1`.
 * Covers all four interactive response modes: single_choice, multiple_choice, text, and code_response.
 */
export const ML_MISSIONS: QuestMission[] = [
	// ═══════════════════════════════════════════════════════════════════════════
	// SKILL 1: Python Fundamentals
	// ═══════════════════════════════════════════════════════════════════════════
	{
		id: "ml-m-vectorization",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-python-data",
		skillName: "Python Fundamentals",
		chapterId: "ml-ch-python-data-prep",
		chapterTitle: "NumPy & Vectorization",
		conceptId: "ml-c-vectorization",
		conceptName: "Vectorized NumPy Operations",
		missionType: "standard",
		difficulty: "beginner",
		title: "Vectorized NumPy operations",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Replace Python row-by-row loops with vectorized NumPy operations so feature preprocessing scales cleanly.",
			workplaceContext:
				"A feature normalization job computing z-scores across 500,000 rows times out in staging because it iterates over DataFrame rows with Python loops.",
			expectedOutcome:
				"Explain why NumPy vectorization outperforms Python loops and write clean array-level normalization.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Python 3.12 / NumPy 2",
			discoverStage: {
				definition:
					"Vectorization expresses arithmetic over whole typed arrays so execution delegates to compiled C loops over contiguous memory instead of per-element Python bytecode interpretation.",
				keyPrinciples: [
					"Contiguous typed NumPy buffers avoid Python object boxing and per-iteration type dispatch.",
					"Avoid pandas `.iterrows()` and Python lambdas in `.apply()` on numeric columns.",
					"Keep reduction dimensions explicit with `keepdims=True` so division broadcasts cleanly.",
				],
				terminology: [
					{
						term: "Contiguous buffer",
						meaning:
							"Homogeneous numeric values stored sequentially in memory, enabling CPU cache prefetching and SIMD instructions.",
					},
					{
						term: "Vectorization",
						meaning:
							"Applying operations to whole arrays at once in compiled C rather than element-by-element in Python.",
					},
				],
				codeExample: {
					language: "python",
					content:
						"import numpy as np\n\n# Vectorized z-score normalization\nmean = X_train.mean(axis=0, keepdims=True)\nstd = X_train.std(axis=0, keepdims=True) + 1e-8\nX_norm = (X_train - mean) / std",
				},
				commonMisconceptions: [
					"Assuming `df.apply(lambda row: ..., axis=1)` is vectorized in C.",
				],
				whenUsed:
					"Numeric feature preprocessing, similarity computations, and custom metric implementations.",
				interviewAngle:
					"Interviewers frequently ask why a NumPy expression runs 50x faster than a native Python loop doing the same math.",
				recommendedResources: [
					{
						title: "NumPy Docs — Broadcasting and Vectorization",
						url: "https://numpy.org/doc/stable/user/basics.broadcasting.html",
					},
				],
			},
			challenges: [
				{
					id: "ml-m-vec-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					scenario:
						"Your team replaced a nested Python `for` loop computing `(x - mean) / std` with a single NumPy array expression, cutting runtime from 14 seconds to 80 milliseconds.",
					prompt:
						"Why is the vectorized NumPy expression dramatically faster than the Python loop?",
					options: [
						{
							id: "a",
							label:
								"NumPy executes compiled C loops over contiguous typed memory, avoiding per-element Python interpreter overhead",
						},
						{
							id: "b",
							label:
								"NumPy skips floating-point precision checks automatically",
						},
						{
							id: "c",
							label:
								"Python automatically compiles NumPy expressions to GPU kernels",
						},
						{
							id: "d",
							label: "NumPy caches every arithmetic result permanently in RAM",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"NumPy delegates array arithmetic to compiled C loops over homogeneous contiguous memory buffers, eliminating per-element Python bytecode and dynamic type checking.",
					requiredConcepts: [
						"compiled C loops",
						"contiguous typed memory",
						"avoids Python interpreter overhead",
					],
					conceptCriteria: [
						{
							label: "Compiled C execution over contiguous arrays",
							signals: ["compiled", "contiguous", "overhead"],
						},
					],
					commonMisconceptions: ["Thinking NumPy runs on GPUs by default."],
					hint: "Think about what the Python interpreter must check on every element inside a native loop versus a typed array buffer.",
					workedExample:
						"A Python list holds pointers to boxed objects, requiring type checks per element. A `float64` NumPy array stores raw bytes side by side for tight C loops.",
					simplerPractice: {
						prompt:
							"Which pandas approach is typically slowest for subtracting column B from column A across 1 million rows?",
						options: [
							{ id: "a", label: "`df['a'] - df['b']`" },
							{ id: "b", label: "Iterating with `df.iterrows()`" },
						],
						correctOptionId: "b",
						explanation:
							"`df.iterrows()` allocates a Python Series object per row, making it orders of magnitude slower than vectorized column subtraction.",
					},
					retryVariant: {
						prompt:
							"Which pattern should you avoid when transforming 1 million numeric rows in pandas?",
						options: [
							{ id: "a", label: "Iterating row-by-row with `df.iterrows()`" },
							{
								id: "b",
								label:
									"Direct column arithmetic such as `(df['x'] - mean) / std`",
							},
							{
								id: "c",
								label:
									"Using NumPy universal functions like `np.log1p(df['x'])`",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"`df.iterrows()` constructs a pandas Series in Python for every row, creating heavy interpreter overhead compared to vectorized column arithmetic.",
						requiredConcepts: ["avoid iterrows"],
						conceptCriteria: [
							{ label: "Avoid iterrows", signals: ["iterrows"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-broadcasting",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-python-data",
		skillName: "Python Fundamentals",
		chapterId: "ml-ch-python-data-prep",
		chapterTitle: "NumPy & Vectorization",
		conceptId: "ml-c-broadcasting",
		conceptName: "Broadcasting & Shape Alignment",
		missionType: "standard",
		difficulty: "beginner",
		title: "Broadcasting & shape alignment",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Prevent silent outer-product shape bugs when subtracting vectors or normalizing feature matrices in NumPy.",
			workplaceContext:
				"A custom MSE loss silently explodes memory by creating a `(1000, 1000)` matrix when subtracting `y_true` shape `(1000, 1)` from `y_pred` shape `(1000,)`.",
			expectedOutcome:
				"Diagnose incompatible broadcast shapes and align array dimensions explicitly.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Python 3.12 / NumPy 2",
			discoverStage: {
				definition:
					"NumPy broadcasting compares array shapes from the trailing (rightmost) axis leftward; two axes are compatible if they are equal or one of them is 1.",
				keyPrinciples: [
					"A `(N, 1)` array minus a `(N,)` array broadcasts to `(N, N)` instead of `(N,)`.",
					"Assert shapes explicitly (`assert y_true.shape == y_pred.shape`) in loss and metric functions.",
					"Use `.reshape(-1)` or `keepdims=True` intentionally so reductions match your matrix orientation.",
				],
				terminology: [
					{
						term: "Trailing axis alignment",
						meaning:
							"Padding the shorter shape with leading 1s before checking axis compatibility right-to-left.",
					},
				],
				codeExample: {
					language: "python",
					content:
						"y_true = y_true.reshape(-1)\ny_pred = y_pred.reshape(-1)\nassert y_true.shape == y_pred.shape\nmse = np.mean((y_true - y_pred) ** 2)",
				},
				commonMisconceptions: [
					"Assuming `(1000, 1)` and `(1000,)` behave identically during subtraction.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-bcast-c1",
					challengeType: "code_analysis",
					responseMode: "single_choice",
					scenario:
						"`y_true` has shape `(500, 1)` and `y_pred` has shape `(500,)`. You compute `diff = y_true - y_pred`.",
					prompt: "What is the resulting shape of `diff`?",
					options: [
						{ id: "a", label: "`(500,)`" },
						{ id: "b", label: "`(500, 1)`" },
						{ id: "c", label: "`(500, 500)`" },
						{ id: "d", label: "Raises `ValueError` immediately" },
					],
					correctOptionId: "c",
					referenceAnswer:
						"NumPy pads `(500,)` to `(1, 500)`, then broadcasts `(500, 1)` with `(1, 500)` into a `(500, 500)` pairwise difference matrix.",
					requiredConcepts: ["(500, 500) broadcast expansion"],
					conceptCriteria: [
						{ label: "500x500 broadcast result", signals: ["500", "500, 500"] },
					],
					commonMisconceptions: [
						"Thinking NumPy raises an error for `(N, 1) - (N,)`.",
					],
					hint: "Pad the shorter 1D shape on the left with `1` to get `(1, 500)`, then align each axis with `(500, 1)`.",
					workedExample:
						"`(3, 1)` minus `(3,)` becomes `(3, 1)` minus `(1, 3)`, yielding shape `(3, 3)`.",
					retryVariant: {
						prompt:
							"Given `X` of shape `(120, 8)` and column means `mu = X.mean(axis=0)` of shape `(8,)`, what is the shape of `X - mu`?",
						options: [
							{ id: "a", label: "`(120, 8)`" },
							{ id: "b", label: "`(120, 120)`" },
							{ id: "c", label: "`(8, 8)`" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"`(8,)` pads to `(1, 8)` and broadcasts cleanly across the 120 rows to `(120, 8)`.",
						requiredConcepts: ["(120, 8) row broadcast"],
						conceptCriteria: [{ label: "(120, 8)", signals: ["120, 8"] }],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-cp-python-data-prep",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-python-data",
		skillName: "Python Fundamentals",
		chapterId: "ml-ch-python-data-prep",
		chapterTitle: "NumPy & Vectorization",
		conceptId: "ml-c-vectorization",
		conceptName: "NumPy & Vectorization Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "NumPy & Vectorization Checkpoint",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Demonstrate independent mastery of vectorized array computation and safe broadcasting.",
			workplaceContext:
				"Before deploying a preprocessing module, you must verify array math performance and shape safety without external hints.",
			expectedOutcome:
				"Pass this independent checkpoint to unlock Mastery evidence for NumPy & Vectorization.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Python 3.12 / NumPy 2",
			discoverStage: {
				definition:
					"This Chapter Checkpoint assesses vectorized NumPy execution, avoiding Python row loops, and preventing silent broadcasting mismatches.",
				keyPrinciples: [
					"Compiled C loops over contiguous typed arrays outperform Python row loops.",
					"Align array dimensions explicitly to prevent accidental `(N, N)` outer broadcasts.",
					"This is an independent assessment — hints and worked examples are restricted during the attempt.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-cp-py-c1",
					challengeType: "debugging",
					responseMode: "code_response",
					scenario:
						"A teammate wrote a slow MSE function that also suffers from a broadcasting bug when `y_true` is `(N, 1)` and `y_pred` is `(N,)`.",
					prompt:
						"Write a clean, vectorized Python/NumPy function `compute_mse(y_true, y_pred)` that aligns shapes safely and returns the mean squared error.",
					codeStarter:
						"import numpy as np\n\ndef compute_mse(y_true, y_pred):\n    # Fix shape alignment and compute vectorized MSE\n    pass\n",
					codeLanguage: "python",
					minWords: 8,
					referenceAnswer:
						"Convert inputs with `np.asarray`, flatten or reshape both to 1D (`reshape(-1)` or `ravel()`), assert matching shapes, and return `np.mean((y_true - y_pred) ** 2)`.",
					requiredConcepts: [
						"Reshape or ravel arrays to matching 1D shapes",
						"Vectorized squared difference and np.mean",
					],
					conceptCriteria: [
						{
							label: "Explicit shape alignment",
							signals: ["reshape", "ravel", "flatten", "shape", "squeeze"],
						},
						{
							label: "Vectorized mean squared error",
							signals: ["mean", "** 2", "**2", "square"],
						},
					],
					commonMisconceptions: [
						"Using a Python for-loop inside `compute_mse`.",
					],
					retryVariant: {
						prompt:
							"Write a vectorized NumPy function `compute_mae(y_true, y_pred)` that safely aligns input shapes and computes mean absolute error.",
						referenceAnswer:
							"Flatten both inputs with `np.asarray(...).reshape(-1)`, assert matching lengths, and return `np.mean(np.abs(y_true - y_pred))`.",
						requiredConcepts: [
							"Align shapes with reshape/ravel",
							"Vectorized np.abs and np.mean",
						],
						conceptCriteria: [
							{
								label: "Shape alignment",
								signals: ["reshape", "ravel", "flatten", "shape"],
							},
							{
								label: "Vectorized MAE",
								signals: ["mean", "abs"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-data-leakage",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-python-data",
		skillName: "Python Fundamentals",
		chapterId: "ml-ch-data-pipelines",
		chapterTitle: "Data Pipelines & Hygiene",
		conceptId: "ml-c-leakage",
		conceptName: "Preventing Train-Test Data Leakage",
		missionType: "standard",
		difficulty: "beginner",
		title: "Leak-free preprocessing pipelines",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Spot subtle preprocessing mistakes that leak validation statistics into training and inflate offline metrics.",
			workplaceContext:
				"A churn model scores 0.93 AUC offline but drops to 0.72 in production because the imputer and scaler were fit on the full dataset before splitting.",
			expectedOutcome:
				"Use scikit-learn Pipelines so every transformer fits strictly on training folds.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "scikit-learn 1.6",
			discoverStage: {
				definition:
					"Data leakage occurs when information from held-out validation/test sets or future timestamps influences training features or fitted preprocessing statistics.",
				keyPrinciples: [
					"Always split data before fitting imputers, scalers, encoders, or feature selectors.",
					"Fit transformers with `.fit_transform()` on training data and apply `.transform()` only on validation/test data.",
					"Wrap preprocessing and models in a scikit-learn `Pipeline` so cross-validation refits transformers inside each fold.",
				],
				terminology: [
					{
						term: "Preprocessing leakage",
						meaning:
							"Using global dataset statistics (mean, median, category frequencies) computed across both train and test rows.",
					},
				],
				codeExample: {
					language: "python",
					content:
						"from sklearn.pipeline import Pipeline\nfrom sklearn.impute import SimpleImputer\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\npipe = Pipeline([\n    ('impute', SimpleImputer(strategy='median')),\n    ('scale', StandardScaler()),\n    ('model', LogisticRegression()),\n])",
				},
				commonMisconceptions: [
					"Thinking scaling before splitting is safe because it does not read target labels.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-leak-c1",
					challengeType: "scenario_based",
					responseMode: "single_choice",
					scenario:
						"You are running 5-fold cross-validation on a tabular dataset with missing numeric values and vastly different feature scales.",
					prompt:
						"What is the safest way to apply median imputation and standard scaling?",
					options: [
						{
							id: "a",
							label:
								"Place the imputer, scaler, and model inside a scikit-learn `Pipeline` so each fold fits transformers on its training split only",
						},
						{
							id: "b",
							label:
								"Fit the imputer and scaler once on the entire dataset before calling `cross_val_score`",
						},
						{
							id: "c",
							label: "Call `.fit_transform()` independently on the test set",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"A `Pipeline` guarantees transformers are fit solely inside each training fold and applied via `.transform()` to held-out validation rows.",
					requiredConcepts: ["fit on training fold only", "Pipeline"],
					conceptCriteria: [
						{ label: "Pipeline per fold", signals: ["pipeline", "training"] },
					],
					commonMisconceptions: ["Calling `.fit_transform()` on test data."],
					hint: "Which pattern prevents validation fold medians and means from influencing the training fold?",
					workedExample:
						"`cross_val_score(pipe, X_train, y_train, cv=5)` refits every step of `pipe` on each 4-fold training subset.",
					retryVariant: {
						prompt:
							"Which action causes train-test data leakage before model training?",
						options: [
							{
								id: "a",
								label:
									"Running `StandardScaler().fit_transform(X)` before `train_test_split`",
							},
							{
								id: "b",
								label:
									"Calling `scaler.fit(X_train)` and `scaler.transform(X_test)`",
							},
							{
								id: "c",
								label: "Fitting a `Pipeline` inside `cross_val_score`",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"Fitting the scaler before splitting exposes test-set mean and variance to training.",
						requiredConcepts: ["split before scaling"],
						conceptCriteria: [
							{
								label: "Split before scaling",
								signals: ["split", "fit_transform"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ═══════════════════════════════════════════════════════════════════════════
	// SKILL 2: Statistics
	// ═══════════════════════════════════════════════════════════════════════════
	{
		id: "ml-m-skew-metrics",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-statistics",
		skillName: "Statistics",
		chapterId: "ml-ch-distributions",
		chapterTitle: "Distributions & Sampling",
		conceptId: "ml-c-skew-metrics",
		conceptName: "Mean vs Median Under Skew",
		missionType: "standard",
		difficulty: "beginner",
		title: "Mean vs median under skew",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 6,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Choose robust summary statistics when feature distributions or response latencies contain heavy right-tail outliers.",
			workplaceContext:
				"API inference latency averages 180 ms, yet 95% of users experience under 40 ms because a tiny tail of cold starts takes 6 seconds.",
			expectedOutcome:
				"Distinguish mean sensitivity from median/percentile robustness on skewed distributions.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Applied Statistics",
			discoverStage: {
				definition:
					"The arithmetic mean shifts strongly toward extreme tail values, whereas the median (50th percentile) and interquartile range reflect the typical observation.",
				keyPrinciples: [
					"On right-skewed data (income, latency, order value), the mean exceeds the median.",
					"Report percentiles (p50, p95, p99) alongside averages when monitoring production ML latency.",
					"Median imputation is safer than mean imputation when numeric features contain outliers.",
				],
				terminology: [
					{
						term: "Right skew",
						meaning:
							"A distribution with a long tail of unusually large positive values pulling the mean above the median.",
					},
				],
				commonMisconceptions: [
					"Assuming a single average accurately describes a heavily skewed metric.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-skew-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					scenario:
						"You are imputing missing values in a `transaction_amount` feature where 98% of values are between $5 and $80, while 2% exceed $25,000.",
					prompt:
						"Which univariate imputation statistic is more resistant to those extreme values?",
					options: [
						{ id: "a", label: "Median" },
						{ id: "b", label: "Arithmetic mean" },
						{ id: "c", label: "Maximum value" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"The median depends on rank order rather than magnitude, so extreme right-tail outliers do not distort the imputed fill value.",
					requiredConcepts: ["median robustness to outliers"],
					conceptCriteria: [{ label: "Median", signals: ["median"] }],
					commonMisconceptions: [],
					hint: "Which measure stays nearly unchanged if the largest transaction jumps from $25,000 to $250,000?",
					workedExample:
						"In `[10, 12, 15, 18, 25000]`, the mean is 5011 while the median remains 15.",
					retryVariant: {
						prompt:
							"In a strongly right-skewed distribution of delivery times, how does the mean typically compare to the median?",
						options: [
							{ id: "a", label: "Mean is greater than the median" },
							{ id: "b", label: "Mean is less than the median" },
							{ id: "c", label: "Mean and median are always identical" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Large positive tail values pull the mean upward above the median.",
						requiredConcepts: ["mean > median in right skew"],
						conceptCriteria: [
							{ label: "Mean > median", signals: ["greater", "mean"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-stratified-sampling",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-statistics",
		skillName: "Statistics",
		chapterId: "ml-ch-distributions",
		chapterTitle: "Distributions & Sampling",
		conceptId: "ml-c-stratified-sampling",
		conceptName: "Stratified Sampling",
		missionType: "standard",
		difficulty: "beginner",
		title: "Stratified sampling",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Preserve minority class ratios across train, validation, and test splits so evaluation metrics remain comparable.",
			workplaceContext:
				"Only 1.2% of transactions are fraudulent. A random split accidentally puts almost all fraud cases in training, leaving too few positives in test to estimate recall reliably.",
			expectedOutcome:
				"Apply stratified splitting when target classes are imbalanced.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "scikit-learn 1.6",
			discoverStage: {
				definition:
					"Stratified sampling partitions data so every split maintains the same target class proportions as the original dataset.",
				keyPrinciples: [
					"Pass `stratify=y` to `train_test_split` or use `StratifiedKFold` for imbalanced classification.",
					"Stratification reduces metric variance across folds.",
					"For time-ordered events, respect chronological ordering instead of random stratified shuffles.",
				],
				terminology: [
					{
						term: "Stratum",
						meaning:
							"A homogeneous subgroup (such as each target class) sampled proportionally across splits.",
					},
				],
				codeExample: {
					language: "python",
					content:
						"X_train, X_test, y_train, y_test = train_test_split(\n    X, y, test_size=0.2, stratify=y, random_state=42\n)",
				},
				commonMisconceptions: [
					"Assuming random splitting always yields identical class ratios on small or imbalanced datasets.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-strat-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					prompt:
						"Why is `StratifiedKFold` preferred over plain `KFold` for a binary classifier with 2% positive examples?",
					options: [
						{
							id: "a",
							label:
								"Each fold keeps the ~2% positive class proportion, preventing folds with too few or zero positive examples",
						},
						{
							id: "b",
							label: "It oversamples positive rows until classes are 50/50",
						},
						{
							id: "c",
							label: "It removes outliers automatically before training",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"`StratifiedKFold` maintains consistent class ratios in every fold without fabricating synthetic rows, producing stable validation estimates.",
					requiredConcepts: ["preserves class proportions across folds"],
					conceptCriteria: [
						{
							label: "Class proportions preserved",
							signals: ["proportion", "fold"],
						},
					],
					commonMisconceptions: [
						"Confusing stratification with SMOTE oversampling.",
					],
					hint: "Stratification changes *how rows are assigned to folds*, not the total number of rows.",
					workedExample:
						"With 100 positives in 5,000 rows, 5-fold StratifiedKFold places exactly 20 positives in every validation fold.",
					retryVariant: {
						prompt:
							"Which parameter ensures `train_test_split(X, y, test_size=0.2)` preserves target class proportions?",
						options: [
							{ id: "a", label: "`stratify=y`" },
							{ id: "b", label: "`shuffle=False`" },
							{ id: "c", label: "`balance=True`" },
						],
						correctOptionId: "a",
						referenceAnswer: "`stratify=y` enforces proportional class splits.",
						requiredConcepts: ["stratify=y"],
						conceptCriteria: [{ label: "stratify=y", signals: ["stratify"] }],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-cp-distributions",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-statistics",
		skillName: "Statistics",
		chapterId: "ml-ch-distributions",
		chapterTitle: "Distributions & Sampling",
		conceptId: "ml-c-stratified-sampling",
		conceptName: "Distributions & Sampling Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Distributions & Sampling Checkpoint",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Verify independent understanding of skewed distributions and stratified sampling.",
			workplaceContext:
				"You are reviewing an experiment design for a rare-event fraud model with skewed transaction amounts.",
			expectedOutcome:
				"Pass independently to record Mastery evidence for Distributions & Sampling.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Applied Statistics",
			discoverStage: {
				definition:
					"This Chapter Checkpoint verifies robust summary statistics under skew and stratified splitting for imbalanced labels.",
				keyPrinciples: [
					"Medians and percentiles resist extreme outliers better than arithmetic means.",
					"Stratified splits keep minority class proportions stable across train and validation.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-cp-dist-c1",
					challengeType: "reasoning",
					responseMode: "text",
					prompt:
						"Explain why you would use stratified splitting AND median imputation when preparing a heavily right-skewed fraud dataset with 1% positive labels.",
					placeholder:
						"Explain both the sampling benefit and the outlier benefit...",
					minWords: 16,
					referenceAnswer:
						"Stratified splitting preserves the 1% fraud proportion in both training and evaluation splits so recall and precision estimates remain reliable. Median imputation resists extreme high-value transaction outliers that would otherwise distort the arithmetic mean.",
					requiredConcepts: [
						"Stratified splitting preserves minority class ratio",
						"Median resists extreme outliers in skewed features",
					],
					conceptCriteria: [
						{
							label: "Stratified class balance",
							signals: ["stratif", "proportion", "ratio", "imbalance", "1%"],
						},
						{
							label: "Median outlier resistance",
							signals: ["median", "outlier", "skew", "mean"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"What goes wrong if you use an unstratified random split and mean imputation on a small imbalanced dataset with outliers?",
						referenceAnswer:
							"An unstratified split can leave too few minority examples in validation, creating noisy metrics, while mean imputation pulls missing values toward extreme outliers.",
						requiredConcepts: [
							"Few minority examples in validation",
							"Mean distorted by outliers",
						],
						conceptCriteria: [
							{
								label: "Minority split risk",
								signals: ["minority", "fold", "split", "class"],
							},
							{
								label: "Mean distortion",
								signals: ["mean", "outlier", "skew"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-cross-validation",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-statistics",
		skillName: "Statistics",
		chapterId: "ml-ch-validation",
		chapterTitle: "Validation & Variance",
		conceptId: "ml-c-cross-validation",
		conceptName: "Cross-validation",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Cross-validation",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Choose the right cross-validation scheme for IID, grouped, and time-ordered datasets to get trustworthy generalization estimates.",
			workplaceContext:
				"A medical imaging model has multiple scans per patient. Standard random K-Fold reports 96% accuracy because the same patient appears in both train and validation folds.",
			expectedOutcome:
				"Distinguish StratifiedKFold, GroupKFold, and TimeSeriesSplit based on data dependencies.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "scikit-learn 1.6",
			discoverStage: {
				definition:
					"Cross-validation estimates out-of-sample performance across multiple train/validation partitions while matching how unseen production data will arrive.",
				keyPrinciples: [
					"Use `GroupKFold` when multiple rows belong to the same entity (patient, user, store) so an entity never spans train and validation.",
					"Use `TimeSeriesSplit` for forecasting or temporal events so future observations never train a model evaluated on the past.",
					"Keep a final held-out test set untouched during cross-validation hyperparameter tuning.",
				],
				terminology: [
					{
						term: "Group leakage",
						meaning:
							"Evaluating a model on unseen rows from the same user or entity it already memorized during training.",
					},
				],
				commonMisconceptions: [
					"Thinking random 5-fold cross-validation works reliably on every dataset regardless of grouping or time order.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-cv-c1",
					challengeType: "scenario_based",
					responseMode: "single_choice",
					scenario:
						"Your dataset contains 50,000 support tickets across 4,000 repeat customers, and the model must generalize to brand-new customers.",
					prompt:
						"Which cross-validation strategy prevents customer leakage between folds?",
					options: [
						{ id: "a", label: "`GroupKFold` grouped by `customer_id`" },
						{ id: "b", label: "Standard shuffled `KFold`" },
						{ id: "c", label: "Leave-one-row-out cross-validation" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"`GroupKFold` ensures all tickets from a given `customer_id` stay exclusively in either training or validation for each fold.",
					requiredConcepts: ["GroupKFold prevents entity leakage"],
					conceptCriteria: [
						{ label: "GroupKFold", signals: ["groupkfold", "customer_id"] },
					],
					commonMisconceptions: [],
					hint: "If the same customer appears in both train and validation, the model can memorize customer-specific patterns.",
					workedExample:
						"In medical diagnosis, grouping by `patient_id` ensures validation measures generalization to new patients.",
					retryVariant: {
						prompt:
							"You are forecasting next-week retail demand from 3 years of daily store sales. Which split avoids future-to-past leakage?",
						options: [
							{
								id: "a",
								label: "`TimeSeriesSplit` (expanding chronological windows)",
							},
							{ id: "b", label: "Shuffled `StratifiedKFold`" },
							{ id: "c", label: "Random 80/20 split" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"`TimeSeriesSplit` always trains on earlier dates and validates on subsequent dates.",
						requiredConcepts: ["TimeSeriesSplit for temporal data"],
						conceptCriteria: [
							{
								label: "TimeSeriesSplit",
								signals: ["timeseries", "chronological"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ═══════════════════════════════════════════════════════════════════════════
	// SKILL 3: Model Evaluation (4 Chapters — mirrors Reference Images 1, 2, 3, 4!)
	// ═══════════════════════════════════════════════════════════════════════════

	// ── Chapter 01: Evaluation basics (3 missions + checkpoint) ──
	{
		id: "ml-m-splits",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-eval-basics",
		chapterTitle: "Evaluation basics",
		conceptId: "ml-c-splits",
		conceptName: "Train, validation & test splits",
		missionType: "standard",
		difficulty: "beginner",
		title: "Train, validation & test splits",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 6,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 40,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Separate training, validation, and final test sets so hyperparameter tuning never biases your final performance report.",
			workplaceContext:
				"An engineer runs 40 hyperparameter experiments directly against the test set and reports the best test score to stakeholders.",
			expectedOutcome:
				"Explain why repeated test-set selection causes optimistic bias and how a dedicated validation set fixes it.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ML Evaluation Fundamentals",
			discoverStage: {
				definition:
					"A three-way split assigns distinct roles: training fits parameters, validation guides model and hyperparameter choices, and test provides a single unbiased final estimate.",
				keyPrinciples: [
					"Using the test set to pick hyperparameters turns it into a validation set and inflates reported accuracy.",
					"Lock the test split before experimenting and inspect it only once after model selection is complete.",
				],
				terminology: [
					{
						term: "Selection bias",
						meaning:
							"Optimistic metric inflation from choosing the model that happened to score highest on a reused evaluation set.",
					},
				],
				commonMisconceptions: [
					"Thinking test-set leakage only happens when test rows enter `model.fit()`.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-splits-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					prompt:
						"Why should hyperparameters be tuned on a validation set (or cross-validation) rather than directly on the final test set?",
					options: [
						{
							id: "a",
							label:
								"Repeatedly selecting the best model on the test set leaks selection decisions and makes the final test score overly optimistic",
						},
						{
							id: "b",
							label:
								"Test sets cannot be scored by scikit-learn metric functions",
						},
						{
							id: "c",
							label:
								"Validation sets always contain more rows than training sets",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"Repeated model selection against the test set overfits decisions to test-set noise, destroying its value as an unbiased final benchmark.",
					requiredConcepts: ["prevent optimistic selection bias"],
					conceptCriteria: [
						{
							label: "Avoid test-set overfitting",
							signals: ["optimistic", "selection", "overfit"],
						},
					],
					commonMisconceptions: [],
					hint: "If you try 100 configurations and report the best score on the test set, does that score still reflect unseen data?",
					workedExample:
						"Tune learning rate and tree depth on validation folds; evaluate the single chosen model once on the held-out test split.",
					retryVariant: {
						prompt:
							"What is the primary purpose of the final held-out test set?",
						options: [
							{
								id: "a",
								label:
									"Provide an unbiased estimate of generalization after model selection is finished",
							},
							{ id: "b", label: "Tune regularization penalties" },
							{ id: "c", label: "Fit feature scalers" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"The test set estimates true unseen performance only when kept untouched during training and tuning.",
						requiredConcepts: ["unbiased final generalization estimate"],
						conceptCriteria: [
							{
								label: "Unbiased estimate",
								signals: ["unbiased", "generalization"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-baselines",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-eval-basics",
		chapterTitle: "Evaluation basics",
		conceptId: "ml-c-baselines",
		conceptName: "Baseline benchmarks",
		missionType: "standard",
		difficulty: "beginner",
		title: "Baseline benchmarks",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 6,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 40,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Build a fast, transparent baseline before tuning complex models so every iteration proves real incremental gain.",
			workplaceContext:
				"A deep neural network achieves 82% accuracy after two weeks of tuning, until someone checks a simple majority-class baseline and sees it already gets 81%.",
			expectedOutcome:
				"Establish dummy and simple linear baselines to contextualize model gains.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ML Evaluation Fundamentals",
			discoverStage: {
				definition:
					"A baseline is a minimal reference predictor (such as predicting the majority class, mean target, or a simple regularized linear model) that anchors what 'good' actually means.",
				keyPrinciples: [
					"Always build and score a trivial baseline (`DummyClassifier` / `DummyRegressor`) plus a simple interpretable model first.",
					"A model is only worth added complexity and latency if it meaningfully beats the baseline on the target metric.",
				],
				terminology: [
					{
						term: "Majority-class baseline",
						meaning:
							"A trivial classifier that always predicts the most frequent training label.",
					},
				],
				commonMisconceptions: [
					"Treating raw accuracy like 85% as strong without checking the class prior.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-base-c1",
					challengeType: "reasoning",
					responseMode: "single_choice",
					prompt:
						"Why should you score a simple `DummyClassifier` or logistic regression baseline before training a gradient-boosted ensemble?",
					options: [
						{
							id: "a",
							label:
								"To verify the evaluation pipeline end-to-end and prove that more complex models deliver genuine lift",
						},
						{
							id: "b",
							label:
								"Because gradient boosting requires a dummy classifier as an input feature",
						},
						{
							id: "c",
							label: "To reduce the size of the test dataset",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"Simple baselines catch pipeline bugs early and establish the minimum bar that complex models must beat.",
					requiredConcepts: ["verify pipeline", "measure real lift"],
					conceptCriteria: [
						{
							label: "Baseline lift benchmark",
							signals: ["pipeline", "lift", "complex"],
						},
					],
					commonMisconceptions: [],
					hint: "Without a floor benchmark, how do you know whether 82% is impressive or trivial?",
					workedExample:
						"Comparing a 200ms neural net against a 1ms logistic regression shows whether the accuracy gain justifies serving cost.",
					retryVariant: {
						prompt:
							"If 92% of emails are non-spam, what accuracy does a trivial classifier that always predicts 'non-spam' achieve?",
						options: [
							{ id: "a", label: "92%" },
							{ id: "b", label: "50%" },
							{ id: "c", label: "8%" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Predicting the majority class on every row yields 92% accuracy while catching 0% of spam.",
						requiredConcepts: ["92% majority baseline"],
						conceptCriteria: [{ label: "92%", signals: ["92"] }],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-error-slices",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-eval-basics",
		chapterTitle: "Evaluation basics",
		conceptId: "ml-c-error-slices",
		conceptName: "Slice-level error analysis",
		missionType: "standard",
		difficulty: "beginner",
		title: "Slice-level error analysis",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Inspect model failures across critical user cohorts rather than trusting a single aggregate metric.",
			workplaceContext:
				"A speech classifier hits 93% overall accuracy, yet fails on 38% of requests from mobile microphones with background noise.",
			expectedOutcome:
				"Identify high-impact error slices to guide targeted data collection and feature fixes.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ML Evaluation Fundamentals",
			discoverStage: {
				definition:
					"Slice-level error analysis disaggregates evaluation metrics across meaningful subsets (device type, geography, new users, rare classes) to expose hidden regressions.",
				keyPrinciples: [
					"High global metrics can mask severe failures on smaller, business-critical cohorts.",
					"Inspecting actual misclassified examples often reveals label noise or missing features faster than blind hyperparameter sweeps.",
				],
				terminology: [
					{
						term: "Error slice",
						meaning:
							"A specific data cohort where model performance diverges significantly from the global average.",
					},
				],
				commonMisconceptions: [
					"Assuming tuning hyperparameters alone fixes systematic errors on under-represented slices.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-slice-c1",
					challengeType: "scenario_based",
					responseMode: "single_choice",
					prompt:
						"Your checkout fraud classifier averages 0.91 F1 overall, but you suspect failures cluster on international cards. What is the most direct next step?",
					options: [
						{
							id: "a",
							label:
								"Compute precision/recall separately on the international-card validation slice and inspect top false negatives",
						},
						{
							id: "b",
							label:
								"Retrain with 10x more trees without checking slice metrics",
						},
						{
							id: "c",
							label: "Drop international transactions from the test set",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"Evaluating the specific cohort and examining its errors exposes whether missing features, calibration drift, or insufficient data cause the gap.",
					requiredConcepts: ["disaggregate metrics by slice"],
					conceptCriteria: [
						{
							label: "Slice evaluation",
							signals: ["slice", "false negatives"],
						},
					],
					commonMisconceptions: [],
					hint: "Diagnose where and why errors occur before changing the model architecture.",
					workedExample:
						"Breaking down recall by `card_region` immediately isolates whether domestic vs international patterns diverge.",
					retryVariant: {
						prompt:
							"Why can an overall metric of 94% hide a production blocker?",
						options: [
							{
								id: "a",
								label:
									"A small high-value user slice can still suffer severe error rates masked by the majority",
							},
							{
								id: "b",
								label: "Percentages above 90% are mathematically invalid",
							},
							{ id: "c", label: "Aggregate metrics ignore true positives" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Large easy cohorts dominate global averages and conceal localized failure modes.",
						requiredConcepts: ["global averages mask slice failures"],
						conceptCriteria: [
							{ label: "Masked slice failure", signals: ["slice", "masked"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-cp-eval-basics",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-eval-basics",
		chapterTitle: "Evaluation basics",
		conceptId: "ml-c-splits",
		conceptName: "Evaluation basics Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Evaluation basics Checkpoint",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 4,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Confirm independent mastery of clean dataset splits, baseline benchmarking, and slice-level error analysis.",
			workplaceContext:
				"You are signing off on an evaluation plan before a model release review.",
			expectedOutcome:
				"Pass independently to complete Evaluation basics and record Mastery evidence.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ML Evaluation Fundamentals",
			discoverStage: {
				definition:
					"This Chapter Checkpoint assesses unbiased train/validation/test separation, baseline comparisons, and slice-level diagnostics.",
				keyPrinciples: [
					"Tune on validation; touch the final test set once.",
					"Compare every model against a simple baseline.",
					"Disaggregate metrics by key slices to catch hidden regressions.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-cp-eb-c1",
					challengeType: "conceptual",
					responseMode: "multiple_choice",
					prompt:
						"Which evaluation practices protect against misleading offline performance reports?",
					options: [
						{
							id: "a",
							label:
								"Keep the final test set untouched during hyperparameter tuning",
						},
						{
							id: "b",
							label: "Benchmark complex models against a simple baseline",
						},
						{
							id: "c",
							label:
								"Check performance on critical user slices in addition to global averages",
						},
						{
							id: "d",
							label:
								"Pick the model checkpoint with the highest score on the test set",
						},
					],
					correctOptionIds: ["a", "b", "c"],
					referenceAnswer:
						"Isolating the test set, benchmarking against baselines, and inspecting slice metrics keep offline evaluation trustworthy. Selecting checkpoints on the test set leaks selection bias.",
					requiredConcepts: [
						"Untouched test set",
						"Baseline benchmarking",
						"Slice-level error analysis",
					],
					conceptCriteria: [
						{
							label: "Sound evaluation practices",
							signals: ["test", "baseline", "slice"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Select every practice that improves evaluation reliability before deploying an ML model.",
						options: [
							{
								id: "a",
								label:
									"Evaluating on validation folds during feature selection",
							},
							{ id: "b", label: "Auditing errors on minority cohorts" },
							{ id: "c", label: "Dropping hard examples from the test split" },
							{
								id: "d",
								label: "Recording a simple majority or linear baseline",
							},
						],
						correctOptionIds: ["a", "b", "d"],
						referenceAnswer:
							"Validation-based tuning, cohort error audits, and baselines maintain rigor; removing hard test rows fabricates inflated scores.",
						requiredConcepts: ["validation tuning", "cohort audit", "baseline"],
						conceptCriteria: [
							{
								label: "Reliable evaluation",
								signals: ["validation", "cohort", "baseline"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Chapter 02: Classification metrics (4 missions + checkpoint — Reference Images 1 & 4!) ──
	{
		id: "ml-m-confusion-matrix",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-classification-metrics",
		chapterTitle: "Classification metrics",
		conceptId: "ml-c-confusion-matrix",
		conceptName: "Confusion matrix",
		missionType: "standard",
		difficulty: "beginner",
		title: "Confusion matrix",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Read a binary confusion matrix accurately to distinguish true positives, false positives, false negatives, and true negatives.",
			workplaceContext:
				"Your fraud classifier's dashboard reports 120 alerts this morning. Product ops needs to know how many were real fraud versus legitimate customers blocked by mistake.",
			expectedOutcome:
				"Map every prediction outcome onto the four confusion matrix cells and relate each error type to business cost.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Classification Evaluation",
			discoverStage: {
				definition:
					"A confusion matrix cross-tabulates actual labels against predicted labels, splitting outcomes into True Positives (TP), False Positives (FP), False Negatives (FN), and True Negatives (TN).",
				keyPrinciples: [
					"False Positive (Type I error): predicted positive, actually negative (e.g., legitimate email sent to spam).",
					"False Negative (Type II error): predicted negative, actually positive (e.g., missed fraud or missed disease).",
					"Almost every binary classification metric (accuracy, precision, recall, F1) is derived directly from TP, FP, FN, and TN.",
				],
				terminology: [
					{
						term: "False Positive (FP)",
						meaning: "A negative case mistakenly flagged as positive.",
					},
					{
						term: "False Negative (FN)",
						meaning: "An actual positive case that the model failed to detect.",
					},
				],
				codeExample: {
					language: "python",
					content:
						"from sklearn.metrics import confusion_matrix\n\ntn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()\nprint(f'TP={tp}, FP={fp}, FN={fn}, TN={tn}')",
				},
				commonMisconceptions: [
					"Swapping False Positives and False Negatives when reading rows vs columns.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-cm-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					scenario:
						"A medical screening model predicts 'healthy' (negative) for a patient who actually has the condition (positive).",
					prompt: "Which confusion matrix cell does this outcome belong to?",
					options: [
						{ id: "a", label: "False Negative (FN)" },
						{ id: "b", label: "False Positive (FP)" },
						{ id: "c", label: "True Negative (TN)" },
						{ id: "d", label: "True Positive (TP)" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"The model predicted negative, and that prediction was wrong (false), making it a False Negative (FN).",
					requiredConcepts: ["False Negative definition"],
					conceptCriteria: [
						{ label: "False Negative", signals: ["false negative", "fn"] },
					],
					commonMisconceptions: [],
					hint: "The second word (Positive/Negative) is what the model *predicted*; the first word (True/False) is whether it was right.",
					workedExample:
						"Predicted spam (Positive), actually safe (wrong -> False) = False Positive.",
					retryVariant: {
						prompt:
							"A spam filter flags an important invoice from a client as spam. What type of error is this?",
						options: [
							{ id: "a", label: "False Positive (FP)" },
							{ id: "b", label: "False Negative (FN)" },
							{ id: "c", label: "True Positive (TP)" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Flagging a legitimate email as positive (spam) is a False Positive.",
						requiredConcepts: ["False Positive"],
						conceptCriteria: [
							{ label: "False Positive", signals: ["false positive", "fp"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-accuracy",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-classification-metrics",
		chapterTitle: "Classification metrics",
		conceptId: "ml-c-accuracy",
		conceptName: "Accuracy",
		missionType: "standard",
		difficulty: "beginner",
		title: "Accuracy",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 6,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Know when accuracy is informative and when skewed class ratios make high accuracy completely misleading.",
			workplaceContext:
				"A teammate celebrates 99.2% accuracy on a rare payment-fraud dataset where only 0.8% of transactions are fraudulent.",
			expectedOutcome:
				"Compute accuracy from a confusion matrix and recognize the accuracy paradox on imbalanced classes.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Classification Evaluation",
			discoverStage: {
				definition:
					"Accuracy is the fraction of all predictions that are correct: `(TP + TN) / (TP + FP + FN + TN)`.",
				keyPrinciples: [
					"Accuracy works well when classes are roughly balanced and false positives and false negatives carry similar costs.",
					"On highly imbalanced datasets, predicting the majority class every time can yield >99% accuracy while detecting zero positive cases.",
				],
				terminology: [
					{
						term: "Accuracy paradox",
						meaning:
							"Achieving very high accuracy with a useless model that simply predicts the dominant class.",
					},
				],
				commonMisconceptions: [
					"Using accuracy as the primary model-selection metric on rare-event classification.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-acc-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					scenario:
						"In 10,000 card payments, 50 are fraudulent. Model A flags 0 payments as fraud and gets 99.5% accuracy.",
					prompt:
						"Why is accuracy an unsuitable primary metric for evaluating Model A?",
					options: [
						{
							id: "a",
							label:
								"Accuracy is dominated by True Negatives and hides the fact that Model A catches 0% of actual fraud",
						},
						{
							id: "b",
							label: "Accuracy cannot be computed when TP is zero",
						},
						{
							id: "c",
							label: "Accuracy only works for regression tasks",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"Because 99.5% of rows are negative, True Negatives overwhelm the ratio even though the model completely fails on the minority fraud class.",
					requiredConcepts: ["accuracy hides minority failure"],
					conceptCriteria: [
						{
							label: "True Negatives dominate",
							signals: ["true negatives", "0%", "fraud"],
						},
					],
					commonMisconceptions: [],
					hint: "Check how many of the 50 actual fraud cases Model A caught.",
					workedExample:
						"With TP=0, FP=0, FN=50, TN=9950: Accuracy is 9950/10000 = 99.5%, yet Recall is 0%.",
					retryVariant: {
						prompt:
							"When is classification accuracy most appropriate as a headline metric?",
						options: [
							{
								id: "a",
								label:
									"Classes are balanced and false positives and false negatives have comparable cost",
							},
							{
								id: "b",
								label: "Only 0.5% of examples belong to the positive class",
							},
							{
								id: "c",
								label:
									"Missing a positive case is 100x costlier than a false alarm",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"Accuracy aligns with performance when class priors are balanced and error costs are symmetric.",
						requiredConcepts: ["balanced classes and symmetric cost"],
						conceptCriteria: [
							{ label: "Balanced & symmetric", signals: ["balanced", "cost"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-precision-recall",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-classification-metrics",
		chapterTitle: "Classification metrics",
		conceptId: "ml-c-precision-recall",
		conceptName: "Precision and recall",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Precision and recall",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 30,
		restrictsAssistanceDuringAttempt: false,
		content: {
			briefHeadline: "Can you trust a spam filter?",
			missionBrief:
				"A new filter catches more spam, but some important emails end up in the spam folder. How can you measure both mistakes?",
			workplaceContext:
				"A new filter catches more spam, but some important emails end up in the spam folder. How can you measure both mistakes?",
			expectedOutcome:
				"Compute precision and recall from counts and choose threshold adjustments that align with domain error costs.",
			learningOutcomes: [
				"Calculate precision and recall from a set of predictions.",
				"Choose the right metric for a real-world trade-off.",
			],
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Classification Evaluation",
			discoverStage: {
				definition:
					"Precision measures how many predicted positives are truly positive (`TP / (TP + FP)`), while Recall measures how many actual positives the model successfully caught (`TP / (TP + FN)`).",
				conceptCards: [
					{
						title: "Precision",
						summary:
							"Of the emails flagged as spam, how many were actually spam?",
						formulaOrSyntax: "True positives / All flagged emails",
					},
					{
						title: "Recall",
						summary: "Of all the spam emails, how many did the filter catch?",
						formulaOrSyntax: "True positives / All spam emails",
					},
				],
				workedExample: {
					scenario:
						"A filter flags 20 emails. Of those, 15 are spam. There are 25 spam emails in total.",
					highlights: ["Precision = 15 / 20 = 75%", "Recall = 15 / 25 = 60%"],
				},
				keyPrinciples: [
					"Precision penalizes False Positives — prioritize precision when false alarms annoy users or block legitimate actions (e.g., spam filters, auto-blocking accounts).",
					"Recall penalizes False Negatives — prioritize recall when missing a positive is dangerous or costly (e.g., disease screening, severe fraud detection).",
					"Raising the classification threshold generally increases precision and lowers recall; lowering it increases recall and lowers precision.",
				],
				terminology: [
					{
						term: "Precision",
						meaning:
							"Positive predictive value: `TP / (TP + FP)`. Answers: 'Of everything flagged positive, what fraction was actually positive?'",
					},
					{
						term: "Recall",
						meaning:
							"Sensitivity / True Positive Rate: `TP / (TP + FN)`. Answers: 'Of all actual positives, what fraction did we catch?'",
					},
				],
				codeExample: {
					language: "python",
					content:
						"precision = tp / (tp + fp)  # purity of positive flags\nrecall = tp / (tp + fn)     # coverage of actual positives",
				},
				commonMisconceptions: [
					"Using total actual positives (`TP + FN`) in the denominator of precision instead of total predicted positives (`TP + FP`).",
					"Assuming you can raise both precision and recall indefinitely just by moving the probability threshold.",
				],
				whenUsed:
					"Whenever positive and negative errors have asymmetric business impact or skewed class frequencies.",
				interviewAngle:
					"Expect quick mental math on a confusion matrix followed by: 'What happens to precision and recall if we move the threshold from 0.5 to 0.8?'",
				recommendedResources: [
					{
						title: "scikit-learn — Precision-Recall Guide",
						url: "https://scikit-learn.org/stable/auto_examples/model_selection/plot_precision_recall.html",
					},
				],
			},
			challenges: [
				{
					id: "ml-m-pr-c1",
					shortTitle: "Calculate precision",
					challengeType: "conceptual",
					responseMode: "single_choice",
					scenario:
						"A spam filter flagged 50 emails as spam. Of those, 40 were actually spam.",
					prompt: "What is the precision of this filter?",
					options: [
						{ id: "a", label: "20%" },
						{ id: "b", label: "40%" },
						{ id: "c", label: "80%" },
						{ id: "d", label: "90%" },
					],
					correctOptionId: "c",
					keyFormula: "Precision = 40 / 50 = 80%",
					takeawayTip:
						"To calculate recall, you'd need the total number of actual spam emails.",
					referenceAnswer:
						"You used all 50 flagged emails as the denominator. Of those, 40 were true positives.",
					requiredConcepts: ["Precision = TP / (TP + FP)", "40 / 50 = 80%"],
					conceptCriteria: [
						{ label: "80% precision (40/50)", signals: ["80%", "40", "50"] },
					],
					commonMisconceptions: [
						"Dividing false positives (10) by 50 and reporting 20%.",
					],
					hint: "Precision divides true positives (correctly flagged spam) by *all* emails the filter flagged as spam.",
					workedExample:
						"If an alert system flags 25 transactions and 20 are truly fraudulent, precision = 20 / 25 = 80%.",
					simplerPractice: {
						prompt:
							"In the precision formula `TP / (TP + FP)`, what does the denominator `TP + FP` represent?",
						options: [
							{
								id: "a",
								label: "All items predicted as positive by the model",
							},
							{
								id: "b",
								label: "All items that are actually positive in ground truth",
							},
						],
						correctOptionId: "a",
						explanation:
							"`TP + FP` is the total number of positive predictions the model made.",
					},
					retryVariant: {
						scenario:
							"A phishing detector flagged 80 messages as phishing. Of those, 60 were actually phishing.",
						prompt: "What is the precision of this detector?",
						options: [
							{ id: "a", label: "25%" },
							{ id: "b", label: "60%" },
							{ id: "c", label: "75%" },
							{ id: "d", label: "80%" },
						],
						correctOptionId: "c",
						referenceAnswer: "Precision = 60 / 80 = 0.75 (75%).",
						requiredConcepts: ["Precision = 60 / 80 = 75%"],
						conceptCriteria: [{ label: "75% precision", signals: ["75%"] }],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "ml-m-pr-c2",
					shortTitle: "Recall & threshold trade-offs",
					challengeType: "scenario_based",
					responseMode: "multiple_choice",
					scenario:
						"Your team raises a binary classifier's decision threshold from 0.50 to 0.85 so it only flags high-confidence predictions.",
					prompt:
						"Which effects typically happen when you raise the decision threshold from 0.50 to 0.85?",
					options: [
						{ id: "a", label: "False positives tend to decrease" },
						{ id: "b", label: "Precision typically increases" },
						{
							id: "c",
							label:
								"Recall typically decreases as more borderline positives are missed",
						},
						{
							id: "d",
							label: "Both precision and recall are guaranteed to reach 100%",
						},
					],
					correctOptionIds: ["a", "b", "c"],
					keyFormula: "Higher threshold → ↑ Precision, ↓ Recall",
					takeawayTip:
						"When you need one metric that balances both precision and recall, use the F1 score.",
					referenceAnswer:
						"A stricter threshold flags fewer cases overall, reducing false positives and typically raising precision while increasing false negatives and lowering recall.",
					requiredConcepts: [
						"Fewer false positives",
						"Higher precision",
						"Lower recall",
					],
					conceptCriteria: [
						{
							label: "Threshold precision-recall trade-off",
							signals: ["false positives", "precision", "recall"],
						},
					],
					commonMisconceptions: [
						"Thinking a stricter threshold improves recall too.",
					],
					hint: "If the model becomes much pickier about predicting positive, what happens to false alarms versus missed positives?",
					workedExample:
						"Raising the threshold from 0.5 to 0.9 means fewer total alerts: the alerts you do send are more accurate (higher precision), but you miss more borderline positives (lower recall).",
					retryVariant: {
						scenario:
							"A cancer screening team lowers the classifier's decision threshold from 0.50 to 0.20.",
						prompt:
							"Which effects typically follow from lowering the decision threshold?",
						options: [
							{
								id: "a",
								label: "Recall increases as more true positives are caught",
							},
							{ id: "b", label: "False positives tend to increase" },
							{ id: "c", label: "Precision typically decreases" },
							{ id: "d", label: "False negatives strictly increase" },
						],
						correctOptionIds: ["a", "b", "c"],
						referenceAnswer:
							"Lowering the threshold flags more cases as positive, catching more actual positives (higher recall) at the cost of more false alarms (lower precision).",
						requiredConcepts: [
							"higher recall",
							"more false positives",
							"lower precision",
						],
						conceptCriteria: [
							{
								label: "Lower threshold trade-off",
								signals: ["recall", "false positives", "precision"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},
	{
		id: "ml-m-f1-score",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-classification-metrics",
		chapterTitle: "Classification metrics",
		conceptId: "ml-c-f1-score",
		conceptName: "F1 score",
		missionType: "standard",
		difficulty: "intermediate",
		title: "F1 score",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 4,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Combine precision and recall with the harmonic mean and explain why F1 punishes extreme imbalances between the two.",
			workplaceContext:
				"A model achieves 100% recall and 2% precision by flagging every transaction. Someone suggests using the arithmetic average (51%) to rank models.",
			expectedOutcome:
				"Explain why F1 uses the harmonic mean and when to prefer F-beta over F1.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Classification Evaluation",
			discoverStage: {
				definition:
					"The F1 score is the harmonic mean of precision and recall: `2 * (Precision * Recall) / (Precision + Recall)`.",
				keyPrinciples: [
					"Unlike the arithmetic mean, the harmonic mean drops sharply whenever either precision or recall is very low.",
					"F1 weights precision and recall equally; use F-beta (`beta > 1` for recall priority, `beta < 1` for precision priority) when costs are unequal.",
				],
				terminology: [
					{
						term: "Harmonic mean",
						meaning:
							"An average heavily pulled toward the smaller of two numbers, preventing a high score on one metric from hiding collapse on the other.",
					},
				],
				codeExample: {
					language: "python",
					content:
						"f1 = 2 * (precision * recall) / (precision + recall + 1e-12)",
				},
				commonMisconceptions: [
					"Assuming F1 is the simple average `(precision + recall) / 2`.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-f1-c1",
					challengeType: "reasoning",
					responseMode: "text",
					scenario:
						"A classifier predicts positive for every sample, getting 100% recall and 2% precision.",
					prompt:
						"Why does F1 score (~3.9%) diagnose this model far better than the arithmetic mean of precision and recall (51%)?",
					placeholder:
						"Explain how the harmonic mean penalizes extreme precision/recall imbalance...",
					minWords: 15,
					referenceAnswer:
						"F1 uses the harmonic mean (`2 * P * R / (P + R)`), which heavily penalizes extreme imbalance between precision and recall. A degenerate model with 100% recall and 2% precision gets ~3.9% F1 instead of an inflated 51% arithmetic average, forcing both metrics to be strong.",
					requiredConcepts: [
						"Harmonic mean penalizes low precision or recall",
						"Both precision and recall must be high for high F1",
					],
					conceptCriteria: [
						{
							label: "Harmonic mean penalty",
							signals: ["harmonic", "penalize", "pull", "smaller", "low"],
						},
						{
							label: "Requires both precision and recall",
							signals: ["both", "balance", "precision", "recall"],
						},
					],
					commonMisconceptions: [],
					hint: "Compare what happens to `2 * P * R / (P + R)` vs `(P + R) / 2` when `P` approaches 0.",
					workedExample:
						"When P = 0.02 and R = 1.0, arithmetic mean is 0.51 (looks mediocre), while harmonic mean is `2 * 0.02 / 1.02 ≈ 0.039` (clearly broken).",
					retryVariant: {
						prompt:
							"When would you choose F2 score (`beta = 2`) over F1 score for evaluating a classifier?",
						referenceAnswer:
							"Choose F2 when recall is more important than precision—such as medical screening or safety alerts—because `beta > 1` gives greater weight to penalizing false negatives.",
						requiredConcepts: [
							"Recall prioritized over precision",
							"False negatives are costlier",
						],
						conceptCriteria: [
							{
								label: "Recall priority",
								signals: ["recall", "false negative", "miss"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-cp-classification-metrics",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-classification-metrics",
		chapterTitle: "Classification metrics",
		conceptId: "ml-c-precision-recall",
		conceptName: "Classification metrics Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Classification metrics Checkpoint",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 5,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Demonstrate independent mastery of confusion matrices, accuracy limits, precision, recall, and F1 score to unlock Model selection.",
			workplaceContext:
				"You are leading a model review for an imbalanced classification service and must verify metric calculations and trade-offs independently.",
			expectedOutcome:
				"Pass independently to record Mastery evidence and unlock the Model selection chapter.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Classification Evaluation",
			discoverStage: {
				definition:
					"This Chapter Checkpoint tests confusion matrix interpretation, accuracy pitfalls, precision/recall computation, and harmonic-mean F1 reasoning.",
				keyPrinciples: [
					"Precision = TP / (TP + FP); Recall = TP / (TP + FN).",
					"F1 uses the harmonic mean so neither precision nor recall can collapse unnoticed.",
					"Hints and worked examples are restricted during independent checkpoints.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-cp-cls-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					scenario:
						"A fraud detector evaluates 1,000 transactions: TP = 30, FP = 10, FN = 20, TN = 940.",
					prompt: "What are the precision and recall of this detector?",
					options: [
						{ id: "a", label: "Precision = 75%, Recall = 60%" },
						{ id: "b", label: "Precision = 60%, Recall = 75%" },
						{ id: "c", label: "Precision = 97%, Recall = 60%" },
						{ id: "d", label: "Precision = 75%, Recall = 94%" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"Precision = 30 / (30 + 10) = 30/40 = 75%. Recall = 30 / (30 + 20) = 30/50 = 60%.",
					requiredConcepts: ["Precision 75%", "Recall 60%"],
					conceptCriteria: [
						{ label: "75% precision, 60% recall", signals: ["75%", "60%"] },
					],
					commonMisconceptions: [],
					retryVariant: {
						scenario: "A classifier yields TP = 45, FP = 15, FN = 5, TN = 935.",
						prompt: "What are its precision and recall?",
						options: [
							{ id: "a", label: "Precision = 75%, Recall = 90%" },
							{ id: "b", label: "Precision = 90%, Recall = 75%" },
							{ id: "c", label: "Precision = 98%, Recall = 90%" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Precision = 45 / 60 = 75%; Recall = 45 / 50 = 90%.",
						requiredConcepts: ["Precision 75%, Recall 90%"],
						conceptCriteria: [{ label: "75% & 90%", signals: ["75%", "90%"] }],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "ml-cp-cls-c2",
					challengeType: "practical",
					responseMode: "code_response",
					scenario:
						"Implement a safe metric helper that avoids division-by-zero errors when computing precision, recall, and F1 from confusion counts.",
					prompt:
						"Write a Python function `classification_metrics(tp, fp, fn)` that returns a dict with `precision`, `recall`, and `f1` (returning `0.0` safely when a denominator is zero).",
					codeStarter:
						"def classification_metrics(tp: int, fp: int, fn: int) -> dict[str, float]:\n    # Compute precision, recall, and f1 safely\n    pass\n",
					codeLanguage: "python",
					minWords: 10,
					referenceAnswer:
						"Compute `precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0`, `recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0`, and `f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0`.",
					requiredConcepts: [
						"Precision = tp / (tp + fp) with zero guard",
						"Recall = tp / (tp + fn) with zero guard",
						"F1 = 2 * precision * recall / (precision + recall)",
					],
					conceptCriteria: [
						{ label: "Precision formula", signals: ["tp + fp", "precision"] },
						{ label: "Recall formula", signals: ["tp + fn", "recall"] },
						{ label: "Harmonic F1 formula", signals: ["2 *", "2*", "f1"] },
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Write a Python function `f1_from_counts(tp, fp, fn)` that computes precision, recall, and returns the F1 score safely when denominators are zero.",
						referenceAnswer:
							"Guard `tp + fp`, `tp + fn`, and `precision + recall` against zero and return `2 * precision * recall / (precision + recall)`.",
						requiredConcepts: ["precision", "recall", "harmonic f1"],
						conceptCriteria: [
							{ label: "Precision & recall", signals: ["tp + fp", "tp + fn"] },
							{
								label: "F1 calculation",
								signals: ["2 *", "2*", "precision", "recall"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},

	// ── Chapter 03: Regression metrics (3 missions + checkpoint) ──
	{
		id: "ml-m-mae-rmse",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-regression-metrics",
		chapterTitle: "Regression metrics",
		conceptId: "ml-c-mae-rmse",
		conceptName: "MAE vs RMSE",
		missionType: "standard",
		difficulty: "beginner",
		title: "MAE vs RMSE",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			briefHeadline: "How should you weigh big delivery misses?",
			missionBrief:
				"Choose between Mean Absolute Error (MAE) and Root Mean Squared Error (RMSE) depending on how severely large outliers matter.",
			workplaceContext:
				"A delivery-ETA regression model has occasional 90-minute outliers that cause customer cancellations.",
			expectedOutcome:
				"Compare L1 (MAE) vs L2 (RMSE) error weighting on real-world regression problems.",
			learningOutcomes: [
				"Compare how MAE and RMSE penalize large outlier errors.",
				"Diagnose when a wide RMSE–MAE gap signals extreme misses.",
			],
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Regression Evaluation",
			discoverStage: {
				definition:
					"MAE averages absolute residuals (`|y - y_hat|`), treating every unit of error linearly, while RMSE squares residuals before averaging and taking the square root, heavily penalizing large errors.",
				conceptCards: [
					{
						title: "MAE (L1)",
						summary:
							"How far off is a typical prediction in the original target units?",
						formulaOrSyntax: "mean(|y_true - y_pred|)",
					},
					{
						title: "RMSE (L2)",
						summary:
							"How severely do large outlier misses distort prediction error?",
						formulaOrSyntax: "sqrt(mean((y_true - y_pred)^2))",
					},
				],
				workedExample: {
					scenario:
						"Two ETA forecasts both average 5 min MAE: Model A has errors [5, 5], while Model B has errors [0, 10].",
					highlights: [
						"Model A: MAE = 5.0, RMSE = 5.0",
						"Model B: MAE = 5.0, RMSE = 7.07",
					],
				},
				keyPrinciples: [
					"RMSE is always greater than or equal to MAE; a wide gap signals large outlier errors.",
					"Choose RMSE when large misses are disproportionately harmful; choose MAE when outliers are noisy and typical error matters most.",
				],
				terminology: [
					{
						term: "Residual",
						meaning:
							"The difference `y_true - y_pred` for a single prediction.",
					},
				],
				commonMisconceptions: [
					"Thinking MAE and RMSE always rank competing models in the same order.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-reg-c1",
					challengeType: "comparison",
					responseMode: "single_choice",
					prompt:
						"Model A and Model B have the exact same MAE of 5 minutes, but Model B has a much higher RMSE (18 min vs 7 min). What does that tell you?",
					options: [
						{
							id: "a",
							label:
								"Model B makes occasional very large prediction errors compared to Model A",
						},
						{ id: "b", label: "Model B is more accurate on average" },
						{ id: "c", label: "Model A has negative residuals only" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"Squaring errors before averaging amplifies large misses, so a much larger RMSE at equal MAE reveals heavy outlier errors.",
					requiredConcepts: ["RMSE amplifies large errors"],
					conceptCriteria: [
						{
							label: "Large outlier errors",
							signals: ["large", "outlier", "squared"],
						},
					],
					commonMisconceptions: [],
					hint: "What mathematical operation inside RMSE makes a 60-minute error hurt far more than six 10-minute errors?",
					workedExample:
						"Errors `[5, 5]` -> MAE=5, RMSE=5. Errors `[0, 10]` -> MAE=5, RMSE=7.07.",
					retryVariant: {
						prompt:
							"Which regression metric is less distorted by a small number of extreme target outliers?",
						options: [
							{ id: "a", label: "MAE (Mean Absolute Error)" },
							{ id: "b", label: "RMSE (Root Mean Squared Error)" },
							{ id: "c", label: "MSE (Mean Squared Error)" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"MAE penalizes residuals linearly rather than quadratically, making it more robust to extreme outliers.",
						requiredConcepts: ["MAE robustness"],
						conceptCriteria: [{ label: "MAE", signals: ["mae"] }],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-r2-residuals",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-regression-metrics",
		chapterTitle: "Regression metrics",
		conceptId: "ml-c-r2-residuals",
		conceptName: "R-squared & residuals",
		missionType: "standard",
		difficulty: "intermediate",
		title: "R-squared & residual diagnostics",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Interpret R-squared accurately on test splits and use residual checks to spot systematic under- or over-prediction.",
			workplaceContext:
				"A housing price model returns an R-squared of `-0.18` on the test split and a junior analyst assumes the metric library has a bug.",
			expectedOutcome:
				"Explain negative out-of-sample R-squared and check residuals for bias.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Regression Evaluation",
			discoverStage: {
				definition:
					"R-squared (`1 - SS_res / SS_tot`) compares your model's squared error against simply predicting the constant mean target.",
				keyPrinciples: [
					"On unseen test data, R-squared can be negative whenever the model performs worse than predicting the constant mean.",
					"Always inspect residual distributions across predicted ranges to catch systematic bias.",
				],
				terminology: [
					{
						term: "Negative R-squared",
						meaning:
							"Out-of-sample squared error exceeding the variance around the target mean.",
					},
				],
				commonMisconceptions: [
					"Believing R-squared is strictly bounded between 0 and 1 on test data.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-r2-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					prompt: "What does a test-set R-squared of `-0.15` indicate?",
					options: [
						{
							id: "a",
							label:
								"The model's predictions have larger squared error than simply predicting the constant mean of `y_test`",
						},
						{
							id: "b",
							label: "The features have a negative correlation with the target",
						},
						{ id: "c", label: "The metric calculation overflowed" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"When `SS_res > SS_tot`, `1 - SS_res / SS_tot < 0`, meaning the model underperforms a constant mean predictor.",
					requiredConcepts: ["worse than mean baseline"],
					conceptCriteria: [
						{
							label: "Worse than mean baseline",
							signals: ["mean", "squared error"],
						},
					],
					commonMisconceptions: [],
					hint: "Check the formula `1 - SS_res / SS_tot` when your residual error is larger than baseline variance.",
					workedExample:
						"If predicting the mean gives MSE = 100 and your model gives MSE = 115, R² = 1 - 115/100 = -0.15.",
					retryVariant: {
						prompt:
							"What R-squared score does a trivial regressor that always predicts the exact mean of `y_test` achieve?",
						options: [
							{ id: "a", label: "0.0" },
							{ id: "b", label: "0.5" },
							{ id: "c", label: "1.0" },
						],
						correctOptionId: "a",
						referenceAnswer: "`SS_res == SS_tot`, so `1 - 1 = 0.0`.",
						requiredConcepts: ["R2 = 0 for mean predictor"],
						conceptCriteria: [{ label: "0.0", signals: ["0"] }],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-residual-bias",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-regression-metrics",
		chapterTitle: "Regression metrics",
		conceptId: "ml-c-r2-residuals",
		conceptName: "R-squared & residuals",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Spotting residual drift",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 6,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Diagnose systematic under-prediction on high-value items by slicing residuals across prediction buckets.",
			workplaceContext:
				"A demand forecast model has acceptable global MAE, yet stores consistently run out of top-selling SKUs.",
			expectedOutcome:
				"Use signed residual bias (`y_true - y_pred`) to detect directional forecasting errors.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Regression Evaluation",
			discoverStage: {
				definition:
					"Mean signed residual error reveals directional bias (systematic over- or under-prediction) that unsigned metrics like MAE and RMSE hide.",
				keyPrinciples: [
					"MAE and RMSE discard error sign; track mean signed error across target quantiles.",
					"Under-predicting peak demand can cost far more in stockouts than over-predicting slow movers.",
				],
				terminology: [],
				commonMisconceptions: [
					"Relying only on MAE/RMSE without checking whether errors skew positive or negative.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-resb-c1",
					challengeType: "reasoning",
					responseMode: "single_choice",
					prompt:
						"Why can MAE hide systematic under-prediction on high-demand products?",
					options: [
						{
							id: "a",
							label:
								"MAE takes absolute values, discarding whether predictions are consistently too low or too high",
						},
						{ id: "b", label: "MAE ignores the top 10% of products" },
						{ id: "c", label: "MAE only measures classification errors" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"Absolute values remove error direction, so a signed bias check (`mean(y_true - y_pred)`) is needed to catch systematic under-forecasting.",
					requiredConcepts: ["absolute error hides direction"],
					conceptCriteria: [
						{
							label: "Direction discarded",
							signals: ["absolute", "direction", "low"],
						},
					],
					commonMisconceptions: [],
					hint: "Both `+10` and `-10` contribute the same `10` to MAE.",
					workedExample:
						"Residuals `[-8, -7, -9]` and `[+8, -7, +9]` have nearly the same MAE, yet only the first is systematically biased.",
					retryVariant: {
						prompt:
							"If `mean(y_true - y_pred)` is consistently `+25` units on top-selling items, what is the model doing?",
						options: [
							{
								id: "a",
								label: "Systematically under-predicting actual demand",
							},
							{
								id: "b",
								label: "Systematically over-predicting actual demand",
							},
							{ id: "c", label: "Predicting with zero bias" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"`y_true > y_pred` means predictions are consistently lower than actual demand.",
						requiredConcepts: ["under-predicting"],
						conceptCriteria: [
							{ label: "Under-predicting", signals: ["under"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-cp-regression-metrics",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-regression-metrics",
		chapterTitle: "Regression metrics",
		conceptId: "ml-c-mae-rmse",
		conceptName: "Regression metrics Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Regression metrics Checkpoint",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 4,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Demonstrate independent mastery of MAE, RMSE, R-squared, and residual bias analysis.",
			workplaceContext:
				"You are selecting the evaluation suite for a pricing and ETA forecasting system.",
			expectedOutcome:
				"Pass independently to record Mastery evidence for Regression metrics.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Regression Evaluation",
			discoverStage: {
				definition:
					"This Chapter Checkpoint assesses choosing between MAE and RMSE, interpreting out-of-sample R-squared, and diagnosing signed residual bias.",
				keyPrinciples: [
					"RMSE penalizes large errors quadratically; MAE treats errors linearly.",
					"Out-of-sample R-squared is negative when a model is worse than predicting the mean.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-cp-reg-c1",
					challengeType: "conceptual",
					responseMode: "multiple_choice",
					prompt:
						"Which statements about regression evaluation metrics are accurate?",
					options: [
						{
							id: "a",
							label:
								"RMSE penalizes large outlier errors more heavily than MAE",
						},
						{
							id: "b",
							label:
								"Test-set R-squared can be negative if the model underperforms a constant mean baseline",
						},
						{
							id: "c",
							label:
								"Signed residual averages help detect systematic over- or under-prediction",
						},
						{ id: "d", label: "MAE is always larger than RMSE" },
					],
					correctOptionIds: ["a", "b", "c"],
					referenceAnswer:
						"RMSE is always >= MAE and penalizes large errors more heavily; test-set R² can be negative; signed residuals reveal directional bias.",
					requiredConcepts: [
						"RMSE outlier penalty",
						"negative R2",
						"signed bias",
					],
					conceptCriteria: [
						{
							label: "Regression properties",
							signals: ["rmse", "r-squared", "signed"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Select all valid interpretations when evaluating a regression model.",
						options: [
							{
								id: "a",
								label:
									"A large gap between RMSE and MAE points to outlier errors",
							},
							{
								id: "b",
								label: "R² = 0 matches predicting the constant target mean",
							},
							{
								id: "c",
								label:
									"MAE tells you whether predictions are systematically too high",
							},
						],
						correctOptionIds: ["a", "b"],
						referenceAnswer:
							"RMSE >> MAE signals outliers and R² = 0 equals the mean baseline, whereas MAE discards error sign.",
						requiredConcepts: ["RMSE vs MAE gap", "R2 = 0 baseline"],
						conceptCriteria: [
							{ label: "Regression interpretation", signals: ["rmse", "mean"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Chapter 04: Model selection (2 missions + checkpoint; prerequisite: Classification metrics) ──
	{
		id: "ml-m-class-imbalance",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-model-selection",
		chapterTitle: "Model selection",
		conceptId: "ml-c-class-imbalance",
		conceptName: "Class imbalance",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Class imbalance",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		prerequisiteChapterId: "ml-ch-classification-metrics",
		content: {
			missionBrief:
				"Select metrics and training strategies that stay trustworthy when positive events make up less than 2% of your data.",
			workplaceContext:
				"Your Skill Test flagged Class imbalance as a key gap. A credit-risk model shows 0.96 ROC-AUC yet delivers only 12% precision at the target recall.",
			expectedOutcome:
				"Explain why PR-AUC complements ROC-AUC under severe imbalance and choose safe handling strategies.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Imbalanced Classification",
			discoverStage: {
				definition:
					"When negative examples vastly outnumber positives, ROC-AUC can look deceptively high because the false-positive rate stays small even with thousands of false alarms; Precision-Recall AUC (PR-AUC) focuses directly on minority-class performance.",
				keyPrinciples: [
					"PR-AUC ignores True Negatives and directly reflects precision across recall levels.",
					"Use class weights (`class_weight='balanced'`) or threshold tuning on validation data before reaching for synthetic oversampling.",
					"Never oversample (e.g., SMOTE) before splitting train and validation—that leaks duplicated minority patterns into validation.",
				],
				terminology: [
					{
						term: "PR-AUC (Average Precision)",
						meaning:
							"Area under the Precision-Recall curve; baseline equals the positive class prevalence rather than 0.5.",
					},
				],
				commonMisconceptions: [
					"Assuming 0.95 ROC-AUC guarantees acceptable precision on a 0.5% fraud dataset.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-imb-c1",
					challengeType: "conceptual",
					responseMode: "multiple_choice",
					scenario:
						"Only 0.4% of transactions are fraudulent. You are choosing how to evaluate and improve candidate models.",
					prompt:
						"Which practices are appropriate for this severely imbalanced dataset?",
					options: [
						{
							id: "a",
							label:
								"Track PR-AUC and precision at target recall instead of relying only on accuracy or ROC-AUC",
						},
						{
							id: "b",
							label:
								"Tune the decision threshold on a stratified validation split",
						},
						{
							id: "c",
							label:
								"Apply SMOTE to the entire dataset before `train_test_split`",
						},
						{
							id: "d",
							label:
								"Experiment with `class_weight='balanced'` during training inside each fold",
						},
					],
					correctOptionIds: ["a", "b", "d"],
					referenceAnswer:
						"PR-AUC, validation threshold tuning, and in-fold class weighting handle imbalance safely. Applying SMOTE before splitting leaks synthetic neighbors across train and validation.",
					requiredConcepts: [
						"Use PR-AUC on rare positives",
						"Tune thresholds on validation",
						"Avoid pre-split oversampling leakage",
					],
					conceptCriteria: [
						{
							label: "Imbalance best practices",
							signals: ["pr-auc", "threshold", "class_weight"],
						},
					],
					commonMisconceptions: [
						"Oversampling the full dataset before splitting.",
					],
					hint: "Check which option would leak information from the validation set into training.",
					workedExample:
						"Always keep resampling or class weighting strictly inside training folds while evaluating on untouched real-world class proportions.",
					retryVariant: {
						prompt:
							"Why can ROC-AUC appear overly optimistic compared to PR-AUC on a dataset with 0.2% positive labels?",
						options: [
							{
								id: "a",
								label:
									"A huge number of True Negatives keeps the False Positive Rate tiny even when False Positives outnumber True Positives",
							},
							{ id: "b", label: "ROC-AUC only uses precision" },
							{ id: "c", label: "PR-AUC ignores False Positives" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"`FPR = FP / (FP + TN)` stays near zero when `TN` is huge, whereas Precision (`TP / (TP + FP)`) immediately exposes high false-alarm counts.",
						requiredConcepts: ["TN dilutes FPR in ROC-AUC"],
						conceptCriteria: [
							{
								label: "TN dilutes FPR",
								signals: ["true negatives", "false positive rate"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-threshold-tuning",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-model-selection",
		chapterTitle: "Model selection",
		conceptId: "ml-c-threshold-tuning",
		conceptName: "Decision threshold tuning",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Decision threshold tuning",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		prerequisiteChapterId: "ml-ch-classification-metrics",
		content: {
			missionBrief:
				"Select a classification operating threshold from validation probabilities to meet real precision or recall SLAs.",
			workplaceContext:
				"Manual fraud analysts can review at most 200 alerts per day and require at least 80% precision.",
			expectedOutcome:
				"Decouple probability estimation from threshold selection using validation curves.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Imbalanced Classification",
			discoverStage: {
				definition:
					"The default `0.5` cutoff is arbitrary; threshold tuning sweeps candidate cutoffs on validation probabilities to meet domain precision, recall, or capacity constraints.",
				keyPrinciples: [
					"Evaluate model ranking quality with threshold-free metrics (PR-AUC / ROC-AUC), then pick an operating point on validation data.",
					"Keep threshold selection off the final test split so final metrics remain unbiased.",
				],
				terminology: [],
				commonMisconceptions: [
					"Assuming `0.5` is optimal for imbalanced datasets or asymmetric error costs.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-thresh-c1",
					challengeType: "reasoning",
					responseMode: "text",
					prompt:
						"Explain how you would select a probability threshold for a fraud classifier when ops requires at least 85% precision and you want maximum recall.",
					placeholder:
						"Describe how to use validation probabilities and avoid test leakage...",
					minWords: 14,
					referenceAnswer:
						"Compute the precision-recall curve on held-out validation probabilities, filter thresholds that achieve at least 85% precision, pick the lowest threshold among them to maximize recall, and evaluate that fixed threshold once on the final test set.",
					requiredConcepts: [
						"Tune on validation probabilities",
						"Pick threshold meeting >= 85% precision with highest recall",
						"Evaluate fixed threshold on test set",
					],
					conceptCriteria: [
						{
							label: "Validation sweep",
							signals: ["validation", "curve", "sweep", "probabilit"],
						},
						{
							label: "85% precision & max recall",
							signals: ["precision", "recall", "85", "threshold"],
						},
					],
					commonMisconceptions: [],
					hint: "Which split do you sweep thresholds on, and how do you trade off maximizing recall while keeping precision >= 85%?",
					workedExample:
						"Sort validation scores, find all thresholds where precision >= 0.85, pick the one with highest recall, and freeze it before testing.",
					retryVariant: {
						prompt:
							"Why is using the default 0.50 probability threshold often suboptimal for imbalanced classification?",
						referenceAnswer:
							"Imbalanced priors and asymmetric false-positive/false-negative costs mean the optimal decision boundary rarely sits at 0.50; tuning on validation aligns predictions with business cost.",
						requiredConcepts: ["imbalanced priors", "asymmetric error costs"],
						conceptCriteria: [
							{
								label: "Asymmetric costs & priors",
								signals: ["cost", "imbalance", "prior", "validation"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-cp-model-selection",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-model-selection",
		chapterTitle: "Model selection",
		conceptId: "ml-c-class-imbalance",
		conceptName: "Model selection Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "advanced",
		title: "Model selection Checkpoint",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		prerequisiteChapterId: "ml-ch-classification-metrics",
		content: {
			missionBrief:
				"Demonstrate independent mastery of imbalanced evaluation, PR-AUC, and validation threshold tuning.",
			workplaceContext:
				"Final evaluation sign-off for a production rare-event classifier.",
			expectedOutcome:
				"Pass independently to complete Model Evaluation Mastery.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Imbalanced Classification",
			discoverStage: {
				definition:
					"This Chapter Checkpoint assesses PR-AUC selection under class imbalance and leakage-free threshold tuning.",
				keyPrinciples: [
					"PR-AUC reflects rare-class precision/recall without True Negative dilution.",
					"Freeze validation-tuned thresholds before running the final test evaluation.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-cp-ms-c1",
					challengeType: "scenario_based",
					responseMode: "single_choice",
					prompt:
						"Model X has 0.94 ROC-AUC and 0.42 PR-AUC on a 0.5% fraud validation set. Model Y has 0.92 ROC-AUC and 0.61 PR-AUC. Which model is generally stronger for catching fraud with manageable false alarms?",
					options: [
						{
							id: "a",
							label:
								"Model Y, because PR-AUC directly reflects stronger precision-recall trade-offs on the rare positive class",
						},
						{
							id: "b",
							label:
								"Model X, because ROC-AUC always dominates on imbalanced classes",
						},
						{ id: "c", label: "They are mathematically identical" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"On severely imbalanced data, PR-AUC focuses directly on positive predictions and shows Model Y achieves far fewer false positives per true fraud detected.",
					requiredConcepts: ["PR-AUC superiority on imbalanced data"],
					conceptCriteria: [
						{
							label: "PR-AUC preference",
							signals: ["pr-auc", "rare", "model y"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Where should you choose the final probability cutoff for a deployed binary classifier?",
						options: [
							{
								id: "a",
								label:
									"On a held-out validation set aligned with business error costs",
							},
							{
								id: "b",
								label: "On the final test set right before reporting results",
							},
							{ id: "c", label: "Always leave it hardcoded at 0.50" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Threshold selection belongs on validation data so the test set remains unbiased.",
						requiredConcepts: ["validation threshold tuning"],
						conceptCriteria: [
							{ label: "Validation tuning", signals: ["validation"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ═══════════════════════════════════════════════════════════════════════════
	// SKILL 4: Feature Engineering
	// ═══════════════════════════════════════════════════════════════════════════
	{
		id: "ml-m-categorical-encoding",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-feature-engineering",
		skillName: "Feature Engineering",
		chapterId: "ml-ch-encoding-scaling",
		chapterTitle: "Encoding & Scaling",
		conceptId: "ml-c-categorical-encoding",
		conceptName: "Categorical encoding",
		missionType: "standard",
		difficulty: "beginner",
		title: "Categorical encoding",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Choose appropriate categorical encodings for linear versus tree models while handling unseen categories safely at inference time.",
			workplaceContext:
				"A production API crashes with `ValueError: Found unknown categories` when a new city name appears in an incoming request.",
			expectedOutcome:
				"Compare one-hot, ordinal, and out-of-fold target encoding and configure unknown-category handling.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "scikit-learn 1.6",
			discoverStage: {
				definition:
					"Categorical encoding converts discrete non-numeric categories into numerical representations compatible with ML models without introducing false ordering or target leakage.",
				keyPrinciples: [
					"Avoid arbitrary integer encoding on nominal categories for linear models (it implies fake numeric ordering).",
					"Set `handle_unknown='ignore'` on `OneHotEncoder` so unseen production categories degrade gracefully instead of crashing.",
					"Compute target encoding strictly out-of-fold inside training splits to prevent target leakage.",
				],
				terminology: [
					{
						term: "Nominal category",
						meaning:
							"Unordered discrete values such as city, payment method, or browser.",
					},
				],
				commonMisconceptions: [
					"Label-encoding cities as 0, 1, 2, 3 and feeding them straight into Logistic Regression.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-cat-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					prompt:
						"Why is plain integer encoding (`Dhaka=0, Chittagong=1, Sylhet=2`) problematic for a linear model?",
					options: [
						{
							id: "a",
							label:
								"It imposes an artificial numerical order and distance between unrelated categories",
						},
						{
							id: "b",
							label: "Linear models cannot accept integers as inputs",
						},
						{ id: "c", label: "It increases feature dimensionality too much" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"Linear models multiply numeric inputs by a single slope, falsely assuming `Sylhet` is twice `Chittagong`.",
					requiredConcepts: ["artificial numeric ordering"],
					conceptCriteria: [
						{ label: "False ordering", signals: ["order", "distance"] },
					],
					commonMisconceptions: [],
					hint: "In `w * city_code`, what relationship does the linear equation assume between 0, 1, and 2?",
					workedExample:
						"One-hot encoding gives each city an independent binary weight without imposing an order.",
					retryVariant: {
						prompt:
							"How do you prevent `OneHotEncoder` from crashing when a brand-new category arrives in production?",
						options: [
							{ id: "a", label: "Configure `handle_unknown='ignore'`" },
							{ id: "b", label: "Refit the encoder on the live request" },
							{
								id: "c",
								label: "Drop the categorical feature at inference time only",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"`handle_unknown='ignore'` encodes unseen values as all zeros without throwing an exception.",
						requiredConcepts: ["handle_unknown='ignore'"],
						conceptCriteria: [
							{ label: "handle_unknown", signals: ["ignore", "unknown"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-m-feature-scaling",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-feature-engineering",
		skillName: "Feature Engineering",
		chapterId: "ml-ch-encoding-scaling",
		chapterTitle: "Encoding & Scaling",
		conceptId: "ml-c-feature-scaling",
		conceptName: "Feature scaling & serving skew",
		missionType: "standard",
		difficulty: "beginner",
		title: "Feature scaling & serving skew",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Know which model families require feature scaling and how bundling preprocessing prevents training-serving skew.",
			workplaceContext:
				"A KNN classifier ignores `age` (18–70) because `annual_income` (30,000–200,000) dominates Euclidean distance.",
			expectedOutcome:
				"Identify scale-sensitive models and keep training and serving transformations identical.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Feature Engineering",
			discoverStage: {
				definition:
					"Feature scaling brings numeric inputs onto comparable ranges so distance-based and gradient/regularized models weight features fairly.",
				keyPrinciples: [
					"Scale-sensitive: Logistic/Linear Regression with L1/L2 regularization, SVMs, KNN, K-Means, Neural Networks.",
					"Scale-invariant: Decision Trees, Random Forests, and Gradient Boosted Trees split on rank thresholds.",
					"Serialize the fitted scaler inside the same versioned Pipeline artifact as the model to prevent training-serving skew.",
				],
				terminology: [
					{
						term: "Training-serving skew",
						meaning:
							"Performance degradation caused by subtle differences between offline training preprocessing and online inference feature computation.",
					},
				],
				commonMisconceptions: [
					"Thinking decision trees need StandardScaler to converge.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-m-scale-c1",
					challengeType: "conceptual",
					responseMode: "multiple_choice",
					prompt:
						"Which model families are sensitive to unscaled numeric feature magnitudes?",
					options: [
						{ id: "a", label: "K-Nearest Neighbors (KNN)" },
						{ id: "b", label: "L2-regularized Logistic Regression" },
						{ id: "c", label: "Decision Tree Classifier" },
						{ id: "d", label: "Support Vector Machine (RBF SVM)" },
					],
					correctOptionIds: ["a", "b", "d"],
					referenceAnswer:
						"KNN, regularized linear models, and SVMs depend on distances or penalty magnitudes, whereas Decision Trees split on monotonic feature thresholds and are scale-invariant.",
					requiredConcepts: [
						"KNN, regularized linear, SVM are scale-sensitive",
					],
					conceptCriteria: [
						{
							label: "Scale-sensitive models",
							signals: ["knn", "logistic", "svm"],
						},
					],
					commonMisconceptions: [],
					hint: "Which models compute distances or apply magnitude penalties to feature weights?",
					workedExample:
						"In L2 regression, a feature scaled 1000x smaller requires a 1000x larger weight, getting unfairly penalized by regularization.",
					retryVariant: {
						prompt:
							"How do you best eliminate training-serving skew for a scaled Logistic Regression model?",
						options: [
							{
								id: "a",
								label:
									"Export and load a single versioned Pipeline artifact containing both the fitted scaler and model",
							},
							{
								id: "b",
								label:
									"Recompute mean and std on each incoming inference batch",
							},
							{ id: "c", label: "Skip scaling during live inference" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Bundling the fitted scaler and estimator in one versioned artifact guarantees identical transforms in training and serving.",
						requiredConcepts: ["versioned pipeline artifact"],
						conceptCriteria: [
							{
								label: "Versioned Pipeline",
								signals: ["pipeline", "artifact"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
];

export const ML_DAILY_QUESTS: QuestMission[] = [
	{
		id: "ml-dq-data-leak",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-python-data",
		skillName: "Python Fundamentals",
		chapterId: "ml-ch-data-pipelines",
		chapterTitle: "Data Pipelines & Hygiene",
		conceptId: "ml-c-leakage",
		conceptName: "Preventing Train-Test Data Leakage",
		missionType: "daily_quest",
		difficulty: "beginner",
		title: "Spot the data leak",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 5,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 20,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"A quick 5-minute production code review: spot the subtle feature or preprocessing leak before it inflates your offline benchmark.",
			workplaceContext:
				"Your Batch shares today's Daily Quest. A teammate's churn model jumps from 0.78 to 0.97 AUC after adding one new column and pre-scaling the full CSV.",
			expectedOutcome:
				"Identify target and preprocessing leaks rapidly in a realistic ML pipeline snippet.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "scikit-learn 1.6",
			discoverStage: {
				definition:
					"Data leakage sneaks future or held-out validation information into training features, making offline evaluation look brilliant while production performance collapses.",
				keyPrinciples: [
					"Any column populated *after* the prediction timestamp (such as cancellation reason or refund date) is target leakage.",
					"Fitting scalers, imputers, or encoders on the full dataset before splitting leaks validation distribution statistics.",
				],
				terminology: [],
				codeExample: {
					language: "python",
					content:
						"# Leak-prone:\nX_scaled = StandardScaler().fit_transform(X)\nX_train, X_test, y_train, y_test = train_test_split(X_scaled, y)",
				},
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-dq-leak-c1",
					challengeType: "debugging",
					responseMode: "single_choice",
					scenario:
						"You are predicting whether a new customer will churn within 30 days of signup. The training table includes `signup_channel`, `first_week_logins`, `account_cancellation_reason`, and `plan_tier`.",
					prompt: "Which feature introduces direct target leakage?",
					options: [
						{ id: "a", label: "`account_cancellation_reason`" },
						{ id: "b", label: "`signup_channel`" },
						{ id: "c", label: "`first_week_logins`" },
						{ id: "d", label: "`plan_tier`" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"`account_cancellation_reason` is only recorded after a customer has already churned, so it directly leaks the target and is unavailable at prediction time.",
					requiredConcepts: ["post-outcome target leakage"],
					conceptCriteria: [
						{
							label: "Cancellation reason leaks target",
							signals: ["cancellation"],
						},
					],
					commonMisconceptions: [],
					hint: "Which column can only exist *after* the event you are trying to predict?",
					workedExample:
						"Predicting loan default using `collection_agency_assigned` leaks the outcome because agencies are only assigned after default.",
					retryVariant: {
						prompt:
							"Which step in a 3-line scikit-learn script leaks test-set statistics into training?",
						options: [
							{
								id: "a",
								label:
									"Calling `SimpleImputer().fit_transform(X)` before `train_test_split(X, y)`",
							},
							{
								id: "b",
								label: "Setting `random_state=42` in `train_test_split`",
							},
							{
								id: "c",
								label:
									"Calling `model.predict(X_test)` after fitting on `X_train`",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"Fitting the imputer before splitting leaks test-set medians/means into the training rows.",
						requiredConcepts: ["split before fitting imputer"],
						conceptCriteria: [
							{ label: "Imputer before split", signals: ["imputer", "split"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "ml-dq-metric-trap",
		careerTrackSlug: "machine-learning-engineer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "ml-evaluation",
		skillName: "Model Evaluation",
		chapterId: "ml-ch-classification-metrics",
		chapterTitle: "Classification metrics",
		conceptId: "ml-c-precision-recall",
		conceptName: "Precision and recall",
		missionType: "daily_quest",
		difficulty: "beginner",
		title: "Spot the metric trap",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 5,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 20,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"A fast 5-minute check on selecting the right classification metric when error costs are uneven.",
			workplaceContext:
				"A medical triage classifier screens 10,000 patients where 1% need urgent follow-up. Missing a true positive is far costlier than scheduling a secondary check.",
			expectedOutcome:
				"Match recall, precision, and PR-AUC to asymmetric domain costs.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "Classification Evaluation",
			discoverStage: {
				definition:
					"Metric choice should mirror the real-world cost of False Negatives versus False Positives rather than defaulting to accuracy.",
				keyPrinciples: [
					"High False Negative cost -> prioritize Recall.",
					"High False Positive cost -> prioritize Precision.",
				],
				terminology: [],
				commonMisconceptions: [],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "ml-dq-metric-c1",
					challengeType: "scenario_based",
					responseMode: "single_choice",
					prompt:
						"In an initial cancer screening test where every positive screen receives a safe confirmatory test, which metric is most critical to keep high?",
					options: [
						{ id: "a", label: "Recall (to minimize missed true cases)" },
						{ id: "b", label: "Overall accuracy" },
						{ id: "c", label: "True Negative count alone" },
					],
					correctOptionId: "a",
					referenceAnswer:
						"Missing an actual case (False Negative) carries severe risk, so screening prioritizes high Recall.",
					requiredConcepts: ["Prioritize recall when FN cost is high"],
					conceptCriteria: [{ label: "Recall priority", signals: ["recall"] }],
					commonMisconceptions: [],
					hint: "Which metric penalizes False Negatives?",
					workedExample:
						"Recall = TP / (TP + FN), so every missed case directly lowers recall.",
					retryVariant: {
						prompt:
							"For an automated account-ban classifier where banning an innocent customer causes severe churn, which metric must stay very high?",
						options: [
							{ id: "a", label: "Precision (to minimize false bans)" },
							{ id: "b", label: "Recall alone" },
							{ id: "c", label: "Training accuracy" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"High precision minimizes False Positives (innocent accounts banned).",
						requiredConcepts: ["Prioritize precision when FP cost is high"],
						conceptCriteria: [
							{ label: "Precision priority", signals: ["precision"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
];

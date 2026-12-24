"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import ClientRedirect from "@/components/shared/ClientRedirect";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { LEARNER_ROUTES } from "@/config/routes";
import AssessmentAnalysisScreen, {
	resolveAnalysisStepIndex,
} from "@/features/assessment/components/AssessmentAnalysisScreen";
import CvComparisonCard from "@/features/learner/diagnose/components/CvComparisonCard";
import DiagnosticResultsSheet from "@/features/learner/diagnose/components/DiagnosticResultsSheet";
import ExploreResultsCard from "@/features/learner/diagnose/components/ExploreResultsCard";
import PracticeNextCard from "@/features/learner/diagnose/components/PracticeNextCard";
import ResultOverviewHeader from "@/features/learner/diagnose/components/ResultOverviewHeader";
import ResultsNextStepSection from "@/features/learner/diagnose/components/ResultsNextStepSection";
import StrengthsSection from "@/features/learner/diagnose/components/StrengthsSection";
import {
	buildOverviewHeadline,
	type DiagnosticSheetPanel,
} from "@/features/learner/diagnose/lib/results-presentation";
import {
	buildUnifiedDiagnosticResults,
	resolveDiagnosticDeepLink,
} from "@/features/learner/diagnose/lib/unified-results";
import { useRetryDiagnosticAnalysis } from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	learnerKeys,
	useDiagnosticAnalysisStatus,
	useDiagnosticPriorities,
	useDiagnosticSession,
	useDiagnosticSkillMap,
	useEnrollmentCv,
	useLearnerId,
	useLearnerJourney,
	useSkillGapReport,
} from "@/features/learner/shared/hooks/use-learner-queries";

function scrollToElementRespectingMotion(elementId: string) {
	if (typeof window === "undefined") return;
	const target = document.getElementById(elementId);
	if (!target) return;
	const prefersReducedMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;
	target.scrollIntoView({
		behavior: prefersReducedMotion ? "auto" : "smooth",
		block: "start",
	});
}

export default function SkillGapReportView() {
	const searchParams = useSearchParams();
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	const journey = useLearnerJourney();
	const enrollmentId =
		journey.data?.enrollment?.id ?? journey.data?.enrollmentId ?? null;

	const diagnostic = journey.data?.diagnostic;
	const isProcessing =
		journey.data?.stage === "diagnostic_processing" ||
		diagnostic?.lifecycleStatus === "processing";
	const isFailed =
		journey.data?.stage === "diagnostic_failed" ||
		diagnostic?.lifecycleStatus === "failed";
	const isCompleted =
		!isProcessing &&
		!isFailed &&
		(diagnostic?.lifecycleStatus === "completed" ||
			(diagnostic?.status === "submitted" &&
				diagnostic.analysisStatus === "completed"));
	const submitted = isProcessing || isFailed || isCompleted;

	const retryMutation = useRetryDiagnosticAnalysis();
	const analysisStatusQuery = useDiagnosticAnalysisStatus(enrollmentId, {
		enabled: Boolean(enrollmentId && (isProcessing || isFailed)),
		poll: Boolean(enrollmentId && isProcessing && !retryMutation.isPending),
		pollIntervalMs: 2000,
	});

	const completedReady = Boolean(enrollmentId && isCompleted);

	// Fetch authoritative diagnostic endpoints in parallel with zero waterfall
	const reportQuery = useSkillGapReport(enrollmentId, completedReady);
	const skillMapQuery = useDiagnosticSkillMap(enrollmentId, completedReady);
	const prioritiesQuery = useDiagnosticPriorities(enrollmentId, completedReady);
	// Optional enrichment queries (non-blocking; verified by matching attemptId)
	const sessionQuery = useDiagnosticSession(enrollmentId, completedReady);
	const cvQuery = useEnrollmentCv(enrollmentId, completedReady);

	const [activeSheet, setActiveSheet] = useState<DiagnosticSheetPanel | null>(
		null,
	);
	const [expandedQuestions, setExpandedQuestions] = useState<string[]>([]);
	const [focusedQuestionNumber, setFocusedQuestionNumber] = useState<
		number | null
	>(null);
	const deepLinkHandledRef = useRef<string | null>(null);

	useEffect(() => {
		if (
			(isProcessing || isFailed) &&
			analysisStatusQuery.data?.analysisStatus === "completed"
		) {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
		}
	}, [
		analysisStatusQuery.data?.analysisStatus,
		isFailed,
		isProcessing,
		learnerId,
		queryClient,
	]);

	const handleOpenSheet = useCallback((panel: DiagnosticSheetPanel) => {
		setFocusedQuestionNumber(null);
		setActiveSheet(panel);
	}, []);

	const handleInspectQuestion = useCallback((questionNumber: number) => {
		const targetValue = `question-${questionNumber}`;
		setExpandedQuestions((prev) =>
			prev.includes(targetValue) ? prev : [...prev, targetValue],
		);
		setFocusedQuestionNumber(questionNumber);
		setActiveSheet("qs");
	}, []);

	const handleRetryOrRepairAnalysis = useCallback(() => {
		if (!enrollmentId || retryMutation.isPending) return;
		retryMutation.mutate(enrollmentId, {
			onSuccess: () => {
				toast.success("Diagnostic analysis completed.");
				void queryClient.invalidateQueries({
					queryKey: learnerKeys.all(learnerId),
				});
			},
			onError: (err) => {
				toast.error(getErrorMessage(err));
				void analysisStatusQuery.refetch();
			},
		});
	}, [
		enrollmentId,
		retryMutation,
		queryClient,
		learnerId,
		analysisStatusQuery,
	]);

	const isInitialCoreLoading =
		journey.isPending ||
		(completedReady &&
			(reportQuery.isPending ||
				skillMapQuery.isPending ||
				prioritiesQuery.isPending));

	const viewModel = useMemo(() => {
		if (!reportQuery.data) return null;
		return buildUnifiedDiagnosticResults({
			report: reportQuery.data,
			skillMap: skillMapQuery.data ?? null,
			priorities: prioritiesQuery.data ?? null,
			session: sessionQuery.data ?? null,
			cv: cvQuery.data ?? null,
			nextPreparationAction: journey.data?.nextPreparationAction ?? null,
		});
	}, [
		reportQuery.data,
		skillMapQuery.data,
		prioritiesQuery.data,
		sessionQuery.data,
		cvQuery.data,
		journey.data?.nextPreparationAction,
	]);

	// Honor legacy `?tab=` and `#hash` deep links once async results are mounted
	const tabParam = searchParams.get("tab");
	useEffect(() => {
		if (isInitialCoreLoading || !viewModel || typeof window === "undefined") {
			return;
		}
		const hash = window.location.hash;
		const key = `${viewModel.reportId}:${tabParam ?? ""}:${hash}`;
		if (deepLinkHandledRef.current === key) return;

		const resolved = resolveDiagnosticDeepLink({ tabParam, hash });
		if (!resolved) {
			deepLinkHandledRef.current = key;
			return;
		}

		deepLinkHandledRef.current = key;
		if (resolved.questionNumber !== undefined) {
			handleInspectQuestion(resolved.questionNumber);
			return;
		}
		if (resolved.sectionId === "skill-map") {
			handleOpenSheet("map");
			return;
		}
		if (resolved.sectionId === "question-feedback") {
			handleOpenSheet("qs");
			return;
		}
		if (resolved.sectionId === "assessment-details") {
			handleOpenSheet("how");
			return;
		}
		window.requestAnimationFrame(() => {
			scrollToElementRespectingMotion(resolved.sectionId);
		});
	}, [
		isInitialCoreLoading,
		viewModel,
		tabParam,
		handleInspectQuestion,
		handleOpenSheet,
	]);

	if (isInitialCoreLoading) {
		return <LoadingState label="Loading your Skill Test results" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;
	if (!enrollmentId || !submitted) {
		return <ClientRedirect to={LEARNER_ROUTES.diagnose} />;
	}

	if (isProcessing || isFailed) {
		const liveStatus = analysisStatusQuery.data;
		const effectiveStatus =
			!retryMutation.isPending &&
			(liveStatus?.analysisStatus === "failed" ||
				(isFailed && liveStatus?.analysisStatus !== "processing"))
				? "failed"
				: "processing";
		return (
			<AssessmentAnalysisScreen
				embedded
				assessmentTitle={
					journey.data.careerTrack?.title
						? `${journey.data.careerTrack.title} Skill Test`
						: "Skill Test"
				}
				trackTitle={journey.data.careerTrack?.title ?? ""}
				answeredCount={
					liveStatus?.answeredCount ?? diagnostic?.answeredCount ?? 0
				}
				activeStep={resolveAnalysisStepIndex(
					liveStatus?.analysisStage ?? diagnostic?.analysisStage,
					liveStatus?.analysisStatus ?? diagnostic?.analysisStatus,
				)}
				status={effectiveStatus}
				errorMessage={liveStatus?.error?.message ?? null}
				isRetrying={retryMutation.isPending}
				onRetry={handleRetryOrRepairAnalysis}
			/>
		);
	}

	if (reportQuery.isError || !viewModel) {
		return (
			<ErrorState
				onRetry={() => {
					void reportQuery.refetch();
					void skillMapQuery.refetch();
					void prioritiesQuery.refetch();
				}}
			/>
		);
	}

	const availableQuestionNumbers = new Set(
		viewModel.questionFeedback.items.map((item) => item.questionNumber),
	);
	const unratedQuestionNumbers =
		viewModel.incompleteReport.missingEvaluationQuestionNumbers;
	const unratedSet = new Set(unratedQuestionNumbers);
	const skippedQuestionNumbers = viewModel.questionFeedback.items
		.filter(
			(item) =>
				item.status === "unassessed" && !unratedSet.has(item.questionNumber),
		)
		.map((item) => item.questionNumber);
	const headline = buildOverviewHeadline(viewModel);
	const showAllStrengthsLink =
		viewModel.areasToImprove.items.length === 0 &&
		viewModel.areasToImprove.emptyReason === "no_priority_gaps" &&
		unratedQuestionNumbers.length === 0;

	return (
		<>
			<article className="mx-auto flex w-full max-w-[1160px] flex-col py-1 sm:py-2">
				{/* 01 — Skill Test Results overview */}
				<ResultOverviewHeader
					overview={viewModel.overview}
					primaryLine={headline.primaryLine}
					skippedLine={headline.skippedLine}
				/>

				{/* 02–05 — Asymmetric two-column layout (mobile order: Focus -> Strengths -> CV -> Explore) */}
				<div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
					<div className="flex min-w-0 flex-col gap-5">
						<PracticeNextCard
							areasToImprove={viewModel.areasToImprove}
							totalQuestions={viewModel.overview.totalQuestions}
							totalAreasCount={viewModel.skillCoverage.totalAreasCount}
							unratedQuestionNumbers={unratedQuestionNumbers}
							retryIncompleteEligible={viewModel.incompleteReport.retryEligible}
							isRepairingIncomplete={retryMutation.isPending}
							onRepairIncomplete={handleRetryOrRepairAnalysis}
							skippedQuestionNumbers={skippedQuestionNumbers}
							availableQuestionNumbers={availableQuestionNumbers}
							onInspectQuestion={handleInspectQuestion}
							onOpenSheet={handleOpenSheet}
							prioritiesPartialError={prioritiesQuery.isError}
							onRetryPriorities={() => void prioritiesQuery.refetch()}
						/>

						<StrengthsSection
							strengths={viewModel.strengths}
							availableQuestionNumbers={availableQuestionNumbers}
							onInspectQuestion={handleInspectQuestion}
							onOpenSheet={handleOpenSheet}
							showAllStrengthsLink={showAllStrengthsLink}
						/>
					</div>

					<div className="flex min-w-0 flex-col gap-5">
						<CvComparisonCard
							cvStatus={viewModel.assessmentDetails.cvStatus}
							cvComparison={viewModel.cvComparison}
							onOpenSheet={handleOpenSheet}
						/>

						<ExploreResultsCard
							totalAreasCount={viewModel.skillCoverage.totalAreasCount}
							totalQuestions={viewModel.overview.totalQuestions}
							onOpenSheet={handleOpenSheet}
						/>
					</div>
				</div>

				{/* 06 — Next preparation action & footer */}
				<ResultsNextStepSection action={viewModel.nextStep.action} />
			</article>

			{/* Slide-over detail drawer for Initial Skill Map, Question Feedback, CV & Assessment Details */}
			<DiagnosticResultsSheet
				activePanel={activeSheet}
				onOpenChange={(open) => {
					if (!open) {
						setActiveSheet(null);
						setFocusedQuestionNumber(null);
					}
				}}
				onSwitchPanel={handleOpenSheet}
				viewModel={viewModel}
				expandedQuestions={expandedQuestions}
				onExpandedQuestionsChange={setExpandedQuestions}
				focusedQuestionNumber={focusedQuestionNumber}
				skillMapPartialError={skillMapQuery.isError}
				onRetrySkillMap={() => void skillMapQuery.refetch()}
			/>
		</>
	);
}

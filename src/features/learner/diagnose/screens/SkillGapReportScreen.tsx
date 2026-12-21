"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import { getErrorMessage } from "@/api/errors";
import ClientRedirect from "@/components/shared/ClientRedirect";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEARNER_ROUTES } from "@/config/routes";
import AssessmentAnalysisScreen, {
	resolveAnalysisStepIndex,
} from "@/features/assessment/components/AssessmentAnalysisScreen";
import InitialSkillMapTab from "@/features/learner/diagnose/components/InitialSkillMapTab";
import PreparationPrioritiesTab from "@/features/learner/diagnose/components/PreparationPrioritiesTab";
import SkillGapReportTab, {
	type SkillTestResultsTab,
} from "@/features/learner/diagnose/components/SkillGapReportTab";
import { useRetryDiagnosticAnalysis } from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	learnerKeys,
	useDiagnosticAnalysisStatus,
	useDiagnosticPriorities,
	useDiagnosticSkillMap,
	useLearnerId,
	useLearnerJourney,
	useSkillGapReport,
} from "@/features/learner/shared/hooks/use-learner-queries";

function parseTab(value: string | null): SkillTestResultsTab | null {
	if (value === "report" || value === "skill-map" || value === "priorities") {
		return value;
	}
	return null;
}

function formatRoleSubject(trackTitle: string): string {
	const stripped = trackTitle
		.replace(
			/\s+(Developer|Engineer|Analyst|Designer|Tester|Administrator)$/i,
			"",
		)
		.trim()
		.toLowerCase();
	return stripped || trackTitle.toLowerCase();
}

function resolveTabHeader(
	tab: SkillTestResultsTab,
	report: SkillGapReport,
	prioritiesCount: number,
): { title: string; subtitle: string } {
	switch (tab) {
		case "skill-map":
			return {
				title: "Initial Skill Map",
				subtitle: `See which ${formatRoleSubject(report.careerTrackTitle)} skills you demonstrated and where to focus.`,
			};
		case "priorities":
			return {
				title: "Recommended preparation priorities",
				subtitle:
					prioritiesCount >= 3
						? "Start with the first topic, then work through the next two at your own pace."
						: prioritiesCount > 0
							? "Start with the first topic and work through each priority at your own pace."
							: "Complete questions across your track to receive ranked preparation priorities.",
			};
		default:
			return {
				title: "AI Skill-Gap Report",
				subtitle: `Based on ${report.answeredCount} of ${report.totalQuestions} answers. This is an initial estimate, not a verified assessment.`,
			};
	}
}

export default function SkillGapReportView() {
	const router = useRouter();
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

	const queryTab = parseTab(searchParams.get("tab"));
	const [activeTab, setActiveTab] = useState<SkillTestResultsTab>(
		queryTab ?? "report",
	);

	const retryMutation = useRetryDiagnosticAnalysis();
	const analysisStatusQuery = useDiagnosticAnalysisStatus(enrollmentId, {
		enabled: Boolean(enrollmentId && (isProcessing || isFailed)),
		poll: Boolean(enrollmentId && isProcessing && !retryMutation.isPending),
		pollIntervalMs: 2000,
	});

	const report = useSkillGapReport(
		enrollmentId,
		Boolean(enrollmentId && isCompleted),
	);
	const skillMapQuery = useDiagnosticSkillMap(
		enrollmentId,
		Boolean(enrollmentId && isCompleted && activeTab === "skill-map"),
	);
	const prioritiesQuery = useDiagnosticPriorities(
		enrollmentId,
		Boolean(enrollmentId && isCompleted && activeTab === "priorities"),
	);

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

	// Sync tab with URL query param or legacy `#priorities` hash links
	useEffect(() => {
		if (queryTab) {
			setActiveTab(queryTab);
			return;
		}
		if (
			typeof window !== "undefined" &&
			window.location.hash === "#priorities"
		) {
			setActiveTab("priorities");
		}
	}, [queryTab]);

	const handleTabChange = (nextTab: SkillTestResultsTab) => {
		setActiveTab(nextTab);
		const href =
			nextTab === "report"
				? LEARNER_ROUTES.report
				: `${LEARNER_ROUTES.report}?tab=${nextTab}`;
		router.replace(href, { scroll: false });
	};

	if (journey.isPending || (isCompleted && report.isPending)) {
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
				onRetry={() => {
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
				}}
			/>
		);
	}

	if (report.isError || !report.data) {
		return <ErrorState onRetry={() => report.refetch()} />;
	}

	const data = report.data;
	const prioritiesCount =
		prioritiesQuery.data?.priorities.length ?? data.priorities.length;
	const header = resolveTabHeader(activeTab, data, prioritiesCount);

	return (
		<article className="mx-auto flex w-full max-w-5xl flex-col gap-7 py-2 sm:py-4">
			<header className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					{data.careerTrackTitle}
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					{header.title}
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
					{header.subtitle}
				</p>
			</header>

			<Tabs
				value={activeTab}
				onValueChange={(val) => {
					const parsed = parseTab(val);
					if (parsed) handleTabChange(parsed);
				}}
				className="gap-7"
			>
				<TabsList
					variant="line"
					aria-label="Skill Test result sections"
					className="w-full justify-start gap-6 border-b border-border p-0 group-data-horizontal/tabs:h-auto sm:gap-8"
				>
					<TabsTrigger
						value="report"
						className="h-auto flex-none px-1.5 pt-1 pb-3.5 text-sm font-medium text-muted-foreground after:bg-primary hover:text-foreground group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2.5px] data-active:font-semibold data-active:text-primary sm:text-[15px] dark:data-active:text-primary"
					>
						Skill-Gap Report
					</TabsTrigger>
					<TabsTrigger
						value="skill-map"
						className="h-auto flex-none px-1.5 pt-1 pb-3.5 text-sm font-medium text-muted-foreground after:bg-primary hover:text-foreground group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2.5px] data-active:font-semibold data-active:text-primary sm:text-[15px] dark:data-active:text-primary"
					>
						Initial Skill Map
					</TabsTrigger>
					<TabsTrigger
						value="priorities"
						className="h-auto flex-none px-1.5 pt-1 pb-3.5 text-sm font-medium text-muted-foreground after:bg-primary hover:text-foreground group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2.5px] data-active:font-semibold data-active:text-primary sm:text-[15px] dark:data-active:text-primary"
					>
						Priorities
					</TabsTrigger>
				</TabsList>

				<TabsContent value="report">
					<SkillGapReportTab report={data} onNavigateTab={handleTabChange} />
				</TabsContent>

				<TabsContent value="skill-map">
					{skillMapQuery.isPending ? (
						<LoadingState label="Loading your Initial Skill Map" />
					) : skillMapQuery.isError ? (
						<ErrorState onRetry={() => skillMapQuery.refetch()} />
					) : (
						<InitialSkillMapTab
							report={data}
							skillMap={skillMapQuery.data}
							onNavigateTab={handleTabChange}
						/>
					)}
				</TabsContent>

				<TabsContent value="priorities">
					{prioritiesQuery.isPending ? (
						<LoadingState label="Loading your preparation priorities" />
					) : prioritiesQuery.isError ? (
						<ErrorState onRetry={() => prioritiesQuery.refetch()} />
					) : (
						<PreparationPrioritiesTab
							report={data}
							prioritiesData={prioritiesQuery.data}
							onNavigateTab={handleTabChange}
						/>
					)}
				</TabsContent>
			</Tabs>
		</article>
	);
}

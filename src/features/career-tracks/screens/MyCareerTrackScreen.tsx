"use client";

import {
	AlertTriangleIcon,
	ArrowRightIcon,
	CheckIcon,
	CompassIcon,
	FileChartColumnIcon,
	InfoIcon,
	LayersIcon,
	Loader2Icon,
	type LucideIcon,
	NetworkIcon,
	RefreshCwIcon,
} from "lucide-react";
import { toast } from "sonner";
import type {
	CareerTrackOverview,
	OverviewExpectedOutcomeItem,
} from "@/api/contracts/learner/learner";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import AssessmentAreaGrid from "@/features/career-tracks/components/AssessmentAreaGrid";
import SkillTestCompletedSection from "@/features/career-tracks/components/SkillTestCompletedSection";
import TrackIcon from "@/features/career-tracks/components/TrackIcon";
import CareerTrackOnboardingFlow from "@/features/learner/onboarding/components/CareerTrackOnboardingFlow";
import { useRetryDiagnosticAnalysis } from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	useCareerTrackOverview,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";

interface PreTestCardConfig {
	eyebrow: string;
	statusLabel: string;
	title: string;
	description: string;
	meta: string;
	ctaLabel: string;
	ctaHref: string;
	ctaDisabled: boolean;
}

const OUTCOME_ICONS: Record<OverviewExpectedOutcomeItem["id"], LucideIcon> = {
	"skill-gap-report": FileChartColumnIcon,
	"initial-skill-map": NetworkIcon,
	"topics-to-practice": LayersIcon,
};

function resolvePreTestCard(overview: CareerTrackOverview): PreTestCardConfig {
	const { diagnostic, careerTrack, entitlement, recommendedAction } = overview;

	if (
		!entitlement.eligibleForFreeDiagnostic &&
		entitlement.reasonCode === "FREE_QUOTA_USED_ON_OTHER_TRACK"
	) {
		return {
			eyebrow: "Free Skill Test",
			statusLabel: recommendedAction.statusLabel || "Free diagnostic used",
			title: careerTrack.assessmentHeadline,
			description:
				"You have already used your one free diagnostic assessment on another Career Track.",
			meta: "1 free diagnostic attempt per learner account",
			ctaLabel: recommendedAction.ctaLabel || "Free Diagnostic Used",
			ctaHref: LEARNER_ROUTES.diagnose,
			ctaDisabled: true,
		};
	}

	if (overview.stage === "diagnostic_in_progress") {
		return {
			eyebrow: "Free Skill Test",
			statusLabel: recommendedAction.statusLabel || "In progress",
			title: careerTrack.assessmentHeadline,
			description: `You have answered ${diagnostic.answeredCount} of ${diagnostic.totalQuestions} questions${diagnostic.flaggedCount > 0 ? ` (${diagnostic.flaggedCount} flagged)` : ""}. Pick up right where you left off.`,
			meta: "One free attempt · Draft saved",
			ctaLabel: recommendedAction.ctaLabel || "Resume Skill Test",
			ctaHref: LEARNER_ROUTES.assessment,
			ctaDisabled: !recommendedAction.enabled,
		};
	}

	return {
		eyebrow: "Free Skill Test",
		statusLabel: recommendedAction.statusLabel || "Ready to start",
		title: careerTrack.assessmentHeadline,
		description: "Find out what you know and where to focus your practice.",
		meta: `${entitlement.totalFreeAttemptsAllowed} free attempt`,
		ctaLabel: recommendedAction.ctaLabel || "Start Skill Test",
		ctaHref: LEARNER_ROUTES.diagnose,
		ctaDisabled: !recommendedAction.enabled,
	};
}

export default function MyCareerTrackView() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const overviewQuery = useCareerTrackOverview(
		enrollmentId,
		Boolean(enrollmentId),
	);
	const retryAnalysis = useRetryDiagnosticAnalysis();

	if (journey.isPending || (enrollmentId && overviewQuery.isPending)) {
		return <LoadingState />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}
	if (!enrollment || !enrollmentId) {
		return <CareerTrackOnboardingFlow journey={journey.data} />;
	}
	if (overviewQuery.isError || !overviewQuery.data) {
		return <ErrorState onRetry={() => overviewQuery.refetch()} />;
	}

	const overview = overviewQuery.data;

	if (!overview.onboarding.onboardingCompleted) {
		return (
			<CareerTrackOnboardingFlow
				journey={{
					...journey.data,
					onboarding: overview.onboarding,
				}}
				enrollmentOverride={enrollment}
			/>
		);
	}

	const isAnalysisComplete =
		overview.diagnostic.lifecycleStatus === "completed" ||
		overview.diagnostic.analysisStatus === "completed";
	const isDiagnosticProcessing =
		overview.stage === "diagnostic_processing" ||
		overview.diagnostic.lifecycleStatus === "processing";
	const isDiagnosticFailed =
		overview.stage === "diagnostic_failed" ||
		overview.diagnostic.lifecycleStatus === "failed";

	const completionIndicators = [
		overview.onboarding.profileComplete ? "Profile complete" : null,
		overview.onboarding.cvUploaded ? "CV uploaded" : null,
		isAnalysisComplete ? "Skill Test completed" : null,
	].filter((label): label is string => Boolean(label));

	const handleRetryAnalysis = () => {
		retryAnalysis.mutate(enrollmentId, {
			onSuccess: () => {
				toast.success("Diagnostic analysis completed.");
				void overviewQuery.refetch();
			},
			onError: (err) => toast.error(getErrorMessage(err)),
		});
	};

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-2 sm:py-4">
			<header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
				<div className="flex items-center gap-4">
					<TrackIcon
						icon={overview.careerTrack.icon}
						size="md"
						variant="clean"
					/>
					<div className="min-w-0">
						<h1 className="truncate text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
							{overview.careerTrack.title}
						</h1>
						<p className="mt-0.5 text-sm text-muted-foreground">
							{overview.careerTrack.category}
						</p>
					</div>
				</div>

				{completionIndicators.length > 0 ? (
					<ul
						aria-label="Career Track completion status"
						className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground sm:gap-x-0 sm:divide-x sm:divide-border"
					>
						{completionIndicators.map((label) => (
							<li
								key={label}
								className="inline-flex items-center gap-2 sm:px-5 sm:first:pl-0 sm:last:pr-0"
							>
								<CheckIcon
									className="size-4 shrink-0 text-success"
									aria-hidden="true"
								/>
								<span>{label}</span>
							</li>
						))}
					</ul>
				) : null}
			</header>

			{isAnalysisComplete && overview.diagnosticSummary ? (
				<SkillTestCompletedSection
					diagnosticSummary={overview.diagnosticSummary}
					nextPreparationAction={overview.nextPreparationAction}
				/>
			) : isDiagnosticFailed ? (
				<section
					role="alert"
					aria-labelledby="skill-test-failed-heading"
					className="flex flex-col gap-5 border border-destructive/35 bg-destructive/5 p-6 sm:px-8 sm:py-7 lg:flex-row lg:items-center lg:justify-between"
				>
					<div className="flex items-start gap-4">
						<AlertTriangleIcon
							className="mt-1 size-5 shrink-0 text-destructive"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1.5">
							<p className="font-mono text-xs font-semibold tracking-[0.14em] text-destructive uppercase">
								Free Skill Test · Analysis failed
							</p>
							<h2
								id="skill-test-failed-heading"
								className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
							>
								{overview.nextPreparationAction?.heading ??
									"Finish analyzing your Skill Test"}
							</h2>
							<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
								{overview.nextPreparationAction?.description ??
									"Your answers are saved, but analysis could not complete. Retry analysis to generate your Skill-Gap Report."}
							</p>
						</div>
					</div>

					<div className="flex shrink-0 flex-wrap items-center gap-3">
						<Button
							type="button"
							size="xl"
							className="w-full sm:w-auto sm:px-6"
							disabled={retryAnalysis.isPending}
							onClick={handleRetryAnalysis}
						>
							{retryAnalysis.isPending ? (
								<Loader2Icon
									data-icon="inline-start"
									className="animate-spin"
									aria-hidden="true"
								/>
							) : (
								<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
							)}
							{retryAnalysis.isPending ? "Retrying…" : "Retry Analysis"}
						</Button>
						<Button
							asChild
							variant="outline"
							size="xl"
							className="w-full sm:w-auto"
						>
							<AppLink href={LEARNER_ROUTES.report}>View details</AppLink>
						</Button>
					</div>
				</section>
			) : isDiagnosticProcessing ? (
				<section
					role="status"
					aria-live="polite"
					aria-labelledby="skill-test-processing-heading"
					className="flex flex-col gap-5 border border-border bg-surface p-6 sm:px-8 sm:py-7 lg:flex-row lg:items-center lg:justify-between"
				>
					<div className="flex items-start gap-4">
						<Loader2Icon
							className="mt-1 size-5 shrink-0 animate-spin text-primary"
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-1.5">
							<p className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
								Free Skill Test · Analyzing
							</p>
							<h2
								id="skill-test-processing-heading"
								className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
							>
								Analyzing your Skill Test answers
							</h2>
							<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
								Your {overview.diagnostic.answeredCount} of{" "}
								{overview.diagnostic.totalQuestions} submitted answers are being
								reviewed. Your Skill-Gap Report, Initial Skill Map, and
								Preparation Priorities will appear here as soon as analysis
								finishes.
							</p>
						</div>
					</div>

					<div className="flex shrink-0 flex-wrap items-center gap-3">
						<Button asChild size="xl" className="w-full sm:w-auto sm:px-6">
							<AppLink href={LEARNER_ROUTES.report}>
								View Analysis Status
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</AppLink>
						</Button>
						<Button
							type="button"
							variant="outline"
							size="xl"
							className="w-full sm:w-auto"
							onClick={() => overviewQuery.refetch()}
						>
							Check status
						</Button>
					</div>
				</section>
			) : (
				(() => {
					const card = resolvePreTestCard(overview);
					return (
						<>
							<section
								aria-labelledby="skill-test-card-title"
								className="flex flex-col gap-6 bg-secondary/75 p-6 sm:px-8 sm:py-7 lg:flex-row lg:items-center lg:justify-between"
							>
								<div className="flex flex-col gap-2">
									<div className="flex flex-wrap items-center gap-3">
										<CompassIcon
											className="size-5 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<span className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
											{card.eyebrow}
										</span>
										<span className="border border-input bg-background/85 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
											{card.statusLabel}
										</span>
									</div>

									<h2
										id="skill-test-card-title"
										className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-[1.65rem]"
									>
										{card.title}
									</h2>

									<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
										{card.description}
									</p>

									<p className="mt-1.5 inline-flex items-center gap-2 text-xs text-muted-foreground sm:text-[13px]">
										<InfoIcon className="size-4 shrink-0" aria-hidden="true" />
										<span>{card.meta}</span>
									</p>
								</div>

								{card.ctaDisabled ? (
									<Button
										type="button"
										size="xl"
										disabled
										className="w-full shrink-0 sm:w-auto sm:px-7"
									>
										{card.ctaLabel}
									</Button>
								) : (
									<Button
										asChild
										size="xl"
										className="w-full shrink-0 sm:w-auto sm:px-7"
									>
										<AppLink href={card.ctaHref}>
											{card.ctaLabel}
											<ArrowRightIcon
												data-icon="inline-end"
												aria-hidden="true"
											/>
										</AppLink>
									</Button>
								)}
							</section>

							{overview.assessmentCoverage.length > 0 ? (
								<section
									aria-labelledby="test-covers-heading"
									className="flex flex-col gap-4"
								>
									<h2
										id="test-covers-heading"
										className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
									>
										What the test covers
									</h2>
									<AssessmentAreaGrid areas={overview.assessmentCoverage} />
								</section>
							) : null}

							{overview.expectedOutcomes.length > 0 ? (
								<section
									aria-labelledby="what-you-get-heading"
									className="flex flex-col gap-4"
								>
									<h2
										id="what-you-get-heading"
										className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
									>
										What you&apos;ll get
									</h2>
									<ul className="grid gap-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-border">
										{overview.expectedOutcomes.map((item) => {
											const Icon =
												OUTCOME_ICONS[item.id] ?? FileChartColumnIcon;
											return (
												<li
													key={item.id}
													className="flex items-center gap-3.5 py-1.5 sm:px-6 sm:first:pl-0 sm:last:pr-0"
												>
													<Icon
														className="size-6 shrink-0 stroke-[1.6] text-primary"
														aria-hidden="true"
													/>
													<span className="text-sm font-medium text-foreground sm:text-[15px]">
														{item.label}
													</span>
												</li>
											);
										})}
									</ul>
								</section>
							) : null}
						</>
					);
				})()
			)}
		</div>
	);
}

"use client";

import {
	ArrowRightIcon,
	CheckIcon,
	CompassIcon,
	FileChartColumnIcon,
	InfoIcon,
	LayersIcon,
	Loader2Icon,
	NetworkIcon,
} from "lucide-react";
import type { CareerTrack } from "@/api/contracts/career-track";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import AssessmentAreaGrid from "@/features/career-tracks/components/AssessmentAreaGrid";
import SkillTestCompletedSection from "@/features/career-tracks/components/SkillTestCompletedSection";
import TrackIcon from "@/features/career-tracks/components/TrackIcon";
import { useCareerTrack } from "@/features/career-tracks/hooks/use-career-tracks";
import CareerTrackOnboardingFlow from "@/features/learner/onboarding/components/CareerTrackOnboardingFlow";
import {
	useLearnerJourney,
	useSkillGapReport,
} from "@/features/learner/shared/hooks/use-learner-queries";
import { hasActivePaidPass, hasCompletedOnboarding } from "@/lib/learner-stage";

interface PreTestCardConfig {
	eyebrow: string;
	statusLabel: string;
	title: string;
	description: string;
	meta: string;
	ctaLabel: string;
	ctaHref: string;
}

function resolvePreTestCard(
	journey: LearnerJourney,
	track: CareerTrack,
): PreTestCardConfig {
	if (journey.stage === "diagnostic_in_progress") {
		return {
			eyebrow: "Free Skill Test",
			statusLabel: "In progress",
			title: track.assessmentHeadline,
			description: `You have answered ${journey.diagnostic.answeredCount} of ${journey.diagnostic.totalQuestions} questions${journey.diagnostic.flaggedCount > 0 ? ` (${journey.diagnostic.flaggedCount} flagged)` : ""}. Pick up right where you left off.`,
			meta: "One free attempt · Draft saved",
			ctaLabel: "Resume Skill Test",
			ctaHref: LEARNER_ROUTES.assessment,
		};
	}

	return {
		eyebrow: "Free Skill Test",
		statusLabel: "Not started",
		title: track.assessmentHeadline,
		description: "Find out what you know and where to focus your practice.",
		meta: "One free attempt",
		ctaLabel: "Start Skill Test",
		ctaHref: LEARNER_ROUTES.diagnose,
	};
}

const DELIVERABLES = [
	{
		id: "skill-gap-report",
		label: "Skill-Gap Report",
		icon: FileChartColumnIcon,
	},
	{
		id: "initial-skill-map",
		label: "Initial Skill Map",
		icon: NetworkIcon,
	},
	{
		id: "topics-to-practice",
		label: "Topics to practice first",
		icon: LayersIcon,
	},
] as const;

export default function MyCareerTrackView() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const onboardingDone = hasCompletedOnboarding(enrollment);
	const slug = onboardingDone ? (enrollment?.careerTrackSlug ?? "") : "";
	const track = useCareerTrack(slug);

	const diagnostic = journey.data?.diagnostic;
	const isAnalysisComplete =
		onboardingDone &&
		diagnostic?.status === "submitted" &&
		diagnostic.analysisStatus === "completed";
	const isDiagnosticProcessing =
		onboardingDone &&
		diagnostic?.status === "submitted" &&
		diagnostic.analysisStatus !== "completed";

	const report = useSkillGapReport(isAnalysisComplete);

	if (
		journey.isPending ||
		(onboardingDone && slug && track.isPending) ||
		(isAnalysisComplete && report.isPending)
	) {
		return <LoadingState />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	if (!onboardingDone || !enrollment) {
		return <CareerTrackOnboardingFlow journey={journey.data} />;
	}

	if (track.isError || !track.data) {
		return <ErrorState onRetry={() => track.refetch()} />;
	}

	if (isAnalysisComplete && (report.isError || !report.data)) {
		return <ErrorState onRetry={() => report.refetch()} />;
	}

	const data = track.data;
	const completionIndicators = [
		enrollment.onboarding.profileCompletedAt ? "Profile complete" : null,
		enrollment.onboarding.cvUploadedAt ? "CV uploaded" : null,
		isAnalysisComplete ? "Skill Test completed" : null,
	].filter((label): label is string => Boolean(label));

	const activePass =
		journey.data.subscription?.hasActivePaidPass ??
		hasActivePaidPass(enrollment);
	const pendingPayment = journey.data.subscription?.pendingPayment ?? null;
	const upgradeHref = pendingPayment
		? `${LEARNER_ROUTES.checkoutPayment}?paymentId=${encodeURIComponent(pendingPayment.id)}`
		: LEARNER_ROUTES.checkout;

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-2 sm:py-4">
			<header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
				<div className="flex items-center gap-4">
					<TrackIcon icon={data.icon} size="md" variant="clean" />
					<div className="min-w-0">
						<h1 className="truncate text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
							{data.title}
						</h1>
						<p className="mt-0.5 text-sm text-muted-foreground">
							{data.category}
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

			{isAnalysisComplete && report.data ? (
				<SkillTestCompletedSection
					report={report.data}
					track={data}
					showUpgradeCta={!activePass}
					upgradeHref={upgradeHref}
				/>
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
								Your {journey.data.diagnostic.answeredCount} of{" "}
								{journey.data.diagnostic.totalQuestions} submitted answers are
								being reviewed. Your Skill-Gap Report, Initial Skill Map, and
								Preparation Priorities will appear here as soon as analysis
								finishes.
							</p>
						</div>
					</div>

					<Button
						type="button"
						variant="outline"
						size="xl"
						className="w-full shrink-0 sm:w-auto"
						onClick={() => journey.refetch()}
					>
						Check status
					</Button>
				</section>
			) : (
				(() => {
					const card = resolvePreTestCard(journey.data, data);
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

								<Button
									asChild
									size="xl"
									className="w-full shrink-0 sm:w-auto sm:px-7"
								>
									<AppLink href={card.ctaHref}>
										{card.ctaLabel}
										<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
									</AppLink>
								</Button>
							</section>

							{data.assessmentAreas.length > 0 ? (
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
									<AssessmentAreaGrid areas={data.assessmentAreas} />
								</section>
							) : null}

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
									{DELIVERABLES.map((item) => {
										const Icon = item.icon;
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
						</>
					);
				})()
			)}
		</div>
	);
}

import {
	ArrowRightIcon,
	AwardIcon,
	SparklesIcon,
	TargetIcon,
	ZapIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";
import DashboardMetricStrip, {
	type DashboardMetricItem,
} from "./DashboardMetricStrip";
import DashboardRightRail from "./DashboardRightRail";
import JourneyChecklist, { buildChecklist } from "./JourneyChecklist";
import OverviewGreeting from "./OverviewGreeting";
import PlanSummary from "./PlanSummary";
import PreparationJourneyStepper from "./PreparationJourneyStepper";
import PrimaryActionPanel, { onPrimaryButton } from "./PrimaryActionPanel";

/** State B: free learner who has finished onboarding and is ready, taking, or analyzing the Skill Test. */
export default function PreDiagnosticOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const { diagnostic } = journey;
	const isProcessing =
		journey.stage === "diagnostic_processing" ||
		diagnostic.lifecycleStatus === "processing";
	const isFailed =
		journey.stage === "diagnostic_failed" ||
		diagnostic.lifecycleStatus === "failed";
	const inProgress =
		!isProcessing &&
		!isFailed &&
		(journey.stage === "diagnostic_in_progress" ||
			diagnostic.status === "draft");
	const checklist = buildChecklist(journey);
	const doneSteps = checklist.filter((i) => i.done).length;
	const setupPct = Math.round((doneSteps / checklist.length) * 100);

	const skillTestValue = isProcessing
		? "Analyzing"
		: isFailed
			? "Retry"
			: inProgress
				? `${diagnostic.answeredCount}/${diagnostic.totalQuestions}`
				: "Ready";
	const skillTestHref =
		isProcessing || isFailed
			? LEARNER_ROUTES.report
			: inProgress
				? LEARNER_ROUTES.assessment
				: LEARNER_ROUTES.diagnose;

	const metrics: DashboardMetricItem[] = [
		{
			label: "Setup Progress",
			value: `${setupPct}%`,
			icon: TargetIcon,
			href: skillTestHref,
			accent: "primary",
		},
		{
			label: "Skill Test",
			value: skillTestValue,
			icon: ZapIcon,
			href: skillTestHref,
			accent: "highlight",
		},
		{
			label: "Current Plan",
			value: "Free",
			icon: SparklesIcon,
			href: LEARNER_ROUTES.subscription,
			accent: "primary",
		},
		{
			label: "Skill Verification",
			value: "0",
			icon: AwardIcon,
			href: LEARNER_ROUTES.readiness,
			accent: "success",
		},
	];

	const panelTitle = isProcessing
		? "Analyzing your Skill Test answers"
		: isFailed
			? "Finish analyzing your Skill Test"
			: inProgress
				? "Resume your Skill Test"
				: "Continue your preparation";
	const panelDescription = isProcessing
		? `Your ${diagnostic.answeredCount} of ${diagnostic.totalQuestions} submitted answers are being analyzed. Check analysis status to view your Skill-Gap Report as soon as it is ready.`
		: isFailed
			? "Your answers are safely saved, but diagnostic analysis could not complete. Retry analysis to generate your Skill-Gap Report."
			: inProgress
				? "Your answers are saved. Pick up right from where you left off."
				: `Take a free Skill Test (~25 min, untimed) to check your current ${journey.careerTrack?.title ?? ""} level and generate your Skill-Gap Report.`;
	const panelCtaLabel = isProcessing
		? "View Analysis Status"
		: isFailed
			? "Retry Analysis"
			: inProgress
				? "Resume Skill Test"
				: "Take Skill Test";

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description={
						isProcessing
							? "Your Skill Test has been submitted and is currently being analyzed."
							: isFailed
								? "Your Skill Test answers are saved. Retry analysis to view your results."
								: "Your setup is complete. Take your free Skill Test to check your current level and get a personalized preparation plan."
					}
				/>

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow={
						isProcessing
							? "Analysis in Progress"
							: isFailed
								? "Action Required"
								: "Next Step"
					}
					title={panelTitle}
					description={panelDescription}
					aside={
						inProgress ? (
							<div className="flex max-w-xs flex-col gap-2 pt-1">
								<Progress
									value={
										(diagnostic.answeredCount /
											Math.max(diagnostic.totalQuestions, 1)) *
										100
									}
									className="h-1.5 bg-white/20 [&>*]:bg-white"
									aria-label="Skill Test progress"
								/>
								<span className="font-mono text-xs text-white/75">
									{diagnostic.answeredCount} of {diagnostic.totalQuestions}{" "}
									answered
								</span>
							</div>
						) : null
					}
					actions={
						<Button asChild size="xl" className={onPrimaryButton}>
							<AppLink href={skillTestHref}>
								{panelCtaLabel}
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					}
				/>

				<PreparationJourneyStepper journey={journey} />

				<div className="grid gap-6 lg:grid-cols-2">
					<div className="border border-border bg-background p-5">
						<JourneyChecklist journey={journey} title="Upcoming Steps" />
					</div>
					<section
						aria-labelledby="plan-title"
						className="flex flex-col gap-4 border border-border bg-background p-5"
					>
						<h2
							id="plan-title"
							className="text-sm font-semibold text-foreground"
						>
							Your Plan &amp; Access
						</h2>
						<PlanSummary journey={journey} />
					</section>
				</div>
			</div>

			<DashboardRightRail journey={journey} />
		</div>
	);
}

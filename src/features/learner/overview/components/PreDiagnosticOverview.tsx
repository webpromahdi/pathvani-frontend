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

/** State B: free learner who has finished onboarding but not submitted the Skill Test. */
export default function PreDiagnosticOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const { diagnostic } = journey;
	const inProgress = diagnostic.status === "draft";
	const checklist = buildChecklist(journey);
	const doneSteps = checklist.filter((i) => i.done).length;
	const setupPct = Math.round((doneSteps / checklist.length) * 100);

	const metrics: DashboardMetricItem[] = [
		{
			label: "Setup Progress",
			value: `${setupPct}%`,
			icon: TargetIcon,
			href: LEARNER_ROUTES.diagnose,
			accent: "primary",
		},
		{
			label: "Skill Test",
			value: inProgress
				? `${diagnostic.answeredCount}/${diagnostic.totalQuestions}`
				: "Ready",
			icon: ZapIcon,
			href: inProgress ? LEARNER_ROUTES.assessment : LEARNER_ROUTES.diagnose,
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

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description="Your setup is complete. Take your free Skill Test to check your current level and get a personalized preparation plan."
				/>

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow="Next Step"
					title={
						inProgress ? "Resume your Skill Test" : "Continue your preparation"
					}
					description={
						inProgress
							? "Your answers are saved. Pick up right from where you left off."
							: `Take a free Skill Test (~25 min, untimed) to check your current ${journey.careerTrack?.title ?? ""} level and generate your Skill-Gap Report.`
					}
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
							<AppLink
								href={
									inProgress
										? LEARNER_ROUTES.assessment
										: LEARNER_ROUTES.diagnose
								}
							>
								{inProgress ? "Resume Skill Test" : "Take Skill Test"}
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

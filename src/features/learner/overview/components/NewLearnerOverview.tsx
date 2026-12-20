import {
	ArrowRightIcon,
	AwardIcon,
	ClockIcon,
	SparklesIcon,
	TargetIcon,
	ZapIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { getOnboardingRoute } from "@/lib/learner-stage";
import DashboardMetricStrip, {
	type DashboardMetricItem,
} from "./DashboardMetricStrip";
import DashboardRightRail from "./DashboardRightRail";
import JourneyChecklist, { buildChecklist } from "./JourneyChecklist";
import OverviewGreeting from "./OverviewGreeting";
import PreparationJourneyStepper from "./PreparationJourneyStepper";
import PrimaryActionPanel, { onPrimaryButton } from "./PrimaryActionPanel";

/** State A: registered learner who has not finished onboarding. */
export default function NewLearnerOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const started = journey.stage !== "select_track";
	const checklist = buildChecklist(journey);
	const doneSteps = checklist.filter((item) => item.done).length;
	const setupPct = Math.round((doneSteps / checklist.length) * 100);
	const onboardingHref = getOnboardingRoute(journey.stage);

	const metrics: DashboardMetricItem[] = [
		{
			label: "Setup Progress",
			value: `${setupPct}%`,
			icon: TargetIcon,
			href: onboardingHref,
			accent: "primary",
		},
		{
			label: "Steps Done",
			value: `${doneSteps}/${checklist.length}`,
			icon: ZapIcon,
			href: onboardingHref,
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
			label: "Skill Test",
			value: "Locked",
			icon: AwardIcon,
			href: LEARNER_ROUTES.diagnose,
			accent: "success",
		},
	];

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description="Keep building your skills and move closer to your career goal. Complete setup to unlock your free Skill Test."
				/>

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow={started ? "Continue Setup" : "Next Step"}
					title={
						started
							? "Finish setting up your profile"
							: "Choose your Career Track"
					}
					description={
						started
							? `You're preparing for ${journey.careerTrack?.title ?? "your Career Track"}. Complete the remaining setup steps to unlock your free Skill Test.`
							: "Pick the role you're preparing for. Your Skill Test, Skill-Gap Report and preparation plan are built around it."
					}
					actions={
						<Button asChild size="xl" className={onPrimaryButton}>
							<AppLink href={onboardingHref}>
								{started ? "Continue Setup" : "Select Career Track"}
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					}
				/>

				<PreparationJourneyStepper journey={journey} />

				<div className="grid gap-6 lg:grid-cols-2">
					<div className="border border-border bg-background p-5">
						<JourneyChecklist journey={journey} title="Upcoming Tasks" />
					</div>

					<section
						aria-labelledby="onboarding-highlights-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="onboarding-highlights-title"
								className="flex items-center gap-2 text-sm font-semibold text-foreground"
							>
								<ClockIcon className="size-4 text-primary" aria-hidden="true" />
								What Happens Next
							</h2>
						</div>
						<ol className="flex flex-1 flex-col divide-y divide-border">
							{[
								{
									title: "Select your target Career Track",
									detail:
										"Personalizes your Skill Test, Skill Map, and weekly Sprints.",
								},
								{
									title: "Complete profile & upload CV",
									detail:
										"Helps tailor recommendations to your current experience.",
								},
								{
									title: "Take your free Skill Test",
									detail:
										"Reveals strengths, priority skill gaps, and your baseline Skill-Gap Report.",
								},
							].map((item) => (
								<li
									key={item.title}
									className="flex items-start gap-3 px-5 py-3.5"
								>
									<span
										aria-hidden="true"
										className="mt-1.5 size-2 shrink-0 bg-highlight"
									/>
									<div className="min-w-0 flex-1">
										<p className="text-sm font-medium text-foreground">
											{item.title}
										</p>
										<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
											{item.detail}
										</p>
									</div>
								</li>
							))}
						</ol>
					</section>
				</div>
			</div>

			<DashboardRightRail journey={journey} />
		</div>
	);
}

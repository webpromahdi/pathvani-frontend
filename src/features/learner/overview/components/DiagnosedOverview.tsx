import {
	ArrowRightIcon,
	AwardIcon,
	ClockIcon,
	ListTodoIcon,
	SparklesIcon,
	TargetIcon,
	ZapIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import ProficiencyBadge from "@/features/learner/diagnose/components/ProficiencyBadge";
import { proficiencyMeta } from "@/features/learner/diagnose/proficiency";
import { useSkillGapReport } from "@/features/learner/shared/hooks/use-learner-queries";
import { cn } from "@/lib/utils";
import DashboardMetricStrip, {
	type DashboardMetricItem,
} from "./DashboardMetricStrip";
import DashboardRightRail from "./DashboardRightRail";
import OverviewGreeting from "./OverviewGreeting";
import PreparationJourneyStepper from "./PreparationJourneyStepper";
import PrimaryActionPanel, {
	onPrimaryButton,
	onPrimaryOutlineButton,
} from "./PrimaryActionPanel";

/** State C: free learner with a submitted Skill Test and Skill-Gap Report. */
export default function DiagnosedOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const enrollmentId = journey.enrollment?.id ?? journey.enrollmentId ?? null;
	const report = useSkillGapReport(enrollmentId, Boolean(enrollmentId));
	if (report.isPending) return <LoadingState />;
	if (report.isError || !report.data) {
		return <ErrorState onRetry={() => report.refetch()} />;
	}

	const data = report.data;
	const focus = data.priorities[0];
	const pendingPayment = journey.subscription?.pendingPayment ?? null;
	const passCtaHref = LEARNER_ROUTES.subscription;

	const assessedSkills = data.skills.filter((s) => s.estimate !== null);
	const averageEstimate =
		assessedSkills.length > 0
			? Math.round(
					assessedSkills.reduce((sum, s) => sum + (s.estimate ?? 0), 0) /
						assessedSkills.length,
				)
			: null;

	const metrics: DashboardMetricItem[] = [
		{
			label: "Baseline Avg",
			value: averageEstimate !== null ? `${averageEstimate}%` : "—",
			icon: TargetIcon,
			href: LEARNER_ROUTES.report,
			accent: "primary",
		},
		{
			label: "Skills Assessed",
			value: `${assessedSkills.length}/${data.skills.length}`,
			icon: ZapIcon,
			href: LEARNER_ROUTES.skillMap,
			accent: "highlight",
		},
		{
			label: "Focus Areas",
			value: `${data.priorities.length}`,
			icon: SparklesIcon,
			href: LEARNER_ROUTES.reportSection("priorities"),
			accent: "primary",
		},
		{
			label: "Skill Check",
			value: "Done",
			icon: AwardIcon,
			href: LEARNER_ROUTES.report,
			accent: "success",
		},
	];

	return (
		<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
			<div className="flex min-w-0 flex-col gap-6">
				<OverviewGreeting
					name={journey.learner.fullName}
					description={`Your Skill Test is complete. Here's where to focus first as you prepare for ${journey.careerTrack?.title ?? "your role"}.`}
				/>

				{pendingPayment ? (
					<div
						role="status"
						className="flex flex-col gap-3 border border-warning/40 bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<div className="flex items-start gap-3">
							<ClockIcon
								className="mt-0.5 size-4 shrink-0 text-warning"
								aria-hidden="true"
							/>
							<div className="text-sm/relaxed">
								<p className="font-medium text-foreground">
									Pending 3-Month Pass transaction ({pendingPayment.providerRef}
									)
								</p>
								<p className="text-xs text-muted-foreground">
									Paid preparation activates only after payment verification
									completes.
								</p>
							</div>
						</div>
						<Button asChild variant="outline" size="lg" className="shrink-0">
							<AppLink href={passCtaHref}>Check Payment</AppLink>
						</Button>
					</div>
				) : null}

				<DashboardMetricStrip items={metrics} />

				<PrimaryActionPanel
					eyebrow="Recommended Focus"
					title={focus?.title ?? "Review your Skill Test Results"}
					description={focus ? focus.whatToImprove : data.summary}
					actions={
						<>
							<Button asChild size="xl" className={onPrimaryButton}>
								<AppLink href={LEARNER_ROUTES.reportSection("priorities")}>
									View Skill Test Results
									<ArrowRightIcon data-icon="inline-end" />
								</AppLink>
							</Button>
							<Button
								asChild
								variant="outline"
								size="xl"
								className={onPrimaryOutlineButton}
							>
								<AppLink href={passCtaHref}>
									{pendingPayment
										? "Complete Pending Payment"
										: "Select 3-Month Pass"}
								</AppLink>
							</Button>
						</>
					}
				/>

				<PreparationJourneyStepper journey={journey} />

				<div className="grid gap-6 lg:grid-cols-2">
					{/* Skill Assessment Summary Card */}
					<section
						aria-labelledby="summary-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="summary-title"
								className="flex items-center gap-2 text-sm font-semibold text-foreground"
							>
								<ListTodoIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								Initial Skill Assessment
							</h2>
							<AppLink
								href={LEARNER_ROUTES.report}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								View Report
							</AppLink>
						</div>
						<ul className="divide-y divide-border">
							{data.skills.map((skill) => (
								<li
									key={skill.skillId}
									className="flex flex-col gap-2 px-5 py-3.5"
								>
									<div className="flex items-center justify-between gap-3">
										<span className="truncate text-sm font-medium text-foreground">
											{skill.skillName}
										</span>
										<ProficiencyBadge level={skill.proficiency} />
									</div>
									<span className="h-1.5 w-full bg-muted" aria-hidden="true">
										{skill.estimate !== null ? (
											<span
												className={cn(
													"block h-full",
													proficiencyMeta[skill.proficiency].bar,
												)}
												style={{ width: `${skill.estimate}%` }}
											/>
										) : null}
									</span>
								</li>
							))}
						</ul>
						<p className="border-t border-border bg-surface/50 px-5 py-2.5 text-[11px] text-muted-foreground">
							Skill Test estimate only. Not a Readiness Score.
						</p>
					</section>

					{/* Top Preparation Priorities Card */}
					<section
						aria-labelledby="priorities-title"
						className="flex flex-col border border-border bg-background"
					>
						<div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
							<h2
								id="priorities-title"
								className="flex items-center gap-2 text-sm font-semibold text-foreground"
							>
								<ClockIcon className="size-4 text-primary" aria-hidden="true" />
								Top Preparation Priorities
							</h2>
							<AppLink
								href={LEARNER_ROUTES.reportSection("priorities")}
								className="text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								View All
							</AppLink>
						</div>
						{data.priorities.length > 0 ? (
							<ol className="flex flex-1 flex-col divide-y divide-border">
								{data.priorities.slice(0, 3).map((item) => (
									<li
										key={item.id}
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
												{item.practiceNext}
											</p>
										</div>
									</li>
								))}
							</ol>
						) : (
							<p className="flex-1 px-5 py-4 text-xs/relaxed text-muted-foreground">
								{data.answeredCount === 0
									? "No questions were answered, so no preparation priorities were ranked."
									: "Open your Skill Test Results to review assessed coverage and any unassessed areas."}
							</p>
						)}
						<div className="border-t border-border bg-surface/50 px-5 py-3">
							<AppLink
								href={passCtaHref}
								className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
							>
								Turn priorities into weekly Sprints
								<ArrowRightIcon className="size-3.5" aria-hidden="true" />
							</AppLink>
						</div>
					</section>
				</div>
			</div>

			<DashboardRightRail
				journey={journey}
				skillTestAverage={averageEstimate}
			/>
		</div>
	);
}

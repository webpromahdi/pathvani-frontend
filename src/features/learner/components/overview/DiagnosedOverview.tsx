import { ArrowRightIcon, ClockIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import ProficiencyBadge from "@/features/diagnose/components/ProficiencyBadge";
import { proficiencyMeta } from "@/features/diagnose/proficiency";
import { useSkillGapReport } from "@/features/learner/hooks/use-learner-queries";
import { formatCurrency } from "@/lib/format";
import { subscriptionPlanConfig } from "@/lib/learner-config";
import { LEARNER_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { LearnerJourney } from "@/types/learner";
import OverviewGreeting from "./OverviewGreeting";
import PrimaryActionPanel, {
	onPrimaryButton,
	onPrimaryOutlineButton,
} from "./PrimaryActionPanel";

/** State C: free learner with a submitted diagnostic and Skill-Gap Report. */
export default function DiagnosedOverview({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const report = useSkillGapReport();
	if (report.isPending) return <LoadingState />;
	if (report.isError) return <ErrorState onRetry={() => report.refetch()} />;

	const data = report.data;
	const [focus] = data.priorities;
	const pendingPayment = journey.subscription?.pendingPayment ?? null;
	const passCtaHref = pendingPayment
		? `${LEARNER_ROUTES.checkoutPayment}?paymentId=${encodeURIComponent(pendingPayment.id)}`
		: LEARNER_ROUTES.checkout;

	return (
		<div className="flex flex-col gap-10">
			<OverviewGreeting
				name={journey.learner.fullName}
				description={`Your diagnostic is complete. Here's where to focus first as you prepare for ${journey.careerTrack?.title ?? "your role"}.`}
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
								Pending 3-Month Pass transaction ({pendingPayment.providerRef})
							</p>
							<p className="text-muted-foreground">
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

			<PrimaryActionPanel
				eyebrow="Recommended focus"
				title={focus?.title ?? "Review your Skill-Gap Report"}
				description={focus ? focus.whatToImprove : data.summary}
				actions={
					<>
						<Button asChild size="xl" className={onPrimaryButton}>
							<AppLink href={`${LEARNER_ROUTES.report}#priorities`}>
								View Preparation Plan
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

			<div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
				<section
					aria-labelledby="summary-title"
					className="flex flex-col gap-4 lg:col-span-7"
				>
					<div className="flex items-baseline justify-between gap-3">
						<h2 id="summary-title" className="text-base font-semibold">
							Initial skill assessment
						</h2>
						<AppLink
							href={LEARNER_ROUTES.report}
							className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
						>
							View Skill-Gap Report
						</AppLink>
					</div>
					<ul className="divide-y border-y">
						{data.skills.map((skill) => (
							<li
								key={skill.skillId}
								className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)_9.5rem]"
							>
								<span className="text-sm font-medium text-foreground">
									{skill.skillName}
								</span>
								<span
									className="col-span-2 row-start-2 h-1.5 bg-muted sm:col-span-1 sm:row-start-auto"
									aria-hidden="true"
								>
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
								<ProficiencyBadge
									level={skill.proficiency}
									className="justify-self-end"
								/>
							</li>
						))}
					</ul>
					<p className="text-xs text-muted-foreground">
						Diagnostic estimate only. Not a Readiness Score.
					</p>
				</section>

				<section
					aria-labelledby="priorities-title"
					className="flex flex-col gap-4 lg:col-span-5"
				>
					<h2 id="priorities-title" className="text-base font-semibold">
						Top preparation priorities
					</h2>
					<ol className="flex flex-col divide-y border-y">
						{data.priorities.slice(0, 3).map((priority, index) => (
							<li key={priority.id} className="flex gap-4 py-3.5">
								<span className="font-mono text-sm font-semibold text-primary">
									{index + 1}
								</span>
								<div className="flex flex-col gap-0.5">
									<span className="text-sm font-medium text-foreground">
										{priority.title}
									</span>
									<span className="text-[13px]/relaxed text-muted-foreground">
										{priority.practiceNext}
									</span>
								</div>
							</li>
						))}
					</ol>
				</section>
			</div>

			<section
				aria-labelledby="pass-title"
				className="flex flex-col gap-4 border-l-2 border-primary bg-surface p-6 sm:flex-row sm:items-center sm:justify-between"
			>
				<div className="flex max-w-2xl flex-col gap-1">
					<h2 id="pass-title" className="text-base font-semibold">
						Continue with the 3-Month Pass ·{" "}
						<span className="font-mono">
							{formatCurrency(
								subscriptionPlanConfig.priceBdt,
								subscriptionPlanConfig.currency,
							)}
						</span>{" "}
						<span className="text-xs font-normal text-highlight-strong">
							(Illustrative price)
						</span>
					</h2>
					<p className="text-sm/relaxed text-muted-foreground">
						Turn this report into personalized weekly Sprints, automatic Batch
						membership, and structured preparation. One-time payment for{" "}
						{subscriptionPlanConfig.durationDays} days with no automatic
						renewal.
					</p>
				</div>
				<Button asChild size="xl" className="shrink-0">
					<AppLink href={passCtaHref}>
						{pendingPayment ? "Resume Payment" : "Select 3-Month Pass"}
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</section>
		</div>
	);
}

"use client";

import { ArrowRightIcon, CalendarIcon, InfoIcon } from "lucide-react";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import ClientRedirect from "@/components/shared/ClientRedirect";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import PriorityList from "@/features/learner/diagnose/components/PriorityList";
import SkillBreakdown from "@/features/learner/diagnose/components/SkillBreakdown";
import SkillSummaryChart from "@/features/learner/diagnose/components/SkillSummaryChart";
import StrengthsAndGaps from "@/features/learner/diagnose/components/StrengthsAndGaps";
import {
	useLearnerJourney,
	useSkillGapReport,
} from "@/features/learner/shared/hooks/use-learner-queries";

function ReportSection({
	id,
	eyebrow,
	title,
	children,
}: {
	id: string;
	eyebrow: string;
	title: string;
	children: ReactNode;
}) {
	return (
		<section
			id={id}
			aria-labelledby={`${id}-title`}
			className="flex scroll-mt-24 flex-col gap-6 border-t pt-10"
		>
			<div className="flex flex-col gap-1">
				<p className="font-mono text-xs text-highlight-strong">{eyebrow}</p>
				<h2
					id={`${id}-title`}
					className="text-2xl font-semibold text-foreground"
				>
					{title}
				</h2>
			</div>
			{children}
		</section>
	);
}

export default function SkillGapReportView() {
	const journey = useLearnerJourney();
	const submitted = journey.data?.diagnostic.status === "submitted";
	const report = useSkillGapReport(submitted);

	if (journey.isPending || (submitted && report.isPending))
		return <LoadingState label="Loading your report" />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;
	if (!submitted) return <ClientRedirect to={LEARNER_ROUTES.diagnose} />;
	if (report.isError || !report.data)
		return <ErrorState onRetry={() => report.refetch()} />;

	const data = report.data;
	const stage = journey.data.stage;
	const isActivePaid = stage === "paid_active" || stage === "paid_new";
	const isExpired = stage === "paid_expired";
	const pendingPayment = journey.data.subscription?.pendingPayment ?? null;
	const completed = new Date(data.completedAt).toLocaleDateString([], {
		dateStyle: "long",
	});

	return (
		<article className="flex flex-col gap-12">
			<div className="flex flex-col gap-6">
				<WorkspacePageHeader
					eyebrow={journey.data.careerTrack?.title ?? "Skill Check"}
					title="Skill-Gap Report"
					description={data.summary}
					actions={
						<Button asChild variant="outline" size="xl">
							<AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
						</Button>
					}
				/>
				<dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
					<div className="flex items-center gap-2">
						<CalendarIcon
							className="size-4 text-muted-foreground"
							aria-hidden="true"
						/>
						<dt className="text-muted-foreground">Completed</dt>
						<dd className="font-medium text-foreground">{completed}</dd>
					</div>
					<div className="flex items-center gap-2">
						<dt className="text-muted-foreground">Status</dt>
						<dd className="border border-primary/30 bg-secondary px-2 py-0.5 text-xs font-medium text-primary">
							Initial Skill Test estimate
						</dd>
					</div>
				</dl>
				<p className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-sm/relaxed text-foreground">
					<InfoIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					This report is an initial Skill Test estimate from one assessment. It
					is not professional verification and does not represent a Readiness
					Score.
				</p>
				<PrototypeNote>
					<p>
						Prototype: this report is produced by deterministic sample rules
						from your answers, standing in for the AI Gateway. It is not a live
						AI evaluation.
					</p>
				</PrototypeNote>
			</div>

			<ReportSection
				id="summary"
				eyebrow="01"
				title="Initial assessment summary"
			>
				<SkillSummaryChart skills={data.skills} />
			</ReportSection>

			<ReportSection id="skills" eyebrow="02" title="Skill breakdown">
				<SkillBreakdown skills={data.skills} />
			</ReportSection>

			<ReportSection id="strengths" eyebrow="03" title="Strengths and gaps">
				<StrengthsAndGaps report={data} />
			</ReportSection>

			<ReportSection
				id="priorities"
				eyebrow="04"
				title="Recommended preparation priorities"
			>
				<PriorityList priorities={data.priorities} />
			</ReportSection>

			<section
				aria-labelledby="next-title"
				className="flex flex-col gap-6 border border-brand-purple bg-brand-purple px-6 py-10 text-brand-white sm:px-10 lg:flex-row lg:items-center lg:justify-between dark:border-primary/30"
			>
				<div className="flex max-w-xl flex-col gap-2">
					<h2 id="next-title" className="text-2xl font-semibold">
						{stage === "paid_new"
							? "Your 3-Month Pass is active"
							: isActivePaid
								? "Your preparation is underway"
								: isExpired
									? "Your 3-Month Pass has expired"
									: "Turn these priorities into a weekly Sprint"}
					</h2>
					<p className="text-[15px]/relaxed text-white/80">
						{stage === "paid_new"
							? "Set up your weekly Sprint to turn this Skill-Gap Report into structured study days."
							: isActivePaid
								? "Your 3-Month Pass uses this report to shape your weekly Sprints."
								: isExpired
									? "Your Skill-Gap Report and historical progress remain preserved. Renew your 3-Month Pass to continue active preparation."
									: "The 3-Month Pass turns this report into personalized weekly Sprints, structured practice, and Batch membership. One-time payment, no automatic renewal."}
					</p>
				</div>
				<div className="flex flex-col gap-3 sm:flex-row">
					{stage === "paid_new" ? (
						<Button
							asChild
							size="xl"
							className="bg-brand-white text-brand-purple hover:bg-brand-white/90"
						>
							<AppLink href={LEARNER_ROUTES.sprint}>
								Set Up Your Sprint
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : isActivePaid ? (
						<Button
							asChild
							size="xl"
							className="bg-brand-white text-brand-purple hover:bg-brand-white/90"
						>
							<AppLink href={LEARNER_ROUTES.sprint}>
								Open Weekly Sprint
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : isExpired ? (
						<Button
							asChild
							size="xl"
							className="bg-brand-white text-brand-purple hover:bg-brand-white/90"
						>
							<AppLink href={LEARNER_ROUTES.checkout}>
								Renew Preparation Access
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : pendingPayment ? (
						<Button
							asChild
							size="xl"
							className="bg-brand-white text-brand-purple hover:bg-brand-white/90"
						>
							<AppLink
								href={`${LEARNER_ROUTES.checkoutPayment}?paymentId=${encodeURIComponent(pendingPayment.id)}`}
							>
								Complete Pending Payment
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : (
						<Button
							asChild
							size="xl"
							className="bg-brand-white text-brand-purple hover:bg-brand-white/90"
						>
							<AppLink href={LEARNER_ROUTES.checkout}>
								Select 3-Month Pass
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					)}
					<Button
						asChild
						variant="outline"
						size="xl"
						className="border-brand-white/30 bg-transparent text-brand-white hover:bg-brand-white/10 hover:text-brand-white"
					>
						<AppLink href={LEARNER_ROUTES.home}>Return to Dashboard</AppLink>
					</Button>
				</div>
			</section>
		</article>
	);
}

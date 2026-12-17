"use client";

import { ArrowRightIcon, CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import SkillHierarchy from "@/features/career-tracks/components/SkillHierarchy";
import TrackIcon from "@/features/career-tracks/components/TrackIcon";
import { useCareerTrack } from "@/features/career-tracks/hooks/use-career-tracks";
import ProficiencyBadge from "@/features/learner/diagnose/components/ProficiencyBadge";
import {
	useLearnerJourney,
	useSkillGapReport,
} from "@/features/learner/shared/hooks/use-learner-queries";
import { getOnboardingRoute } from "@/lib/learner-stage";

const diagnosticStatusLabel = {
	not_started: "Not started",
	draft: "In progress",
	submitted: "Completed",
};

export default function MyCareerTrackView() {
	const journey = useLearnerJourney();
	const slug = journey.data?.enrollment?.careerTrackSlug ?? "";
	const track = useCareerTrack(slug);
	const submitted = journey.data?.diagnostic.status === "submitted";
	const report = useSkillGapReport(submitted);

	if (journey.isPending || (slug && track.isPending)) return <LoadingState />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	if (!journey.data.enrollment) {
		return (
			<div className="flex max-w-2xl flex-col gap-6 py-6">
				<WorkspacePageHeader
					eyebrow="My Career Track"
					title="You haven't chosen a Career Track yet"
					description="Choose the role you're preparing for to see its competencies, curriculum and preparation objectives."
				/>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={getOnboardingRoute(journey.data.stage)}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</div>
		);
	}
	if (track.isError || !track.data)
		return <ErrorState onRetry={() => track.refetch()} />;

	const data = track.data;
	const { enrollment, diagnostic } = journey.data;
	const skillResult = (skillId: string) =>
		report.data?.skills.find((skill) => skill.skillId === skillId);

	const enrollmentRows: Array<{ label: string; value: ReactNode }> = [
		{
			label: "Enrolled",
			value: new Date(enrollment.enrolledAt).toLocaleDateString([], {
				dateStyle: "medium",
			}),
		},
		{
			label: "Access tier",
			value:
				enrollment.accessTier === "paid_pass"
					? journey.data.subscription?.isPassExpired
						? "3-Month Pass (Expired)"
						: "3-Month Pass"
					: "Free · Skill Check",
		},
		{
			label: "Skill Test",
			value: submitted ? (
				<AppLink
					href={LEARNER_ROUTES.report}
					className="text-primary underline-offset-4 hover:underline"
				>
					Completed · View report
				</AppLink>
			) : (
				<AppLink
					href={LEARNER_ROUTES.diagnose}
					className="text-primary underline-offset-4 hover:underline"
				>
					{diagnosticStatusLabel[diagnostic.status]}
				</AppLink>
			),
		},
	];

	return (
		<div className="flex flex-col gap-12">
			<div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-8">
				<TrackIcon icon={data.icon} size="lg" />
				<WorkspacePageHeader
					eyebrow={`My Career Track · ${data.level}`}
					title={data.title}
					description={data.overview}
				/>
			</div>

			<dl className="grid gap-px border bg-border sm:grid-cols-3">
				{enrollmentRows.map(({ label, value }) => (
					<div key={label} className="flex flex-col gap-1 bg-background p-5">
						<dt className="text-xs text-muted-foreground">{label}</dt>
						<dd className="text-sm font-medium text-foreground">{value}</dd>
					</div>
				))}
			</dl>

			<div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
				<section
					aria-labelledby="competencies-title"
					className="flex flex-col gap-4"
				>
					<h2 id="competencies-title" className="text-lg font-semibold">
						Expected professional competencies
					</h2>
					<ul className="flex flex-col divide-y border-y">
						{data.competencies.map((item) => (
							<li
								key={item}
								className="flex gap-3 py-3 text-[15px]/relaxed text-foreground"
							>
								<CheckIcon
									className="mt-1 size-4 shrink-0 text-primary"
									aria-hidden="true"
								/>
								{item}
							</li>
						))}
					</ul>
				</section>
				<section
					aria-labelledby="objectives-title"
					className="flex flex-col gap-4"
				>
					<h2 id="objectives-title" className="text-lg font-semibold">
						Preparation objectives
					</h2>
					<ol className="flex flex-col divide-y border-y">
						{data.preparationObjectives.map((item, index) => (
							<li
								key={item}
								className="flex gap-4 py-3 text-[15px]/relaxed text-foreground"
							>
								<span className="pt-0.5 font-mono text-xs text-highlight-strong">
									{String(index + 1).padStart(2, "0")}
								</span>
								{item}
							</li>
						))}
					</ol>
				</section>
			</div>

			<section
				aria-labelledby="curriculum-title"
				className="flex flex-col gap-5"
			>
				<div className="flex flex-col gap-1">
					<h2 id="curriculum-title" className="text-lg font-semibold">
						Technical curriculum
					</h2>
					<p className="text-sm text-muted-foreground">
						Organized by skill, topic and concept.
					</p>
				</div>
				<SkillHierarchy
					groups={data.curriculum}
					renderSkillMeta={(group) => {
						const result = skillResult(group.id);
						if (!result) return null;
						return (
							<div className="flex flex-wrap items-center gap-3 text-[13px]">
								<span className="text-muted-foreground">Skill Test result</span>
								<ProficiencyBadge level={result.proficiency} />
								<AppLink
									href={`${LEARNER_ROUTES.report}#skill-${group.id}`}
									className="font-medium text-primary underline-offset-4 hover:underline"
								>
									View evidence
								</AppLink>
							</div>
						);
					}}
				/>
			</section>
		</div>
	);
}

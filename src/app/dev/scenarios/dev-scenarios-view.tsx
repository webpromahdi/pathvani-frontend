"use client";

import { ArrowRightIcon, FlaskConicalIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import { LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { useReadinessSummary } from "@/features/learner/scoring/hooks/use-scoring";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

const LIVE_WORKSPACE_LINKS = [
	{
		label: "Career Quest Home",
		description: "Live overview, Continue Learning, Daily Quest, and Review",
		href: LEARNER_ROUTES.careerQuest,
	},
	{
		label: "Targeted Review Queue",
		description: "Spaced-repetition queue synced from live assessments",
		href: LEARNER_ROUTES.careerQuestReview,
	},
	{
		label: "My Skill Progress",
		description:
			"Live skill mastery, topic launch, and recommended next action",
		href: LEARNER_ROUTES.skillMap,
	},
	{
		label: "Peer Mock Interviews",
		description:
			"Scheduled shared rooms, Socket.IO lobby, and private 1-on-1 matching",
		href: LEARNER_ROUTES.peerInterviews,
	},
	{
		label: "Professional Mock Interviews",
		description:
			"Calibrated mentor booking, weekly limits, and 1-on-1 LiveKit sessions",
		href: LEARNER_ROUTES.proInterviews,
	},
	{
		label: "Readiness Score",
		description: "Live Pre-Mentor & Readiness Score breakdown and gates",
		href: LEARNER_ROUTES.readiness,
	},
	{
		label: "Score Ledger",
		description: "Append-only assessment & correction audit trail",
		href: LEARNER_ROUTES.readinessLedger,
	},
	{
		label: "Achievements & Career Road",
		description: "Live XP events, 7-day streak, and permanent achievements",
		href: LEARNER_ROUTES.achievements,
	},
	{
		label: "Weekly Sprint",
		description: "Live Weekly Sprint planner, schedule, and pauses",
		href: LEARNER_ROUTES.sprint,
	},
] as const;

/**
 * DEVELOPMENT ONLY. Not linked from product navigation.
 * Inspects the authenticated learner's live backend enrollment and scoring state.
 */
export default function DevScenariosView() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const readiness = useReadinessSummary(enrollmentId, 5, Boolean(enrollmentId));

	return (
		<div className="min-h-svh bg-surface">
			<header className="border-b bg-background">
				<div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
					<BrandLogo className="h-7" />
					<AppLink
						href={LEARNER_ROUTES.home}
						className="text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						Back to workspace
					</AppLink>
				</div>
			</header>

			<main
				id="main"
				className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6"
			>
				<div className="flex gap-3 border border-dashed border-primary/40 bg-background p-4 text-sm/relaxed text-foreground">
					<FlaskConicalIcon
						className="mt-0.5 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>
						<strong className="font-semibold">Live backend mode.</strong> All
						frontend mock handlers and local scenario fixtures have been
						removed. Auth, Onboarding, Diagnostics, Subscription/Payments,
						Batches, Weekly Sprint, Career Quest, My Skill Progress, Peer &amp;
						Professional Mock Interviews, Live Interview Room, Readiness, Score
						Ledger, and Achievements run against the live backend.
					</p>
				</div>

				<section
					aria-labelledby="live-session-heading"
					className="flex flex-col gap-3"
				>
					<h1 id="live-session-heading" className="text-page font-semibold">
						Live Workspace Inspector
					</h1>

					{journey.isPending ? (
						<LoadingState label="Loading live enrollment state" />
					) : (
						<dl className="divide-y border bg-background px-5 text-sm">
							<div className="flex justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Learner</dt>
								<dd className="font-mono text-xs text-foreground">
									{journey.data?.learner.email ?? "—"}
								</dd>
							</div>
							<div className="flex justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Active Enrollment ID</dt>
								<dd className="font-mono text-xs text-foreground">
									{enrollmentId ?? "None"}
								</dd>
							</div>
							<div className="flex justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Stage / Access Tier</dt>
								<dd className="font-mono text-xs text-foreground">
									{journey.data?.stage ?? "—"} ·{" "}
									{enrollment?.accessTier ?? "none"}
								</dd>
							</div>
							<div className="flex justify-between gap-4 py-3">
								<dt className="text-muted-foreground">Active Scoring Config</dt>
								<dd className="font-mono text-xs text-foreground">
									{readiness.data
										? `${readiness.data.config.label} (v${readiness.data.config.version})`
										: "—"}
								</dd>
							</div>
						</dl>
					)}
				</section>

				<section
					aria-labelledby="live-routes-heading"
					className="flex flex-col gap-3"
				>
					<h2 id="live-routes-heading" className="text-base font-semibold">
						Live Learner Routes
					</h2>
					<ul className="divide-y border bg-background">
						{LIVE_WORKSPACE_LINKS.map((item) => (
							<li
								key={item.href}
								className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div>
									<p className="text-sm font-medium text-foreground">
										{item.label}
									</p>
									<p className="text-[13px] text-muted-foreground">
										{item.description}
									</p>
								</div>
								<Button
									asChild
									variant="outline"
									size="lg"
									className="h-9 w-fit shrink-0 text-[13px]"
								>
									<AppLink href={item.href}>
										Open
										<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
									</AppLink>
								</Button>
							</li>
						))}
					</ul>
				</section>
			</main>
		</div>
	);
}

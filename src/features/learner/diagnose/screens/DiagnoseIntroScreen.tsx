"use client";

import {
	AlignLeftIcon,
	ArrowRightIcon,
	CheckIcon,
	CircleDotIcon,
	ClockIcon,
	CodeXmlIcon,
	FileQuestionIcon,
	InfinityIcon,
	InfoIcon,
	type LucideIcon,
	RotateCcwIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { QuestionFormat } from "@/api/contracts/assessment";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Button } from "@/components/ui/button";
import { diagnosticPolicy } from "@/config/learner";
import { LEARNER_ROUTES } from "@/config/routes";
import { useStartAttempt } from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	useDiagnosticSession,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import {
	getOnboardingRoute,
	hasCompletedOnboarding,
} from "@/lib/learner-stage";

const BEFORE_YOU_BEGIN_ITEMS = [
	"Work on your own, without AI or outside help.",
	"Your answers save automatically. You can exit and resume.",
	"Review your answers before you submit.",
] as const;

interface AnswerFormatItem {
	id: string;
	title: string;
	description: string;
	icon: LucideIcon;
}

function formatRoleSubject(trackTitle?: string): string {
	if (!trackTitle) return "practical";
	const stripped = trackTitle
		.replace(
			/\s+(Developer|Engineer|Analyst|Designer|Tester|Administrator)$/i,
			"",
		)
		.trim()
		.toLowerCase();
	return stripped || trackTitle.toLowerCase();
}

function buildAnswerFormatItems(
	formats: QuestionFormat[],
	trackTitle?: string,
): AnswerFormatItem[] {
	const formatSet = new Set(formats);
	const items: AnswerFormatItem[] = [];

	if (formatSet.has("multiple_choice")) {
		items.push({
			id: "multiple-choice",
			title: "Multiple choice",
			description: "Choose the best answer from the options.",
			icon: CircleDotIcon,
		});
	}

	if (
		formatSet.has("short_explanation") ||
		formatSet.has("conceptual_comparison") ||
		formatSet.has("technical_reasoning")
	) {
		items.push({
			id: "short-answers",
			title: "Short answers",
			description: "Explain a concept or compare two approaches.",
			icon: AlignLeftIcon,
		});
	}

	if (formatSet.has("code_analysis") || formatSet.has("role_scenario")) {
		const subject = formatRoleSubject(trackTitle);
		items.push({
			id: "practical-scenarios",
			title: "Practical scenarios",
			description: `Read a code snippet or solve a ${subject} problem.`,
			icon: CodeXmlIcon,
		});
	}

	return items;
}

export default function DiagnoseIntroView() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const ready = hasCompletedOnboarding(journey.data?.enrollment ?? null);
	const session = useDiagnosticSession(ready);
	const start = useStartAttempt();

	if (journey.isPending || (ready && session.isPending)) {
		return <LoadingState />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;
	if (session.isError) return <ErrorState onRetry={() => session.refetch()} />;

	if (!ready || !session.data) {
		return (
			<div className="flex max-w-2xl flex-col gap-6 py-6">
				<WorkspacePageHeader
					eyebrow="Free Skill Test"
					title="Finish setup to unlock your Skill Test"
					description="The Skill Test is built around your Career Track, profile and CV. Complete those steps first."
				/>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={getOnboardingRoute(journey.data.stage)}>
						Continue Setup
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const { assessment, attempt } = session.data;
	const { diagnostic, careerTrack } = journey.data;

	const answerFormatItems = buildAnswerFormatItems(
		assessment.questionFormats,
		careerTrack?.title,
	);

	const onStart = () =>
		start.mutate(undefined, {
			onSuccess: () => router.push(LEARNER_ROUTES.assessment),
			onError: (error) => toast.error(getErrorMessage(error)),
		});

	const glanceItems = [
		{
			icon: FileQuestionIcon,
			label: "Questions",
			value: `${assessment.questions.length}`,
		},
		{
			icon: ClockIcon,
			label: "Estimated time",
			value: `About ${assessment.estimatedMinutes} min`,
		},
		{
			icon: InfinityIcon,
			label: "Time limit",
			value: assessment.timeLimitMinutes
				? `${assessment.timeLimitMinutes} min`
				: "None",
		},
		{
			icon: RotateCcwIcon,
			label: "Free attempts",
			value: `${diagnosticPolicy.freeAttemptsPerEnrollment}`,
		},
	];

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-9 py-2 sm:py-4">
			<header className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					Free Skill Test
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.125rem]">
					{assessment.title}
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
					Use what you know today. Your answers help identify what to practice
					first.
				</p>
			</header>

			<div className="grid items-start gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
				<div className="flex flex-col gap-9">
					{answerFormatItems.length > 0 ? (
						<section
							aria-labelledby="how-you-answer-title"
							className="flex flex-col gap-3"
						>
							<h2
								id="how-you-answer-title"
								className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
							>
								How you&apos;ll answer
							</h2>
							<ul className="divide-y divide-border">
								{answerFormatItems.map((item) => {
									const Icon = item.icon;
									return (
										<li
											key={item.id}
											className="flex items-center gap-4 py-5 first:pt-2"
										>
											<span
												aria-hidden="true"
												className="flex size-11 shrink-0 items-center justify-center bg-secondary text-primary"
											>
												<Icon className="size-5 stroke-[1.7]" />
											</span>
											<div className="min-w-0">
												<p className="text-[15px] font-bold text-foreground sm:text-base">
													{item.title}
												</p>
												<p className="mt-0.5 text-sm/relaxed text-muted-foreground">
													{item.description}
												</p>
											</div>
										</li>
									);
								})}
							</ul>
						</section>
					) : null}

					<section
						aria-labelledby="before-you-begin-title"
						className="flex flex-col gap-4"
					>
						<h2
							id="before-you-begin-title"
							className="text-lg font-bold tracking-tight text-foreground sm:text-xl"
						>
							Before you begin
						</h2>
						<ul className="flex flex-col gap-3">
							{BEFORE_YOU_BEGIN_ITEMS.map((item) => (
								<li
									key={item}
									className="flex items-start gap-3 text-sm/relaxed text-foreground sm:text-[15px]"
								>
									<CheckIcon
										className="mt-1 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>{item}</span>
								</li>
							))}
						</ul>
					</section>
				</div>

				<aside
					aria-label="Test at a glance"
					className="flex flex-col items-center gap-5 lg:sticky lg:top-24"
				>
					<div className="flex w-full flex-col gap-6 border-t-2 border-primary bg-surface p-6 sm:p-7">
						<h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
							Test at a glance
						</h2>

						<dl className="divide-y divide-border text-sm">
							{glanceItems.map((item) => {
								const Icon = item.icon;
								return (
									<div
										key={item.label}
										className="flex items-center justify-between gap-4 py-3.5 first:pt-0"
									>
										<dt className="inline-flex items-center gap-3 text-muted-foreground">
											<Icon
												className="size-4.5 shrink-0 text-primary"
												aria-hidden="true"
											/>
											<span>{item.label}</span>
										</dt>
										<dd className="font-semibold text-foreground">
											{item.value}
										</dd>
									</div>
								);
							})}
						</dl>

						<div className="flex items-start gap-2.5 text-xs/relaxed text-muted-foreground sm:text-[13px]">
							<InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
							{diagnostic.status === "submitted" ? (
								<p>
									Submitted on{" "}
									{new Date(diagnostic.submittedAt ?? "").toLocaleDateString()}.
									Your Skill-Gap Report is ready to review.
								</p>
							) : attempt ? (
								<p>
									{diagnostic.answeredCount} of {diagnostic.totalQuestions}{" "}
									answered. You can resume this attempt, but you can&apos;t
									retake the test after submission.
								</p>
							) : (
								<p>
									You can resume this attempt, but you can&apos;t retake the
									test after submission.
								</p>
							)}
						</div>

						{diagnostic.status === "submitted" ? (
							<Button asChild size="xl" className="w-full">
								<AppLink href={LEARNER_ROUTES.report}>
									View Skill-Gap Report
									<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
								</AppLink>
							</Button>
						) : attempt ? (
							<Button
								type="button"
								size="xl"
								className="w-full"
								onClick={() => router.push(LEARNER_ROUTES.assessment)}
							>
								Resume Skill Test
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</Button>
						) : (
							<Button
								type="button"
								size="xl"
								className="w-full"
								onClick={onStart}
								disabled={start.isPending}
							>
								{start.isPending ? "Starting…" : "Start Skill Test"}
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</Button>
						)}
					</div>

					<AppLink
						href={LEARNER_ROUTES.careerTrack}
						className="text-sm font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80"
					>
						Back to My Career Track
					</AppLink>
				</aside>
			</div>
		</div>
	);
}

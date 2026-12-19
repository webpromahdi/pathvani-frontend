"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CloudCheckIcon,
	ListChecksIcon,
	Loader2Icon,
	LogOutIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type {
	DiagnosticAssessment,
	DiagnosticAttempt,
} from "@/api/contracts/learner/diagnostic";
import { getErrorMessage } from "@/api/errors";
import BrandLogo from "@/components/shared/BrandLogo";
import ClientRedirect from "@/components/shared/ClientRedirect";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { LEARNER_ROUTES } from "@/config/routes";
import AssessmentAnalysisScreen from "@/features/assessment/components/AssessmentAnalysisScreen";
import AssessmentReviewSummary from "@/features/assessment/components/AssessmentReviewSummary";
import ConfirmSubmissionDialog from "@/features/assessment/components/ConfirmSubmissionDialog";
import QuestionNavigator from "@/features/assessment/components/QuestionNavigator";
import QuestionRenderer from "@/features/assessment/components/QuestionRenderer";
import { useAssessmentPlayer } from "@/features/assessment/hooks/use-assessment-player";
import {
	countAnswered,
	getFlaggedQuestionNumbers,
	getUnansweredQuestionNumbers,
} from "@/features/assessment/lib";
import {
	useSaveAssessmentDraft,
	useSubmitAssessment,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	useDiagnosticSession,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import { hasCompletedOnboarding } from "@/lib/learner-stage";

function sleep(ms: number) {
	return new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});
}

export default function AssessmentPlayerView() {
	const journey = useLearnerJourney();
	const ready = hasCompletedOnboarding(journey.data?.enrollment ?? null);
	const session = useDiagnosticSession(ready);
	const [isAnalyzing, setIsAnalyzing] = useState(false);

	if (journey.isPending || (ready && session.isPending)) {
		return <LoadingState className="min-h-svh" />;
	}
	if (journey.isError || session.isError) {
		return (
			<ErrorState
				className="min-h-svh"
				onRetry={() =>
					journey.isError ? journey.refetch() : session.refetch()
				}
			/>
		);
	}

	const attempt = session.data?.attempt;
	if (!ready || !session.data || !attempt) {
		return <ClientRedirect to={LEARNER_ROUTES.diagnose} />;
	}
	// Prevent editing or retaking once submitted, while allowing the active AI analysis sequence to finish
	if (attempt.status === "submitted" && !isAnalyzing) {
		return <ClientRedirect to={LEARNER_ROUTES.report} />;
	}

	return (
		<AssessmentPlayer
			assessment={session.data.assessment}
			attempt={attempt}
			trackTitle={journey.data.careerTrack?.title ?? ""}
			isAnalyzing={isAnalyzing}
			onStartAnalysis={() => setIsAnalyzing(true)}
			onCancelAnalysis={() => setIsAnalyzing(false)}
		/>
	);
}

function AssessmentPlayer({
	assessment,
	attempt,
	trackTitle,
	isAnalyzing,
	onStartAnalysis,
	onCancelAnalysis,
}: {
	assessment: DiagnosticAssessment;
	attempt: DiagnosticAttempt;
	trackTitle: string;
	isAnalyzing: boolean;
	onStartAnalysis: () => void;
	onCancelAnalysis: () => void;
}) {
	const router = useRouter();
	const saveDraft = useSaveAssessmentDraft();
	const submit = useSubmitAssessment();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [navOpen, setNavOpen] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [analysisStep, setAnalysisStep] = useState(0);
	const [submittedAnsweredCount, setSubmittedAnsweredCount] = useState(0);
	const mountedRef = useRef(true);
	const submittingRef = useRef(false);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	const player = useAssessmentPlayer({
		questions: assessment.questions,
		initialResponses: attempt.responses,
		initialFlaggedIds: attempt.flaggedQuestionIds,
		initialIndex: attempt.currentIndex,
		onSave: (draft) =>
			saveDraft.mutate(draft, {
				onError: () =>
					toast.error(
						"Your latest answer couldn't be saved. We'll retry on your next change.",
					),
			}),
	});

	const total = assessment.questions.length;
	const answered = countAnswered(assessment.questions, player.responses);
	const unansweredNumbers = getUnansweredQuestionNumbers(
		assessment.questions,
		player.responses,
	);
	const flaggedNumbers = getFlaggedQuestionNumbers(
		assessment.questions,
		player.flaggedIds,
	);
	const isSaving = saveDraft.isPending || player.hasPendingSave;

	const [isExiting, setIsExiting] = useState(false);

	const saveAndExit = async () => {
		if (isExiting) return;
		setIsExiting(true);
		player.cancelPending();
		try {
			await saveDraft.mutateAsync(player.getSnapshot());
		} catch {
			// Best-effort persistence before exit; keep navigation responsive.
		}
		toast.success("Progress saved. You can resume your Skill Test anytime.");
		router.push(LEARNER_ROUTES.careerTrack);
	};

	const doSubmit = async () => {
		if (submittingRef.current) return;
		submittingRef.current = true;
		player.cancelPending();
		const snapshot = player.getSnapshot();
		setSubmitError(null);
		setSubmittedAnsweredCount(
			countAnswered(assessment.questions, snapshot.responses),
		);
		setConfirmOpen(false);
		setAnalysisStep(0);
		onStartAnalysis();

		try {
			await Promise.all([
				submit.mutateAsync({
					responses: snapshot.responses,
					flaggedQuestionIds: snapshot.flaggedQuestionIds,
				}),
				sleep(650),
			]);
			if (!mountedRef.current) return;

			setAnalysisStep(1);
			await sleep(950);
			if (!mountedRef.current) return;

			setAnalysisStep(2);
			await sleep(950);
			if (!mountedRef.current) return;

			setAnalysisStep(3);
			await sleep(320);
			if (!mountedRef.current) return;

			router.replace(LEARNER_ROUTES.report);
		} catch (error) {
			submittingRef.current = false;
			if (!mountedRef.current) return;
			onCancelAnalysis();
			setSubmitError(getErrorMessage(error));
		}
	};

	if (isAnalyzing) {
		return (
			<AssessmentAnalysisScreen
				assessmentTitle={assessment.title}
				trackTitle={trackTitle}
				answeredCount={submittedAnsweredCount}
				activeStep={analysisStep}
			/>
		);
	}

	const progressPercent = total > 0 ? (answered / total) * 100 : 0;

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="sticky top-0 z-30 border-b border-border bg-background">
				<div className="mx-auto grid h-(--header-height) w-full max-w-6xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 sm:gap-4 sm:px-6">
					<div className="flex items-center">
						<BrandLogo decorative className="h-6 sm:h-7" />
					</div>

					<p className="truncate text-center text-sm font-semibold text-foreground sm:text-base">
						{assessment.title}
					</p>

					<div className="flex shrink-0 items-center justify-end gap-3 sm:gap-4">
						<span
							aria-live="polite"
							className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground sm:inline-flex sm:text-[13px]"
						>
							{isSaving ? (
								<>
									<Loader2Icon
										className="size-4 animate-spin text-primary"
										aria-hidden="true"
									/>
									<span>Saving…</span>
								</>
							) : (
								<>
									<CloudCheckIcon
										className="size-4 text-primary"
										aria-hidden="true"
									/>
									<span>Saved</span>
								</>
							)}
						</span>
						<span
							aria-hidden="true"
							className="hidden h-5 w-px bg-border sm:block"
						/>
						<Button
							type="button"
							variant="outline"
							size="lg"
							className="h-9 gap-2 border-border px-3 text-xs font-medium text-foreground sm:px-3.5 sm:text-[13px]"
							onClick={saveAndExit}
							disabled={isExiting}
						>
							<LogOutIcon className="size-4" aria-hidden="true" />
							<span className="hidden sm:inline">Save &amp; exit</span>
							<span className="sm:hidden">Exit</span>
						</Button>
					</div>
				</div>
				<Progress
					value={progressPercent}
					aria-label={`${answered} of ${total} questions answered`}
					className="h-1 bg-muted"
				/>
			</header>

			{player.reviewing ? (
				<main
					id="main"
					className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12"
				>
					<AssessmentReviewSummary
						questions={assessment.questions}
						responses={player.responses}
						flaggedIds={player.flaggedIds}
						onEdit={player.goTo}
					/>
					<FormErrorAlert title="Submission failed" message={submitError} />
				</main>
			) : (
				<div className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:gap-12">
					<main id="main" className="min-w-0">
						{player.question ? (
							<QuestionRenderer
								key={player.question.id}
								question={player.question}
								index={player.index}
								total={total}
								response={player.responses[player.question.id]}
								isFlagged={player.isCurrentFlagged}
								onChange={player.answer}
								onToggleFlag={() =>
									player.question && player.toggleFlag(player.question.id)
								}
							/>
						) : null}
					</main>

					<aside aria-label="Question navigator" className="hidden lg:block">
						<div className="sticky top-24">
							<QuestionNavigator
								questions={assessment.questions}
								responses={player.responses}
								flaggedIds={player.flaggedIds}
								currentIndex={player.index}
								onSelect={player.goTo}
								onReview={player.startReview}
							/>
						</div>
					</aside>
				</div>
			)}

			<footer className="sticky bottom-0 z-20 border-t border-border bg-background">
				<div className="mx-auto flex h-[4.5rem] w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
					<Button
						type="button"
						variant="ghost"
						size="xl"
						className="px-2 font-medium text-foreground hover:text-primary"
						onClick={player.previous}
						disabled={!player.reviewing && player.isFirst}
					>
						<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
						<span>{player.reviewing ? "Back to test" : "Previous"}</span>
					</Button>

					{!player.reviewing ? (
						<Sheet open={navOpen} onOpenChange={setNavOpen}>
							<SheetTrigger asChild>
								<Button
									type="button"
									variant="outline"
									size="lg"
									className="h-10 gap-2 px-3 lg:hidden"
									aria-label="Open question navigator"
								>
									<ListChecksIcon className="size-4" aria-hidden="true" />
									<span className="font-mono text-xs">
										{answered}/{total}
									</span>
								</Button>
							</SheetTrigger>
							<SheetContent side="bottom" className="gap-0 p-0">
								<SheetHeader className="border-b px-5 py-4">
									<SheetTitle className="text-base font-semibold">
										Question navigator
									</SheetTitle>
									<SheetDescription className="text-sm">
										Jump to any question or review all answers before
										submitting.
									</SheetDescription>
								</SheetHeader>
								<div className="px-5 py-5">
									<QuestionNavigator
										embedded
										questions={assessment.questions}
										responses={player.responses}
										flaggedIds={player.flaggedIds}
										currentIndex={player.index}
										onSelect={(idx) => {
											player.goTo(idx);
											setNavOpen(false);
										}}
										onReview={() => {
											setNavOpen(false);
											player.startReview();
										}}
									/>
								</div>
							</SheetContent>
						</Sheet>
					) : null}

					<div className="flex items-center gap-3 sm:gap-4">
						{player.reviewing ? (
							<Button
								type="button"
								size="xl"
								className="px-6"
								onClick={() => {
									setSubmitError(null);
									setConfirmOpen(true);
								}}
								disabled={submit.isPending}
							>
								<span>
									{submitError ? "Retry submission" : "Continue to submission"}
								</span>
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</Button>
						) : (
							<>
								<Button
									type="button"
									variant="ghost"
									size="xl"
									className="px-3 font-semibold text-primary hover:bg-secondary/60 hover:text-primary"
									onClick={player.skip}
								>
									Skip
								</Button>
								<Button
									type="button"
									size="xl"
									className="px-5 sm:px-6"
									onClick={player.next}
								>
									<span>
										{player.isLast ? "Review answers" : "Next question"}
									</span>
									<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
								</Button>
							</>
						)}
					</div>
				</div>
			</footer>

			<ConfirmSubmissionDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				answeredCount={answered}
				totalQuestions={total}
				unansweredNumbers={unansweredNumbers}
				flaggedNumbers={flaggedNumbers}
				isSubmitting={submit.isPending}
				submitError={submitError}
				onConfirm={doSubmit}
			/>
		</div>
	);
}

"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	CloudCheckIcon,
	ListChecksIcon,
	Loader2Icon,
	LogOutIcon,
	RefreshCwIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
	type DiagnosticAssessment,
	type DiagnosticAttempt,
	isDiagnosticAttemptSubmitted,
	isDiagnosticVersionConflictError,
} from "@/api/contracts/learner/diagnostic";
import { getErrorCode, getErrorMessage, getErrorStatus } from "@/api/errors";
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
import AssessmentAnalysisScreen, {
	resolveAnalysisStepIndex,
} from "@/features/assessment/components/AssessmentAnalysisScreen";
import AssessmentReviewSummary from "@/features/assessment/components/AssessmentReviewSummary";
import ConfirmSubmissionDialog from "@/features/assessment/components/ConfirmSubmissionDialog";
import QuestionNavigator from "@/features/assessment/components/QuestionNavigator";
import QuestionRenderer from "@/features/assessment/components/QuestionRenderer";
import {
	type AssessmentDraftPayload,
	useAssessmentPlayer,
} from "@/features/assessment/hooks/use-assessment-player";
import {
	countAnswered,
	getFlaggedQuestionNumbers,
	getUnansweredQuestionNumbers,
} from "@/features/assessment/lib";
import {
	useRetryDiagnosticAnalysis,
	useSaveAssessmentDraft,
	useSubmitAssessment,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	learnerKeys,
	useDiagnosticAnalysisStatus,
	useDiagnosticReview,
	useDiagnosticSession,
	useLearnerId,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import { hasCompletedOnboarding } from "@/lib/learner-stage";

function DiagnosticAnalysisMonitor({
	enrollmentId,
	assessmentTitle,
	trackTitle,
	fallbackAnsweredCount,
	initialFailureMessage,
}: {
	enrollmentId: string;
	assessmentTitle: string;
	trackTitle: string;
	fallbackAnsweredCount: number;
	initialFailureMessage?: string | null;
}) {
	const router = useRouter();
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	const retryMutation = useRetryDiagnosticAnalysis();
	const [retryError, setRetryError] = useState<string | null>(
		initialFailureMessage ?? null,
	);

	const analysisQuery = useDiagnosticAnalysisStatus(enrollmentId, {
		enabled: true,
		poll: !retryMutation.isPending,
		pollIntervalMs: 2000,
	});

	const statusData = analysisQuery.data;
	const analysisStatus = statusData?.analysisStatus ?? "processing";
	const analysisStage = statusData?.analysisStage ?? "answers_received";
	const answeredCount = statusData?.answeredCount ?? fallbackAnsweredCount;

	useEffect(() => {
		if (analysisStatus === "completed") {
			void queryClient.invalidateQueries({
				queryKey: learnerKeys.all(learnerId),
			});
			router.replace(LEARNER_ROUTES.report);
		}
	}, [analysisStatus, learnerId, queryClient, router]);

	const handleRetry = () => {
		setRetryError(null);
		retryMutation.mutate(enrollmentId, {
			onSuccess: (result) => {
				if (result.analysisStatus === "completed") {
					router.replace(LEARNER_ROUTES.report);
				} else {
					void analysisQuery.refetch();
				}
			},
			onError: (err) => {
				setRetryError(getErrorMessage(err));
				void analysisQuery.refetch();
			},
		});
	};

	const isFailed =
		!retryMutation.isPending &&
		(analysisStatus === "failed" || Boolean(retryError && !statusData));

	return (
		<AssessmentAnalysisScreen
			assessmentTitle={assessmentTitle}
			trackTitle={trackTitle}
			answeredCount={answeredCount}
			activeStep={resolveAnalysisStepIndex(analysisStage, analysisStatus)}
			status={isFailed ? "failed" : "processing"}
			errorMessage={retryError ?? statusData?.error?.message ?? null}
			isRetrying={retryMutation.isPending}
			onRetry={handleRetry}
		/>
	);
}

export default function AssessmentPlayerView() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const ready = hasCompletedOnboarding(enrollment, journey.data?.onboarding);
	const session = useDiagnosticSession(enrollmentId, ready);
	const [analysisMode, setAnalysisMode] = useState<{
		active: boolean;
		answeredCount: number;
		initialFailureMessage?: string | null;
	}>({ active: false, answeredCount: 0 });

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
	if (!ready || !enrollmentId || !session.data || !attempt) {
		return <ClientRedirect to={LEARNER_ROUTES.diagnose} />;
	}

	const trackTitle = journey.data.careerTrack?.title ?? "";
	const isCompleted =
		attempt.status === "evaluated" ||
		journey.data.diagnostic.lifecycleStatus === "completed" ||
		journey.data.diagnostic.analysisStatus === "completed";
	const isProcessingOrFailed =
		journey.data.stage === "diagnostic_processing" ||
		journey.data.stage === "diagnostic_failed" ||
		journey.data.diagnostic.lifecycleStatus === "processing" ||
		journey.data.diagnostic.lifecycleStatus === "failed" ||
		attempt.status === "submitted";

	if (analysisMode.active) {
		return (
			<DiagnosticAnalysisMonitor
				enrollmentId={enrollmentId}
				assessmentTitle={session.data.assessment.title}
				trackTitle={trackTitle}
				fallbackAnsweredCount={
					analysisMode.answeredCount || journey.data.diagnostic.answeredCount
				}
				initialFailureMessage={analysisMode.initialFailureMessage}
			/>
		);
	}

	if (isCompleted) {
		return <ClientRedirect to={LEARNER_ROUTES.report} />;
	}

	if (isProcessingOrFailed && isDiagnosticAttemptSubmitted(attempt.status)) {
		return (
			<DiagnosticAnalysisMonitor
				enrollmentId={enrollmentId}
				assessmentTitle={session.data.assessment.title}
				trackTitle={trackTitle}
				fallbackAnsweredCount={journey.data.diagnostic.answeredCount}
			/>
		);
	}

	return (
		<AssessmentPlayer
			enrollmentId={enrollmentId}
			assessment={session.data.assessment}
			attempt={attempt}
			onReloadSession={async () => {
				const refetched = await session.refetch();
				return refetched.data?.attempt ?? null;
			}}
			onEnterAnalysis={(answeredCount, initialFailureMessage) =>
				setAnalysisMode({
					active: true,
					answeredCount,
					initialFailureMessage,
				})
			}
		/>
	);
}

function AssessmentPlayer({
	enrollmentId,
	assessment,
	attempt,
	onReloadSession,
	onEnterAnalysis,
}: {
	enrollmentId: string;
	assessment: DiagnosticAssessment;
	attempt: DiagnosticAttempt;
	onReloadSession: () => Promise<DiagnosticAttempt | null>;
	onEnterAnalysis: (
		answeredCount: number,
		initialFailureMessage?: string | null,
	) => void;
}) {
	const router = useRouter();
	const saveDraft = useSaveAssessmentDraft();
	const submit = useSubmitAssessment();
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [navOpen, setNavOpen] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const [versionConflict, setVersionConflict] = useState<string | null>(null);
	const [isReloadingSession, setIsReloadingSession] = useState(false);
	const [inFlightSaves, setInFlightSaves] = useState(0);

	const mountedRef = useRef(true);
	const submittingRef = useRef(false);
	const versionRef = useRef<number>(attempt.version ?? 1);
	const versionConflictRef = useRef(false);
	const saveQueueRef = useRef<Promise<void>>(Promise.resolve());

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	const { mutateAsync: saveDraftAsync } = saveDraft;

	const enqueueDraftSave = useCallback(
		(draft: AssessmentDraftPayload): Promise<void> => {
			if (versionConflictRef.current) {
				return Promise.resolve();
			}
			// Increment synchronously so reviewQuery waits for this save before fetching.
			if (mountedRef.current) {
				setInFlightSaves((count) => count + 1);
			}
			const task = saveQueueRef.current.then(async () => {
				if (versionConflictRef.current) return;
				try {
					const saved = await saveDraftAsync({
						enrollmentId,
						draft: {
							responses: draft.responses,
							clearedQuestionIds: draft.clearedQuestionIds,
							currentIndex: draft.currentIndex,
							currentStage: draft.currentStage,
							flaggedQuestionIds: draft.flaggedQuestionIds,
							expectedVersion: versionRef.current,
						},
					});
					if (saved.version !== undefined) {
						versionRef.current = saved.version;
					}
				} catch (error) {
					const code = getErrorCode(error);
					const status = getErrorStatus(error);
					if (
						isDiagnosticVersionConflictError(code ?? undefined) ||
						(status === 409 && code?.includes("VERSION"))
					) {
						versionConflictRef.current = true;
						if (mountedRef.current) {
							setVersionConflict(getErrorMessage(error));
						}
						return;
					}
					if (mountedRef.current) {
						toast.error(
							"Your latest answer couldn't be saved. We'll retry on your next change.",
						);
					}
				} finally {
					if (mountedRef.current) {
						setInFlightSaves((count) => Math.max(0, count - 1));
					}
				}
			});
			saveQueueRef.current = task.catch(() => {});
			return task;
		},
		[enrollmentId, saveDraftAsync],
	);

	const player = useAssessmentPlayer({
		questions: assessment.questions,
		initialResponses: attempt.responses,
		initialFlaggedIds: attempt.flaggedQuestionIds,
		initialIndex: attempt.currentIndex,
		initialReviewing: attempt.currentStage === "review",
		onSave: (draft) => {
			void enqueueDraftSave(draft);
		},
	});

	const reviewQuery = useDiagnosticReview(
		enrollmentId,
		player.reviewing && inFlightSaves === 0 && !versionConflict,
	);

	useEffect(() => {
		if (player.reviewing || player.index >= 0) {
			window.scrollTo({ top: 0, behavior: "instant" });
		}
	}, [player.reviewing, player.index]);

	const handleReloadAfterConflict = async () => {
		setIsReloadingSession(true);
		try {
			const latest = await onReloadSession();
			if (latest) {
				versionRef.current = latest.version ?? 1;
				versionConflictRef.current = false;
				setVersionConflict(null);
				player.syncFromServer({
					responses: latest.responses,
					flaggedQuestionIds: latest.flaggedQuestionIds,
					currentIndex: latest.currentIndex,
					currentStage: latest.currentStage,
				});
				toast.success("Synced latest Skill Test session.");
			}
		} catch (error) {
			toast.error(getErrorMessage(error));
		} finally {
			if (mountedRef.current) {
				setIsReloadingSession(false);
			}
		}
	};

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
	const isSaving = inFlightSaves > 0 || player.hasPendingSave;

	const [isExiting, setIsExiting] = useState(false);

	const saveAndExit = async () => {
		if (isExiting) return;
		setIsExiting(true);
		player.cancelPending();
		try {
			await enqueueDraftSave(player.getSnapshot());
		} catch {
			// Best-effort persistence before exit; keep navigation responsive.
		}
		toast.success("Progress saved. You can resume your Skill Test anytime.");
		router.push(LEARNER_ROUTES.careerTrack);
	};

	const doSubmit = async () => {
		if (submittingRef.current || versionConflictRef.current) return;
		submittingRef.current = true;
		player.cancelPending();
		await saveQueueRef.current;

		const snapshot = player.getSnapshot();
		const answeredCount = countAnswered(
			assessment.questions,
			snapshot.responses,
		);
		setSubmitError(null);

		try {
			const result = await submit.mutateAsync({
				enrollmentId,
				input: {
					responses: snapshot.responses,
					clearedQuestionIds: snapshot.clearedQuestionIds,
					flaggedQuestionIds: snapshot.flaggedQuestionIds,
					confirmFinalSubmission: true,
				},
			});
			if (!mountedRef.current) return;
			setConfirmOpen(false);

			if (result.analysisStatus === "completed" && result.reportAvailable) {
				router.replace(LEARNER_ROUTES.report);
				return;
			}
			onEnterAnalysis(result.answeredCount);
		} catch (error) {
			submittingRef.current = false;
			if (!mountedRef.current) return;
			const code = getErrorCode(error);
			if (
				code === "DIAGNOSTIC_ANALYSIS_FAILED" ||
				code === "ANALYSIS_FAILED_USE_RETRY" ||
				code === "AI_OUTPUT_VALIDATION_FAILED"
			) {
				setConfirmOpen(false);
				onEnterAnalysis(answeredCount, getErrorMessage(error));
				return;
			}
			setSubmitError(getErrorMessage(error));
		}
	};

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
							{versionConflict ? (
								<>
									<AlertTriangleIcon
										className="size-4 text-warning"
										aria-hidden="true"
									/>
									<span>Sync needed</span>
								</>
							) : isSaving ? (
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
							disabled={isExiting || submit.isPending}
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

			{versionConflict ? (
				<div
					role="alert"
					className="border-b border-warning/45 bg-warning/10 px-4 py-3.5 sm:px-6"
				>
					<div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex items-start gap-2.5 text-sm text-foreground">
							<AlertTriangleIcon
								className="mt-0.5 size-4.5 shrink-0 text-warning"
								aria-hidden="true"
							/>
							<div>
								<p className="font-semibold">
									Session updated in another tab or window
								</p>
								<p className="text-xs/relaxed text-muted-foreground">
									{versionConflict}
								</p>
							</div>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isReloadingSession}
							onClick={() => void handleReloadAfterConflict()}
							className="shrink-0"
						>
							<RefreshCwIcon
								data-icon="inline-start"
								className={isReloadingSession ? "animate-spin" : undefined}
								aria-hidden="true"
							/>
							{isReloadingSession ? "Reloading…" : "Reload latest session"}
						</Button>
					</div>
				</div>
			) : null}

			{player.reviewing ? (
				<main
					id="main"
					className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12"
				>
					<AssessmentReviewSummary
						questions={assessment.questions}
						responses={player.responses}
						flaggedIds={player.flaggedIds}
						reviewSummary={reviewQuery.data}
						isSyncingReview={inFlightSaves > 0 || reviewQuery.isFetching}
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
								disabled={submit.isPending || Boolean(versionConflict)}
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
				warningMessage={reviewQuery.data?.warningMessage}
				isSubmitting={submit.isPending}
				submitError={submitError}
				onConfirm={() => void doSubmit()}
			/>
		</div>
	);
}

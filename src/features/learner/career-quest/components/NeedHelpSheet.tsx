"use client";

import {
	ArrowLeftIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	HelpCircleIcon,
	LightbulbIcon,
	Loader2Icon,
	LockIcon,
	RefreshCwIcon,
	SaveIcon,
	SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type {
	AssistanceActionType,
	CheckSimplerPracticeResponse,
	LearnerSafeChallenge,
	LearnerSafeMission,
	MissionAttempt,
} from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { useCheckSimplerPractice } from "@/features/learner/career-quest/hooks/use-career-quest";
import { cn } from "@/lib/utils";

interface NeedHelpSheetProps {
	enrollmentId: string;
	mission: LearnerSafeMission;
	attempt: MissionAttempt | null;
	currentChallenge: LearnerSafeChallenge | null;
	canUseActions: boolean;
	isRecording: boolean;
	onAssistance: (
		type: AssistanceActionType,
		challengeId?: string | null,
	) => void;
	onEquivalentRetry: () => void;
	onSaveAndExit: () => void;
}

/**
 * Persistent contextual "Need help?" drawer available throughout the Mission Player (Doc §4.7).
 * Server-authoritative assistance tracking: never exposes or checks answer keys on the client.
 */
export default function NeedHelpSheet({
	enrollmentId,
	mission,
	attempt,
	currentChallenge,
	canUseActions,
	isRecording,
	onAssistance,
	onEquivalentRetry,
	onSaveAndExit,
}: NeedHelpSheetProps) {
	const [open, setOpen] = useState(false);
	const [simplerState, setSimplerState] = useState<{
		challengeId: string | null;
		open: boolean;
		choice: string | undefined;
		result: CheckSimplerPracticeResponse | null;
	}>({
		challengeId: null,
		open: false,
		choice: undefined,
		result: null,
	});
	const checkSimplerPractice = useCheckSimplerPractice();

	const challengeId = currentChallenge?.id ?? null;
	const isCurrentSimpler = simplerState.challengeId === challengeId;
	const simplerOpen = isCurrentSimpler && simplerState.open;
	const simplerChoice = isCurrentSimpler ? simplerState.choice : undefined;
	const simplerResult = isCurrentSimpler ? simplerState.result : null;

	const isCheckpointRestricted = mission.restrictsAssistanceDuringAttempt;
	const hasDiscover = Boolean(mission.discoverStage);
	const isEvaluated =
		attempt?.status === "evaluated" || attempt?.status === "submitted";
	const hintAvailable = Boolean(currentChallenge?.hasHint);
	const workedExampleAvailable = Boolean(currentChallenge?.hasWorkedExample);
	const simplerAvailable = Boolean(currentChallenge?.hasSimplerPractice);
	const revealedSimplerPractice =
		currentChallenge?.revealedSimplerPractice ?? null;
	const isAssisted = attempt ? !attempt.isIndependent : false;

	const triggerAndClose = (
		type: AssistanceActionType,
		targetChallengeId?: string | null,
	) => {
		onAssistance(type, targetChallengeId);
		setOpen(false);
	};

	const handleToggleSimplerPractice = () => {
		const nextOpen = !simplerOpen;
		setSimplerState({
			challengeId,
			open: nextOpen,
			choice: nextOpen ? simplerChoice : undefined,
			result: nextOpen ? simplerResult : null,
		});
		if (nextOpen && !revealedSimplerPractice && currentChallenge) {
			onAssistance("simpler_practice", currentChallenge.id);
		}
	};

	const handleCheckSimplerPractice = () => {
		if (!attempt || !currentChallenge || !simplerChoice) return;
		const targetChallengeId = currentChallenge.id;
		checkSimplerPractice.mutate(
			{
				enrollmentId,
				attemptId: attempt.id,
				input: {
					challengeId: targetChallengeId,
					selectedOptionId: simplerChoice,
				},
			},
			{
				onSuccess: (res) =>
					setSimplerState((prev) =>
						prev.challengeId === targetChallengeId
							? { ...prev, result: res }
							: prev,
					),
				onError: (err) => toast.error(getErrorMessage(err)),
			},
		);
	};

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger asChild>
				<button
					type="button"
					className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				>
					<HelpCircleIcon className="size-4 text-primary" aria-hidden="true" />
					<span>Need help?</span>
				</button>
			</SheetTrigger>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
			>
				<SheetHeader className="border-b border-border px-6 py-5">
					<SheetTitle className="text-base font-bold">
						Need help &amp; recovery
					</SheetTitle>
					<SheetDescription className="text-sm/relaxed">
						Get unstuck without losing saved responses, completed missions, or
						earned XP.
					</SheetDescription>
				</SheetHeader>

				<div className="flex flex-1 flex-col gap-5 px-6 py-5">
					<div className="border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
						{isCheckpointRestricted ? (
							<p>
								<strong className="font-semibold text-foreground">
									Independent Chapter Checkpoint:
								</strong>{" "}
								Hints, worked examples, and simpler practice are restricted
								during checkpoint attempts so Mastery evidence stays
								independent. You can Save &amp; exit to review chapter missions
								anytime.
							</p>
						) : isAssisted ? (
							<p>
								<strong className="font-semibold text-foreground">
									Assisted attempt active:
								</strong>{" "}
								Constructive feedback remains available, and you can start an
								equivalent independent retry afterward to earn Mastery evidence.
							</p>
						) : (
							<p>
								<strong className="font-semibold text-foreground">
									Mastery independence rule:
								</strong>{" "}
								Using Hint, Guided Review, Worked Example, or Simpler Practice
								marks this attempt as assisted (excluded from Mastery). You can
								always run an equivalent independent retry afterward.
							</p>
						)}
					</div>

					<div className="flex flex-col divide-y divide-border border-y border-border">
						{hasDiscover ? (
							<div className="flex items-start justify-between gap-4 py-4">
								<div className="flex items-start gap-3">
									<ArrowLeftIcon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div>
										<p className="text-sm font-medium text-foreground">
											Back to Discover
										</p>
										<p className="text-xs/relaxed text-muted-foreground">
											Re-read the concept lesson without losing saved draft
											answers.
										</p>
									</div>
								</div>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isRecording || isCheckpointRestricted}
									onClick={() =>
										triggerAndClose("back_to_discover", currentChallenge?.id)
									}
								>
									Open
								</Button>
							</div>
						) : null}

						<div className="flex items-start justify-between gap-4 py-4">
							<div className="flex items-start gap-3">
								{isCheckpointRestricted ? (
									<LockIcon
										className="mt-0.5 size-4 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
								) : (
									<LightbulbIcon
										className="mt-0.5 size-4 shrink-0 text-warning"
										aria-hidden="true"
									/>
								)}
								<div>
									<p className="text-sm font-medium text-foreground">Hint</p>
									<p className="text-xs/relaxed text-muted-foreground">
										{isCheckpointRestricted
											? "Disabled during independent Chapter Checkpoints."
											: hintAvailable
												? "Reveal a focused clue without showing the full answer."
												: "No separate hint is configured for this challenge."}
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={
									!canUseActions ||
									isEvaluated ||
									isCheckpointRestricted ||
									!hintAvailable ||
									isRecording
								}
								onClick={() =>
									triggerAndClose("hint", currentChallenge?.id ?? null)
								}
							>
								Show hint
							</Button>
						</div>

						{hasDiscover ? (
							<div className="flex items-start justify-between gap-4 py-4">
								<div className="flex items-start gap-3">
									<BookOpenIcon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div>
										<p className="text-sm font-medium text-foreground">
											Review concept
										</p>
										<p className="text-xs/relaxed text-muted-foreground">
											Reopen the concept guide as an assisted review with saved
											answers intact.
										</p>
									</div>
								</div>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={
										!canUseActions ||
										isEvaluated ||
										isCheckpointRestricted ||
										isRecording
									}
									onClick={() =>
										triggerAndClose("review", currentChallenge?.id ?? null)
									}
								>
									Review
								</Button>
							</div>
						) : null}

						<div className="flex items-start justify-between gap-4 py-4">
							<div className="flex items-start gap-3">
								{isCheckpointRestricted ? (
									<LockIcon
										className="mt-0.5 size-4 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
								) : (
									<SparklesIcon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
								)}
								<div>
									<p className="text-sm font-medium text-foreground">
										Worked example
									</p>
									<p className="text-xs/relaxed text-muted-foreground">
										{isCheckpointRestricted
											? "Disabled during independent Chapter Checkpoints."
											: workedExampleAvailable
												? "View a parallel solved example with reasoning."
												: "No worked example configured for this challenge."}
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={
									!canUseActions ||
									isEvaluated ||
									isCheckpointRestricted ||
									!workedExampleAvailable ||
									isRecording
								}
								onClick={() =>
									triggerAndClose(
										"worked_example",
										currentChallenge?.id ?? null,
									)
								}
							>
								View
							</Button>
						</div>

						{simplerAvailable ? (
							<div className="flex flex-col gap-3 py-4">
								<div className="flex items-start justify-between gap-4">
									<div className="flex items-start gap-3">
										<CheckCircle2Icon
											className="mt-0.5 size-4 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<div>
											<p className="text-sm font-medium text-foreground">
												Simpler practice
											</p>
											<p className="text-xs/relaxed text-muted-foreground">
												Warm up with a prerequisite check verified by the server
												before returning to the main challenge.
											</p>
										</div>
									</div>
									<Button
										type="button"
										variant="outline"
										size="sm"
										disabled={
											!canUseActions ||
											isEvaluated ||
											isCheckpointRestricted ||
											isRecording
										}
										onClick={handleToggleSimplerPractice}
									>
										{simplerOpen ? "Hide" : "Try"}
									</Button>
								</div>

								{simplerOpen ? (
									revealedSimplerPractice ? (
										<div className="flex flex-col gap-3 border border-border bg-surface p-4">
											<p className="text-sm font-medium text-foreground">
												{revealedSimplerPractice.prompt}
											</p>
											<RadioGroup
												value={simplerChoice ?? ""}
												onValueChange={(val) => {
													setSimplerState({
														challengeId,
														open: true,
														choice: val,
														result: null,
													});
												}}
												className="flex flex-col gap-2"
											>
												{revealedSimplerPractice.options.map((opt) => {
													const active = simplerChoice === opt.id;
													const optId = `simpler-${currentChallenge?.id ?? "q"}-${opt.id}`;
													return (
														<label
															key={opt.id}
															htmlFor={optId}
															className={cn(
																"flex cursor-pointer items-center gap-2.5 border px-3 py-2 text-left text-xs transition-colors",
																active
																	? "border-primary bg-secondary font-medium text-foreground"
																	: "border-border bg-background text-foreground hover:border-primary/40",
															)}
														>
															<RadioGroupItem
																id={optId}
																value={opt.id}
																className="shrink-0"
															/>
															<span>{opt.label}</span>
														</label>
													);
												})}
											</RadioGroup>
											<Button
												type="button"
												size="sm"
												className="w-fit"
												disabled={
													!simplerChoice || checkSimplerPractice.isPending
												}
												onClick={handleCheckSimplerPractice}
											>
												{checkSimplerPractice.isPending ? (
													<>
														<Loader2Icon
															className="size-3.5 animate-spin"
															data-icon="inline-start"
															aria-hidden="true"
														/>
														Checking…
													</>
												) : (
													"Check answer"
												)}
											</Button>
											{simplerResult ? (
												<p className="border-t border-border pt-2.5 text-xs/relaxed text-foreground">
													<strong
														className={cn(
															"font-semibold",
															simplerResult.isCorrect
																? "text-success"
																: "text-highlight-strong",
														)}
													>
														{simplerResult.isCorrect ? "Correct:" : "Note:"}
													</strong>{" "}
													{simplerResult.explanation}
												</p>
											) : null}
										</div>
									) : (
										<div className="flex items-center gap-2 border border-border bg-surface p-4 text-xs text-muted-foreground">
											<Loader2Icon
												className="size-3.5 animate-spin text-primary"
												aria-hidden="true"
											/>
											Loading simpler practice warm-up…
										</div>
									)
								) : null}
							</div>
						) : null}

						<div className="flex items-start justify-between gap-4 py-4">
							<div className="flex items-start gap-3">
								<RefreshCwIcon
									className="mt-0.5 size-4 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<div>
									<p className="text-sm font-medium text-foreground">
										Retry with equivalent question
									</p>
									<p className="text-xs/relaxed text-muted-foreground">
										Start a fresh independent attempt with an equivalent
										variation so Mastery evidence counts.
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={!canUseActions || isRecording}
								onClick={() => {
									setOpen(false);
									onEquivalentRetry();
								}}
							>
								Retry
							</Button>
						</div>

						<div className="flex items-start justify-between gap-4 py-4">
							<div className="flex items-start gap-3">
								<SaveIcon
									className="mt-0.5 size-4 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
								<div>
									<p className="text-sm font-medium text-foreground">
										Save &amp; exit
									</p>
									<p className="text-xs/relaxed text-muted-foreground">
										Save your current stage and responses to resume later.
									</p>
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => {
									setOpen(false);
									onSaveAndExit();
								}}
							>
								Save &amp; exit
							</Button>
						</div>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	);
}

"use client";

import {
	ArrowLeftIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	HelpCircleIcon,
	LightbulbIcon,
	LockIcon,
	RefreshCwIcon,
	SaveIcon,
	SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import type {
	AssistanceActionType,
	Challenge,
	MissionAttempt,
	QuestMission,
} from "@/api/contracts/learner/career-quest";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import ChoiceResponse from "@/features/assessment/components/ChoiceResponse";

type NeedHelpSheetProps = {
	mission: QuestMission;
	attempt: MissionAttempt | null;
	currentChallenge: Challenge | null;
	canUseActions: boolean;
	isRecording: boolean;
	onAssistance: (
		type: AssistanceActionType,
		challengeId?: string | null,
	) => void;
	onEquivalentRetry: () => void;
	onSaveAndExit: () => void;
};

/**
 * Persistent contextual "Need Help?" panel throughout the unified Quest Mission player (Doc §4.7).
 * Uses the same learning engine for all recovery actions and clearly distinguishes
 * assisted practice from independent Mastery-eligible attempts.
 */
export default function NeedHelpSheet({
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
	const [simplerOpen, setSimplerOpen] = useState(false);
	const [simplerChoice, setSimplerChoice] = useState<string | undefined>(
		undefined,
	);
	const [simplerChecked, setSimplerChecked] = useState(false);

	const isCheckpointRestricted = mission.restrictsAssistanceDuringAttempt;
	const hasDiscover = Boolean(mission.content.discoverStage);
	const isEvaluated = attempt?.status === "evaluated";
	const hintAvailable = Boolean(currentChallenge?.hint);
	const workedExampleAvailable = Boolean(currentChallenge?.workedExample);
	const simplerPractice = currentChallenge?.simplerPractice ?? null;
	const isAssisted = attempt ? !attempt.isIndependent : false;

	const triggerAndClose = (
		type: AssistanceActionType,
		challengeId?: string | null,
	) => {
		onAssistance(type, challengeId);
		setOpen(false);
	};

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger asChild>
				<Button
					type="button"
					variant="outline"
					size="xl"
					className="gap-2 px-3.5 text-sm"
				>
					<HelpCircleIcon className="size-4" aria-hidden="true" />
					<span>Need Help?</span>
				</Button>
			</SheetTrigger>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-base font-semibold">
						Need Help &amp; Recovery
					</SheetTitle>
					<SheetDescription className="text-sm/relaxed">
						Get unstuck without losing saved responses, completed missions, or
						earned XP.
					</SheetDescription>
				</SheetHeader>

				<div className="flex flex-1 flex-col gap-6 px-6 py-5">
					{/* Independence transparency banner */}
					<div className="border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-muted-foreground">
						{isCheckpointRestricted ? (
							<p>
								<strong className="font-medium text-foreground">
									Independent Chapter Checkpoint:
								</strong>{" "}
								Hints, worked examples, and simpler practice are restricted
								during scoring-critical checkpoint attempts so passing evidence
								remains independent. You can Save and Exit to review chapter
								missions anytime.
							</p>
						) : isAssisted ? (
							<p>
								<strong className="font-medium text-foreground">
									Assisted attempt active:
								</strong>{" "}
								You used learning assistance in this attempt. Constructive
								feedback stays available, and you can launch an equivalent
								independent retry afterward to earn Mastery evidence.
							</p>
						) : (
							<p>
								<strong className="font-medium text-foreground">
									Independence rule:
								</strong>{" "}
								Using Hint, Worked Example, Review, or Simpler Practice during a
								challenge marks this attempt as assisted and excludes it from
								Mastery. An equivalent independent retry is available afterward.
							</p>
						)}
					</div>

					<div className="flex flex-col divide-y border-y">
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
											Re-read the concept explanation and code example. Saved
											draft answers remain intact.
										</p>
									</div>
								</div>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={isRecording}
									onClick={() => triggerAndClose("back_to_discover")}
								>
									Open
								</Button>
							</div>
						) : null}

						{/* Hint */}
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
												? "Reveal a focused clue without showing the full answer. Marks attempt as assisted."
												: "No separate hint is configured for this step."}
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
								Show Hint
							</Button>
						</div>

						{/* Review Concept */}
						{hasDiscover ? (
							<div className="flex items-start justify-between gap-4 py-4">
								<div className="flex items-start gap-3">
									<BookOpenIcon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div>
										<p className="text-sm font-medium text-foreground">
											Guided Review
										</p>
										<p className="text-xs/relaxed text-muted-foreground">
											Reopen Discover as an assisted review checkpoint while
											keeping draft answers saved.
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

						{/* Worked Example */}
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
										Worked Example
									</p>
									<p className="text-xs/relaxed text-muted-foreground">
										{isCheckpointRestricted
											? "Disabled during independent Chapter Checkpoints."
											: workedExampleAvailable
												? "Inspect a parallel worked reasoning example. Marks attempt as assisted."
												: "No worked example configured for this step."}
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

						{/* Simpler Practice */}
						{simplerPractice ? (
							<div className="flex flex-col gap-3 py-4">
								<div className="flex items-start justify-between gap-4">
									<div className="flex items-start gap-3">
										<CheckCircle2Icon
											className="mt-0.5 size-4 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<div>
											<p className="text-sm font-medium text-foreground">
												Simpler Practice
											</p>
											<p className="text-xs/relaxed text-muted-foreground">
												Warm up with a prerequisite micro-check inside the same
												engine.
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
										onClick={() => {
											setSimplerOpen((v) => !v);
											if (!simplerOpen) {
												onAssistance(
													"simpler_practice",
													currentChallenge?.id ?? null,
												);
											}
										}}
									>
										{simplerOpen ? "Hide" : "Try"}
									</Button>
								</div>

								{simplerOpen ? (
									<div className="flex flex-col gap-3 border bg-surface p-4">
										<p className="text-sm font-medium text-foreground">
											{simplerPractice.prompt}
										</p>
										<ChoiceResponse
											questionId={`simpler-${currentChallenge?.id ?? "q"}`}
											options={simplerPractice.options}
											value={simplerChoice}
											onChange={(opt) => {
												setSimplerChoice(opt);
												setSimplerChecked(false);
											}}
											labelledBy={`simpler-${currentChallenge?.id ?? "q"}-lbl`}
										/>
										<Button
											type="button"
											size="sm"
											className="w-fit"
											disabled={!simplerChoice}
											onClick={() => setSimplerChecked(true)}
										>
											Check Practice Answer
										</Button>
										{simplerChecked ? (
											<p className="border-t pt-2 text-xs/relaxed text-foreground">
												<strong>
													{simplerChoice === simplerPractice.correctOptionId
														? "Accurate:"
														: "Review:"}
												</strong>{" "}
												{simplerPractice.explanation}
											</p>
										) : null}
									</div>
								) : null}
							</div>
						) : null}

						{/* Equivalent Independent Retry */}
						<div className="flex items-start justify-between gap-4 py-4">
							<div className="flex items-start gap-3">
								<RefreshCwIcon
									className="mt-0.5 size-4 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<div>
									<p className="text-sm font-medium text-foreground">
										Retry with Equivalent Question
									</p>
									<p className="text-xs/relaxed text-muted-foreground">
										Start a fresh independent attempt with an equivalent
										variation so your mastery evidence counts.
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

						{/* Save and Exit */}
						<div className="flex items-start justify-between gap-4 py-4">
							<div className="flex items-start gap-3">
								<SaveIcon
									className="mt-0.5 size-4 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
								<div>
									<p className="text-sm font-medium text-foreground">
										Save and Exit
									</p>
									<p className="text-xs/relaxed text-muted-foreground">
										Keep your draft saved and resume later without losing work.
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
								Save &amp; Exit
							</Button>
						</div>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	);
}

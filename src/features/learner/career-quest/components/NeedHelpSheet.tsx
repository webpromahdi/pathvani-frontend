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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface NeedHelpSheetProps {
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
}

/**
 * Persistent contextual "Need help?" drawer available throughout the Mission Player (Doc §4.7).
 * Supports Back to Discover, Hint, Guided Review, Worked Example, Simpler Practice,
 * Equivalent Independent Retry, and Save & Exit while enforcing checkpoint rules.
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
									disabled={isRecording}
									onClick={() => triggerAndClose("back_to_discover")}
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
												Simpler practice
											</p>
											<p className="text-xs/relaxed text-muted-foreground">
												Warm up with a prerequisite check before returning to
												the main challenge.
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
									<div className="flex flex-col gap-3 border border-border bg-surface p-4">
										<p className="text-sm font-medium text-foreground">
											{simplerPractice.prompt}
										</p>
										<RadioGroup
											value={simplerChoice ?? ""}
											onValueChange={(val) => {
												setSimplerChoice(val);
												setSimplerChecked(false);
											}}
											className="flex flex-col gap-2"
										>
											{simplerPractice.options.map((opt) => {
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
											disabled={!simplerChoice}
											onClick={() => setSimplerChecked(true)}
										>
											Check answer
										</Button>
										{simplerChecked ? (
											<p className="border-t border-border pt-2.5 text-xs/relaxed text-foreground">
												<strong className="font-semibold">
													{simplerChoice === simplerPractice.correctOptionId
														? "Correct:"
														: "Note:"}
												</strong>{" "}
												{simplerPractice.explanation}
											</p>
										) : null}
									</div>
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

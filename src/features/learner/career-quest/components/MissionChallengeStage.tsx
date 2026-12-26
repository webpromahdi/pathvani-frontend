"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	LightbulbIcon,
	Loader2Icon,
	RotateCcwIcon,
	ShieldAlertIcon,
} from "lucide-react";
import type {
	LearnerSafeChallenge,
	MissionAttempt,
	MissionResponse,
} from "@/api/contracts/learner/career-quest";
import CodeBlock from "@/components/shared/CodeBlock";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/features/assessment/lib";
import { challengeResponseModeLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

interface MissionChallengeStageProps {
	challenge: LearnerSafeChallenge;
	challengeIndex: number;
	totalChallenges: number;
	attempt: MissionAttempt | null;
	response: MissionResponse | undefined;
	hasDiscover: boolean;
	disabled: boolean;
	isEvaluatedLocked: boolean;
	isSubmitting: boolean;
	submitError: string | null;
	onChangeResponse: (response: MissionResponse) => void;
	onBack: () => void;
	onViewFeedback?: () => void;
	onNextOrSubmit: () => void;
}

export default function MissionChallengeStage({
	challenge,
	challengeIndex,
	totalChallenges,
	attempt,
	response,
	hasDiscover,
	disabled,
	isEvaluatedLocked,
	isSubmitting,
	submitError,
	onChangeResponse,
	onBack,
	onViewFeedback,
	onNextOrSubmit,
}: MissionChallengeStageProps) {
	const effectiveMode = challenge.responseMode;
	const options = challenge.options;
	const promptId = `challenge-${challenge.id}-prompt`;
	const isLastChallenge = challengeIndex === totalChallenges - 1;
	const nowIso = () => new Date().toISOString();
	const effectiveDisabled = disabled || isEvaluatedLocked;

	const selectedSingle =
		response?.responseType === "single_choice" ? response.optionId : undefined;
	const selectedMultiple =
		response?.responseType === "multiple_choice"
			? (response.optionIds ?? [])
			: [];

	const toggleMultiOption = (optionId: string) => {
		const nextSet = new Set(selectedMultiple);
		if (nextSet.has(optionId)) nextSet.delete(optionId);
		else nextSet.add(optionId);
		onChangeResponse({
			challengeId: challenge.id,
			responseType: "multiple_choice",
			optionIds: Array.from(nextSet),
			updatedAt: nowIso(),
		});
	};

	const backLabel =
		challengeIndex > 0
			? "Previous challenge"
			: hasDiscover
				? "Back to Discover"
				: "Back to Brief";

	const submitLabel =
		effectiveMode === "multiple_choice"
			? "Submit answers"
			: isLastChallenge && totalChallenges > 1
				? "Submit final answer"
				: "Submit answer";

	const isAssisted = attempt ? !attempt.isIndependent : false;

	return (
		<article
			aria-labelledby={promptId}
			className="flex flex-col gap-5 border border-border bg-card p-6 sm:p-8"
		>
			{/* Assisted learning transparency banner */}
			{isAssisted ? (
				<div
					role="status"
					className="flex items-start gap-2.5 border border-warning/40 bg-surface px-4 py-2.5 text-xs/relaxed text-foreground"
				>
					<ShieldAlertIcon
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<p>
						Assisted learning active — constructive feedback is saved, excluded
						from Mastery until you complete an equivalent independent retry.
					</p>
				</div>
			) : null}

			{/* Evaluated challenge immutability notice */}
			{isEvaluatedLocked ? (
				<div
					role="status"
					className="flex flex-wrap items-center justify-between gap-3 border border-success/35 bg-surface px-4 py-2.5 text-xs text-foreground"
				>
					<span className="inline-flex items-center gap-2">
						<CheckCircle2Icon
							className="size-4 shrink-0 text-success"
							aria-hidden="true"
						/>
						This challenge has already been evaluated and locked for this
						attempt.
					</span>
					{onViewFeedback ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onViewFeedback}
						>
							View feedback
						</Button>
					) : null}
				</div>
			) : null}

			{/* Top meta row */}
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
					<span>
						Challenge {challengeIndex + 1} of {totalChallenges}
					</span>
					{challenge.isRetryVariant || attempt?.isEquivalentRetry ? (
						<span className="bg-secondary px-2 py-0.5 text-[10px] text-primary">
							Equivalent retry
						</span>
					) : null}
				</div>
				<span className="text-xs text-muted-foreground">
					{challengeResponseModeLabels[effectiveMode]}
				</span>
			</div>

			{/* Scenario box */}
			{challenge.scenario ? (
				<div className="bg-surface px-4 py-3.5 text-[15px]/relaxed text-foreground">
					{challenge.scenario}
				</div>
			) : null}

			{/* Question prompt */}
			<h2
				id={promptId}
				className="text-xl/snug font-bold tracking-tight text-balance text-foreground sm:text-[1.375rem]/snug"
			>
				{challenge.prompt}
			</h2>

			{/* Optional read-only code snippet */}
			{challenge.code ? <CodeBlock snippet={challenge.code} /> : null}

			{/* Server-Revealed Hint */}
			{challenge.revealedHint ? (
				<div
					role="note"
					className="flex items-start gap-3 border border-warning/40 bg-surface px-4 py-3 text-sm/relaxed text-foreground"
				>
					<LightbulbIcon
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<div>
						<p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-warning uppercase">
							Hint (Assisted learning)
						</p>
						<p className="mt-1 text-muted-foreground">
							{challenge.revealedHint}
						</p>
					</div>
				</div>
			) : null}

			{/* Server-Revealed Worked Example */}
			{challenge.revealedWorkedExample ? (
				<div
					role="note"
					className="flex items-start gap-3 border border-primary/35 bg-surface px-4 py-3 text-sm/relaxed text-foreground"
				>
					<BookOpenIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div>
						<p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
							Worked example (Assisted learning)
						</p>
						<p className="mt-1 text-muted-foreground">
							{challenge.revealedWorkedExample}
						</p>
					</div>
				</div>
			) : null}

			{/* Interactive Response Area */}
			<div
				className={cn(effectiveDisabled && "pointer-events-none opacity-80")}
			>
				{effectiveMode === "single_choice" && options.length > 0 ? (
					<RadioGroup
						aria-labelledby={promptId}
						disabled={effectiveDisabled}
						value={selectedSingle ?? ""}
						onValueChange={(optionId) =>
							onChangeResponse({
								challengeId: challenge.id,
								responseType: "single_choice",
								optionId,
								updatedAt: nowIso(),
							})
						}
						className="flex flex-col gap-2.5"
					>
						{options.map((opt, idx) => {
							const isSelected = selectedSingle === opt.id;
							const letter = LETTERS[idx] ?? String(idx + 1);
							const inputId = `${challenge.id}-radio-${opt.id}`;
							return (
								<label
									key={opt.id}
									htmlFor={inputId}
									className={cn(
										"flex w-full cursor-pointer items-center gap-3.5 border px-4 py-3.5 text-left transition-colors",
										isSelected
											? "border-primary bg-surface-strong/75 dark:bg-surface-strong/65"
											: "border-border bg-card hover:border-primary/45 hover:bg-surface/60",
									)}
								>
									<RadioGroupItem
										id={inputId}
										value={opt.id}
										className="shrink-0"
									/>
									<span
										className={cn(
											"w-5 shrink-0 font-mono text-xs font-semibold",
											isSelected ? "text-primary" : "text-muted-foreground",
										)}
									>
										{letter}
									</span>
									<span
										className={cn(
											"flex-1 text-sm/relaxed text-foreground sm:text-[15px]/relaxed",
											isSelected && "font-medium",
										)}
									>
										{opt.label}
									</span>
								</label>
							);
						})}
					</RadioGroup>
				) : effectiveMode === "multiple_choice" && options.length > 0 ? (
					<div className="flex flex-col gap-2.5">
						<p className="text-xs text-muted-foreground">
							Select all options that apply.
						</p>
						<fieldset
							aria-labelledby={promptId}
							className="flex flex-col gap-2.5 border-0 p-0"
						>
							{options.map((opt, idx) => {
								const isSelected = selectedMultiple.includes(opt.id);
								const letter = LETTERS[idx] ?? String(idx + 1);
								const inputId = `${challenge.id}-opt-${opt.id}`;
								return (
									<label
										key={opt.id}
										htmlFor={inputId}
										className={cn(
											"flex w-full cursor-pointer items-center gap-3.5 border px-4 py-3.5 text-left transition-colors",
											isSelected
												? "border-primary bg-surface-strong/75 dark:bg-surface-strong/65"
												: "border-border bg-card hover:border-primary/45 hover:bg-surface/60",
										)}
									>
										<Checkbox
											id={inputId}
											checked={isSelected}
											disabled={effectiveDisabled}
											onCheckedChange={() => toggleMultiOption(opt.id)}
										/>
										<span
											className={cn(
												"w-5 shrink-0 font-mono text-xs font-semibold",
												isSelected ? "text-primary" : "text-muted-foreground",
											)}
										>
											{letter}
										</span>
										<span
											className={cn(
												"flex-1 text-sm/relaxed text-foreground sm:text-[15px]/relaxed",
												isSelected && "font-medium",
											)}
										>
											{opt.label}
										</span>
									</label>
								);
							})}
						</fieldset>
					</div>
				) : effectiveMode === "code_response" ? (
					<div className="flex flex-col gap-4">
						<div className="flex flex-col gap-2">
							<div className="flex flex-wrap items-center justify-between gap-2 border border-b-0 border-border bg-surface px-3.5 py-2 font-mono text-[11px] text-muted-foreground">
								<span className="font-semibold text-foreground uppercase">
									{challenge.codeLanguage ?? "code"} editor
								</span>
								<div className="flex items-center gap-3">
									<span>Static review · code is never executed</span>
									{challenge.codeStarter ? (
										<button
											type="button"
											disabled={effectiveDisabled}
											onClick={() =>
												onChangeResponse({
													challengeId: challenge.id,
													responseType: "code_response",
													text: challenge.codeStarter ?? "",
													explanation: response?.explanation,
													updatedAt: nowIso(),
												})
											}
											className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
										>
											<RotateCcwIcon className="size-3" aria-hidden="true" />
											Reset
										</button>
									) : null}
								</div>
							</div>
							<Textarea
								id={`${challenge.id}-code`}
								aria-labelledby={promptId}
								aria-describedby={`${challenge.id}-code-meta`}
								disabled={effectiveDisabled}
								value={
									response?.text !== undefined
										? response.text
										: (challenge.codeStarter ?? "")
								}
								onChange={(event) =>
									onChangeResponse({
										challengeId: challenge.id,
										responseType: "code_response",
										text: event.target.value,
										explanation: response?.explanation,
										updatedAt: nowIso(),
									})
								}
								placeholder={
									challenge.placeholder ??
									"Write your code solution or fix here..."
								}
								maxLength={challenge.maxLength ?? 12000}
								rows={9}
								spellCheck={false}
								className="min-h-48 bg-background font-mono text-[13px]/relaxed"
							/>
							<div
								id={`${challenge.id}-code-meta`}
								className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
							>
								<span>
									Write clear, readable code. Submitted code is evaluated
									statically and never executed.
								</span>
								<span className="font-mono tabular-nums" aria-live="polite">
									{countWords(response?.text ?? "")} words
								</span>
							</div>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label
								htmlFor={`${challenge.id}-code-explanation`}
								className="text-xs font-medium text-muted-foreground"
							>
								Brief reasoning (optional)
							</Label>
							<Textarea
								id={`${challenge.id}-code-explanation`}
								disabled={effectiveDisabled}
								value={response?.explanation ?? ""}
								onChange={(event) =>
									onChangeResponse({
										challengeId: challenge.id,
										responseType: "code_response",
										text: response?.text ?? challenge.codeStarter ?? "",
										explanation: event.target.value,
										updatedAt: nowIso(),
									})
								}
								placeholder="Optionally explain why your fix works or what edge case it handles..."
								maxLength={4000}
								rows={3}
								className="bg-background text-sm/relaxed"
							/>
						</div>
					</div>
				) : (
					<div className="flex flex-col gap-2">
						<Textarea
							id={`${challenge.id}-text`}
							aria-labelledby={promptId}
							aria-describedby={`${challenge.id}-text-meta`}
							disabled={effectiveDisabled}
							value={response?.text ?? ""}
							onChange={(event) =>
								onChangeResponse({
									challengeId: challenge.id,
									responseType: "text",
									text: event.target.value,
									updatedAt: nowIso(),
								})
							}
							placeholder={
								challenge.placeholder ??
								"Explain your reasoning clearly in your own words..."
							}
							maxLength={challenge.maxLength ?? 6000}
							rows={6}
							className="min-h-36 bg-background text-sm/relaxed"
						/>
						<div
							id={`${challenge.id}-text-meta`}
							className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
						>
							<span>
								{challenge.minWords
									? `Aim for at least ${challenge.minWords} words. Alternative valid phrasing is accepted.`
									: "Explain the concept clearly in your own words."}
							</span>
							<span className="font-mono tabular-nums" aria-live="polite">
								{countWords(response?.text ?? "")} words
							</span>
						</div>
					</div>
				)}
			</div>

			{submitError ? <FormErrorAlert message={submitError} /> : null}

			{/* Card Footer */}
			<div className="mt-1 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
				<Button
					type="button"
					variant="ghost"
					size="lg"
					onClick={onBack}
					className="px-2 text-sm font-medium text-primary hover:bg-transparent hover:text-primary/80"
				>
					<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
					{backLabel}
				</Button>

				{isEvaluatedLocked && onViewFeedback ? (
					<Button
						type="button"
						size="xl"
						onClick={onViewFeedback}
						className="w-full sm:w-auto"
					>
						View feedback
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</Button>
				) : (
					<Button
						type="button"
						size="xl"
						disabled={effectiveDisabled || isSubmitting}
						onClick={onNextOrSubmit}
						className="w-full sm:w-auto"
					>
						{isSubmitting ? (
							<>
								<Loader2Icon
									className="size-4 animate-spin"
									data-icon="inline-start"
									aria-hidden="true"
								/>
								Evaluating…
							</>
						) : (
							<>
								{submitLabel}
								<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
							</>
						)}
					</Button>
				)}
			</div>
		</article>
	);
}

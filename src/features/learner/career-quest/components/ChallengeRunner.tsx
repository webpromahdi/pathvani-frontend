"use client";

import { BookOpenIcon, LightbulbIcon } from "lucide-react";
import type {
	Challenge,
	MissionResponse,
} from "@/api/contracts/learner/career-quest";
import CodeBlock from "@/components/shared/CodeBlock";
import { Textarea } from "@/components/ui/textarea";
import ChoiceResponse from "@/features/assessment/components/ChoiceResponse";
import TextResponse from "@/features/assessment/components/TextResponse";
import { countWords } from "@/features/assessment/lib";
import { challengeTypeLabels } from "@/features/learner/career-quest/lib/quest-labels";

type ChallengeRunnerProps = {
	challenge: Challenge;
	index: number;
	total: number;
	skillName: string;
	chapterTitle: string;
	response: MissionResponse | undefined;
	onChange: (response: MissionResponse) => void;
	useRetryVariant?: boolean;
	hintRevealed?: boolean;
	workedExampleRevealed?: boolean;
	disabled?: boolean;
};

/**
 * Reusable interactive challenge renderer supporting all Career Quest challenge formats:
 * MCQ, definition, comparison, conceptual, reasoning, code analysis, debugging,
 * scenario-based, follow-up, and practical code responses.
 * Never executes learner-submitted code and never exposes reference answers before submission.
 */
export default function ChallengeRunner({
	challenge,
	index,
	total,
	skillName,
	chapterTitle,
	response,
	onChange,
	useRetryVariant = false,
	hintRevealed = false,
	workedExampleRevealed = false,
	disabled = false,
}: ChallengeRunnerProps) {
	const variant = useRetryVariant ? challenge.retryVariant : undefined;
	const prompt = variant?.prompt ?? challenge.prompt;
	const scenario = variant?.scenario ?? challenge.scenario;
	const code = variant?.code ?? challenge.code;
	const options = variant?.options ?? challenge.options;
	const effectiveMode =
		options &&
		options.length > 0 &&
		(variant?.correctOptionId ?? challenge.correctOptionId)
			? "single_choice"
			: challenge.responseMode;

	const promptId = `challenge-${challenge.id}-prompt`;
	const nowIso = () => new Date().toISOString();

	return (
		<article aria-labelledby={promptId} className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
				<span className="text-highlight-strong">
					Challenge {index + 1} of {total}
				</span>
				<span aria-hidden="true">·</span>
				<span>{challengeTypeLabels[challenge.challengeType]}</span>
				<span aria-hidden="true">·</span>
				<span>
					{skillName} / {chapterTitle}
				</span>
				{useRetryVariant && variant ? (
					<>
						<span aria-hidden="true">·</span>
						<span className="text-primary">Equivalent retry variation</span>
					</>
				) : null}
			</div>

			{scenario ? (
				<div className="border-l-2 border-primary bg-surface px-4 py-3 text-[15px]/relaxed text-foreground">
					<p className="mb-1 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
						Workplace scenario
					</p>
					{scenario}
				</div>
			) : null}

			<h2
				id={promptId}
				className="text-xl/snug font-semibold text-balance text-foreground sm:text-2xl/snug"
			>
				{prompt}
			</h2>

			{code ? <CodeBlock snippet={code} /> : null}

			{hintRevealed && challenge.hint ? (
				<div
					role="note"
					className="flex items-start gap-3 border border-warning/40 bg-surface px-4 py-3 text-sm/relaxed text-foreground"
				>
					<LightbulbIcon
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<div>
						<p className="font-mono text-[11px] font-medium tracking-wider text-warning uppercase">
							Hint (Assisted learning)
						</p>
						<p className="mt-1 text-muted-foreground">{challenge.hint}</p>
					</div>
				</div>
			) : null}

			{workedExampleRevealed && challenge.workedExample ? (
				<div
					role="note"
					className="flex items-start gap-3 border border-primary/35 bg-surface px-4 py-3 text-sm/relaxed text-foreground"
				>
					<BookOpenIcon
						className="mt-0.5 size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div>
						<p className="font-mono text-[11px] font-medium tracking-wider text-primary uppercase">
							Worked Example (Assisted learning)
						</p>
						<p className="mt-1 text-muted-foreground">
							{challenge.workedExample}
						</p>
					</div>
				</div>
			) : null}

			<div className={disabled ? "pointer-events-none opacity-80" : undefined}>
				{effectiveMode === "single_choice" && options ? (
					<ChoiceResponse
						questionId={challenge.id}
						options={options}
						value={
							response?.responseType === "single_choice"
								? response.optionId
								: undefined
						}
						onChange={(optionId) =>
							onChange({
								challengeId: challenge.id,
								responseType: "single_choice",
								optionId,
								updatedAt: nowIso(),
							})
						}
						labelledBy={promptId}
					/>
				) : effectiveMode === "code_response" ? (
					<div className="flex flex-col gap-2">
						<div className="flex items-center justify-between border border-b-0 bg-surface px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
							<span className="uppercase">
								{challenge.codeLanguage ?? "code"} response editor
							</span>
							<span>Static prototype review · code is not executed</span>
						</div>
						<Textarea
							id={`${challenge.id}-code`}
							aria-labelledby={promptId}
							aria-describedby={`${challenge.id}-code-hint`}
							value={
								response?.text !== undefined
									? response.text
									: (challenge.codeStarter ?? "")
							}
							onChange={(event) =>
								onChange({
									challengeId: challenge.id,
									responseType: "code_response",
									text: event.target.value,
									updatedAt: nowIso(),
								})
							}
							placeholder={
								challenge.placeholder ?? "Write your code or technical fix..."
							}
							maxLength={challenge.maxLength ?? 2500}
							rows={9}
							spellCheck={false}
							className="min-h-48 font-mono text-[13px]/relaxed"
						/>
						<div
							id={`${challenge.id}-code-hint`}
							className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"
						>
							<span>
								Write clear, readable code or explain the exact fix. Arbitrary
								code is never executed in this prototype.
							</span>
							<span className="font-mono" aria-live="polite">
								{countWords(response?.text ?? "")} words
							</span>
						</div>
					</div>
				) : (
					<TextResponse
						id={`${challenge.id}-answer`}
						labelledBy={promptId}
						value={response?.text ?? ""}
						onChange={(text) =>
							onChange({
								challengeId: challenge.id,
								responseType: "text",
								text,
								updatedAt: nowIso(),
							})
						}
						placeholder={challenge.placeholder}
						minWords={challenge.minWords}
						maxLength={challenge.maxLength}
					/>
				)}
			</div>
		</article>
	);
}

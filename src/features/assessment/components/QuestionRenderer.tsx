"use client";

import { FlagIcon } from "lucide-react";
import type {
	AssessmentQuestion,
	AssessmentResponse,
} from "@/api/contracts/assessment";
import CodeBlock from "@/components/shared/CodeBlock";
import { Textarea } from "@/components/ui/textarea";
import ChoiceResponse from "@/features/assessment/components/ChoiceResponse";
import { questionFormatLabels } from "@/features/assessment/lib";
import { cn } from "@/lib/utils";

type QuestionRendererProps = {
	question: AssessmentQuestion;
	index: number;
	total: number;
	response: AssessmentResponse | undefined;
	isFlagged: boolean;
	onChange: (response: AssessmentResponse) => void;
	onToggleFlag: () => void;
};

/**
 * Single-question assessment view supporting both single-choice and written responses.
 * Intentionally reveals no hints, answers, or correctness feedback during the test.
 */
export default function QuestionRenderer({
	question,
	index,
	total,
	response,
	isFlagged,
	onChange,
	onToggleFlag,
}: QuestionRendererProps) {
	const promptId = `${question.id}-prompt`;
	const answerId = `${question.id}-answer`;
	const textValue = response?.type === "text" ? response.text : "";
	const choiceValue =
		response?.type === "single_choice" ? response.optionId : undefined;
	const formatLabel = questionFormatLabels[question.format] ?? "Short answer";
	const placeholder =
		question.response.type === "text"
			? (question.response.placeholder ?? "Write your answer here...")
			: "Write your answer here...";
	const maxLength =
		question.response.type === "text" ? question.response.maxLength : 2000;

	return (
		<article aria-labelledby={promptId} className="flex flex-col">
			<div className="flex flex-wrap items-center gap-2.5">
				<span aria-hidden="true" className="size-2 shrink-0 bg-highlight" />
				<span className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					Question {index + 1} of {total}
				</span>
				<span aria-hidden="true" className="text-border">
					|
				</span>
				<span className="text-xs font-medium text-muted-foreground sm:text-[13px]">
					{formatLabel}
				</span>
			</div>

			{question.scenario ? (
				<div className="mt-4 border-l-2 border-primary bg-surface px-4 py-3 text-sm/relaxed text-foreground">
					{question.scenario}
				</div>
			) : null}

			<h1
				id={promptId}
				className="mt-4 text-2xl/tight font-bold tracking-tight text-foreground sm:text-[1.875rem]/tight"
			>
				{question.prompt}
			</h1>

			{question.code ? (
				<div className="mt-5">
					<CodeBlock snippet={question.code} />
				</div>
			) : null}

			<div className="mt-7 flex flex-col gap-2.5">
				{question.response.type === "single_choice" &&
				question.response.options.length > 0 ? (
					<>
						<p className="text-sm font-semibold text-foreground">
							Choose the best answer
						</p>
						<ChoiceResponse
							questionId={question.id}
							options={question.response.options}
							value={choiceValue}
							labelledBy={promptId}
							onChange={(optionId) =>
								onChange({
									questionId: question.id,
									type: "single_choice",
									optionId,
									updatedAt: new Date().toISOString(),
								})
							}
						/>
					</>
				) : (
					<>
						<label
							htmlFor={answerId}
							className="text-sm font-semibold text-foreground"
						>
							Your answer
						</label>
						<Textarea
							id={answerId}
							aria-labelledby={promptId}
							value={textValue}
							onChange={(event) =>
								onChange({
									questionId: question.id,
									type: "text",
									text: event.target.value,
									updatedAt: new Date().toISOString(),
								})
							}
							placeholder={placeholder}
							maxLength={maxLength}
							rows={8}
							className="min-h-56 resize-y border-input bg-background px-4 py-3.5 text-[15px]/relaxed text-foreground placeholder:text-muted-foreground/75 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/30 dark:bg-card"
						/>
					</>
				)}
			</div>

			<div className="mt-4">
				<button
					type="button"
					onClick={onToggleFlag}
					aria-pressed={isFlagged}
					className={cn(
						"inline-flex items-center gap-2 py-1 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
						isFlagged
							? "text-primary"
							: "text-muted-foreground hover:text-foreground",
					)}
				>
					<FlagIcon
						className={cn(
							"size-4 shrink-0",
							isFlagged && "fill-primary/20 text-primary",
						)}
						aria-hidden="true"
					/>
					<span>{isFlagged ? "Flagged for review" : "Flag for review"}</span>
				</button>
			</div>
		</article>
	);
}

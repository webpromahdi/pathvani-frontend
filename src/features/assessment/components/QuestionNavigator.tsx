"use client";

import { FlagIcon } from "lucide-react";
import type {
	AssessmentQuestion,
	ResponseMap,
} from "@/api/contracts/assessment";
import { Button } from "@/components/ui/button";
import { countAnswered, isAnswered } from "@/features/assessment/lib";
import { cn } from "@/lib/utils";

type QuestionNavigatorProps = {
	questions: AssessmentQuestion[];
	responses: ResponseMap;
	flaggedIds: readonly string[];
	currentIndex: number | null;
	onSelect: (index: number) => void;
	onReview: () => void;
	embedded?: boolean;
};

export default function QuestionNavigator({
	questions,
	responses,
	flaggedIds,
	currentIndex,
	onSelect,
	onReview,
	embedded = false,
}: QuestionNavigatorProps) {
	const answeredCount = countAnswered(questions, responses);
	const flaggedSet = new Set(flaggedIds);

	return (
		<div
			className={cn(
				"flex flex-col",
				!embedded && "border border-border bg-card p-6",
			)}
		>
			<div>
				<h2 className="text-base font-bold tracking-tight text-foreground">
					Questions
				</h2>
				<p className="mt-0.5 text-xs text-muted-foreground">
					{answeredCount} of {questions.length} answered
					{flaggedIds.length > 0 ? ` · ${flaggedIds.length} flagged` : ""}
				</p>
			</div>

			<ol aria-label="Questions" className="mt-5 grid grid-cols-3 gap-2.5">
				{questions.map((question, index) => {
					const answered = isAnswered(responses[question.id]);
					const current = index === currentIndex;
					const flagged = flaggedSet.has(question.id);
					const statusParts = [
						answered ? "answered" : "unanswered",
						...(flagged ? ["flagged for review"] : []),
						...(current ? ["current"] : []),
					];

					return (
						<li key={question.id}>
							<button
								type="button"
								onClick={() => onSelect(index)}
								aria-current={current ? "step" : undefined}
								aria-label={`Question ${index + 1}, ${statusParts.join(", ")}`}
								className={cn(
									"relative flex h-12 w-full items-center justify-center border text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
									current
										? answered
											? "border-[1.5px] border-primary bg-secondary text-primary"
											: "border-[1.5px] border-primary bg-background text-primary"
										: answered
											? "border-secondary bg-secondary text-primary hover:border-primary/40"
											: "border-border bg-background text-foreground hover:border-primary/40",
								)}
							>
								<span>{index + 1}</span>
								{flagged ? (
									<FlagIcon
										className="absolute top-1.5 right-1.5 size-3 fill-primary/20 text-primary"
										aria-hidden="true"
									/>
								) : null}
							</button>
						</li>
					);
				})}
			</ol>

			<div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border pb-5 text-xs text-muted-foreground">
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-3.5 border border-secondary bg-secondary"
					/>
					Answered
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-3.5 border-[1.5px] border-primary bg-background"
					/>
					Current
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span
						aria-hidden="true"
						className="size-3.5 border border-border bg-background"
					/>
					Unanswered
				</span>
			</div>

			<Button
				type="button"
				variant="outline"
				size="xl"
				onClick={onReview}
				className="mt-5 h-10 w-full border-primary/70 text-sm font-semibold text-primary hover:bg-secondary hover:text-primary"
			>
				Review answers
			</Button>
		</div>
	);
}

"use client";

import { FileCheck2Icon, InfoIcon, Loader2Icon } from "lucide-react";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type ConfirmSubmissionDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	answeredCount: number;
	totalQuestions: number;
	unansweredNumbers: number[];
	flaggedNumbers: number[];
	warningMessage?: string;
	isSubmitting: boolean;
	submitError: string | null;
	onConfirm: () => void;
};

function formatQuestionClause(numbers: number[], adjective: string): string {
	if (numbers.length === 0) return "";
	if (numbers.length === 1) return `Question ${numbers[0]} is ${adjective}`;
	if (numbers.length === 2) {
		return `Questions ${numbers[0]} and ${numbers[1]} are ${adjective}`;
	}
	if (numbers.length === 3) {
		return `Questions ${numbers[0]}, ${numbers[1]}, and ${numbers[2]} are ${adjective}`;
	}
	return `${numbers.length} questions are ${adjective}`;
}

function buildSubmissionSummary(
	answeredCount: number,
	totalQuestions: number,
	unansweredNumbers: number[],
	flaggedNumbers: number[],
): string {
	const lead =
		answeredCount === totalQuestions
			? `You answered all ${totalQuestions} questions.`
			: `You answered ${answeredCount} of ${totalQuestions} questions.`;

	const unansweredClause = formatQuestionClause(
		unansweredNumbers,
		"unanswered",
	);
	const flaggedClause = formatQuestionClause(flaggedNumbers, "flagged");

	if (unansweredClause && flaggedClause) {
		return `${lead} ${unansweredClause} and ${flaggedClause}.`;
	}
	if (unansweredClause) {
		return `${lead} ${unansweredClause}.`;
	}
	if (flaggedClause) {
		return `${lead} ${flaggedClause}.`;
	}
	return `${lead} Submit when you are ready for your AI Skill-Gap Report.`;
}

export default function ConfirmSubmissionDialog({
	open,
	onOpenChange,
	answeredCount,
	totalQuestions,
	unansweredNumbers,
	flaggedNumbers,
	warningMessage,
	isSubmitting,
	submitError,
	onConfirm,
}: ConfirmSubmissionDialogProps) {
	const summaryText = buildSubmissionSummary(
		answeredCount,
		totalQuestions,
		unansweredNumbers,
		flaggedNumbers,
	);

	return (
		<AlertDialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!isSubmitting) onOpenChange(nextOpen);
			}}
		>
			<AlertDialogContent
				overlayClassName="bg-black/45 dark:bg-black/70"
				className="gap-0 border border-border p-6 shadow-xl sm:p-8 data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-[32rem]"
			>
				<div className="flex items-center gap-4">
					<span
						aria-hidden="true"
						className="flex size-12 shrink-0 items-center justify-center bg-secondary text-primary"
					>
						<FileCheck2Icon className="size-6 stroke-[1.6]" />
					</span>
					<AlertDialogTitle className="text-left text-xl font-bold tracking-tight text-foreground sm:text-2xl">
						Submit your Skill Test?
					</AlertDialogTitle>
				</div>

				<AlertDialogDescription className="mt-5 text-left text-sm/relaxed text-foreground sm:text-[15px]">
					{summaryText}
				</AlertDialogDescription>

				<div className="mt-5 flex items-start gap-3 bg-secondary/75 p-4 text-sm/relaxed text-foreground">
					<InfoIcon
						className="mt-0.5 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<p>
						{warningMessage ||
							"This is your only free attempt. You can't edit your answers or retake the test after submitting."}
					</p>
				</div>

				{submitError ? (
					<div className="mt-4">
						<FormErrorAlert message={submitError} />
					</div>
				) : null}

				<AlertDialogFooter className="mt-6 gap-3 border-t border-border pt-5">
					<AlertDialogCancel
						disabled={isSubmitting}
						className="h-11 border-primary/50 px-5 text-sm font-semibold text-foreground hover:bg-secondary/50"
					>
						Back to review
					</AlertDialogCancel>
					<Button
						type="button"
						size="xl"
						className="px-6"
						onClick={onConfirm}
						disabled={isSubmitting}
						aria-busy={isSubmitting}
					>
						{isSubmitting ? (
							<Loader2Icon className="animate-spin" aria-hidden="true" />
						) : null}
						{isSubmitting ? "Submitting…" : "Submit test"}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

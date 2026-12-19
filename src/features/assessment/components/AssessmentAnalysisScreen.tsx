"use client";

import { CircleCheckIcon, CircleIcon, FileSearchIcon } from "lucide-react";
import BrandLogo from "@/components/shared/BrandLogo";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const ANALYSIS_STEPS = [
	"Answers received",
	"Identifying strengths and skill gaps",
	"Preparing your Skill Map and priorities",
] as const;

function indefiniteArticleFor(noun: string): string {
	return /^[aeiou]/i.test(noun.trim()) ? "an" : "a";
}

type AssessmentAnalysisScreenProps = {
	assessmentTitle: string;
	trackTitle: string;
	answeredCount: number;
	/** 0 = step 1 active, 1 = step 1 done / step 2 active, 2 = steps 1-2 done / step 3 active, 3 = all done */
	activeStep: number;
};

export default function AssessmentAnalysisScreen({
	assessmentTitle,
	trackTitle,
	answeredCount,
	activeStep,
}: AssessmentAnalysisScreenProps) {
	const roleName = trackTitle || "your Career Track";
	const subtitle =
		answeredCount > 0
			? `We’re comparing your ${answeredCount} ${answeredCount === 1 ? "response" : "responses"} with the skills required for ${indefiniteArticleFor(roleName)} ${roleName}.`
			: `We’re preparing your initial Skill Test results for ${indefiniteArticleFor(roleName)} ${roleName}.`;

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="sticky top-0 z-30 border-b border-border bg-background">
				<div className="mx-auto grid h-(--header-height) w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6">
					<div className="flex items-center">
						<BrandLogo decorative className="h-7" />
					</div>
					<p className="truncate text-center text-sm font-semibold text-foreground sm:text-base">
						{assessmentTitle}
					</p>
					<div />
				</div>
				<Progress
					value={100}
					aria-label="Skill Test submitted and analyzing"
					className="h-1 bg-muted"
				/>
			</header>

			<main
				id="main"
				className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-16"
			>
				<div
					role="status"
					aria-live="polite"
					className="flex w-full max-w-lg flex-col items-center text-center"
				>
					<span
						aria-hidden="true"
						className="flex size-24 items-center justify-center bg-secondary text-primary sm:size-28"
					>
						<FileSearchIcon className="size-12 stroke-[1.4]" />
					</span>

					<p className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-foreground">
						<CircleCheckIcon
							className="size-5 shrink-0 text-success"
							aria-hidden="true"
						/>
						<span>Test submitted</span>
					</p>

					<h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
						Analyzing your answers
					</h1>

					<p className="mt-3 max-w-md text-sm/relaxed text-muted-foreground sm:text-[15px]">
						{subtitle}
					</p>

					<ol
						aria-label="Analysis progress"
						className="mt-9 w-full divide-y divide-border border border-border bg-card text-left"
					>
						{ANALYSIS_STEPS.map((label, idx) => {
							const isDone = activeStep > idx;
							const isActive = activeStep === idx;

							return (
								<li
									key={label}
									aria-current={isActive ? "step" : undefined}
									className="flex items-center gap-4 px-5 py-4 text-sm sm:text-[15px]"
								>
									{isDone ? (
										<CircleCheckIcon
											className="size-5 shrink-0 text-success"
											aria-hidden="true"
										/>
									) : isActive ? (
										<span
											aria-hidden="true"
											className="size-5 shrink-0 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
										/>
									) : (
										<CircleIcon
											className="size-5 shrink-0 text-muted-foreground/45"
											aria-hidden="true"
										/>
									)}
									<span
										className={cn(
											"font-medium",
											isDone || isActive
												? "text-foreground"
												: "text-muted-foreground",
										)}
									>
										{label}
									</span>
								</li>
							);
						})}
					</ol>
				</div>
			</main>
		</div>
	);
}

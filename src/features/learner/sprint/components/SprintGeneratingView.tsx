"use client";

import {
	AlertCircleIcon,
	CalendarDaysIcon,
	CheckCircle2Icon,
	CircleIcon,
	Loader2Icon,
	RotateCcwIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const GENERATION_STAGES = [
	"Reviewing your skill gaps",
	"Matching tasks to your available time",
	"Preparing your weekly schedule",
] as const;

interface SprintGeneratingViewProps {
	careerTrackName: string;
	plannedDaysCount: number;
	formattedDuration: string;
	/** 0, 1, or 2 — highlights the active processing step. */
	activeStageIndex: number;
	errorMessage?: string | null;
	hasExistingPlan?: boolean;
	onRetry?: () => void;
	onBackToSetup?: () => void;
}

/**
 * Sprint Generation transition & error-recovery state matching 02-Sprint-Generation.png.
 * Keeps LearnerShell mounted, announces live stage progress accessibly, and respects
 * prefers-reduced-motion.
 */
export default function SprintGeneratingView({
	careerTrackName,
	plannedDaysCount,
	formattedDuration,
	activeStageIndex,
	errorMessage = null,
	hasExistingPlan = false,
	onRetry,
	onBackToSetup,
}: SprintGeneratingViewProps) {
	const dayLabel = `${plannedDaysCount} ${plannedDaysCount === 1 ? "day" : "days"}`;
	const subtitle = `${careerTrackName} · ${dayLabel} · ${formattedDuration}`;

	if (errorMessage) {
		return (
			<div
				role="alert"
				className="mx-auto flex min-h-[28rem] max-w-lg flex-col items-center justify-center gap-6 px-4 py-12 text-center"
			>
				<div
					aria-hidden="true"
					className="flex size-16 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10 text-destructive"
				>
					<AlertCircleIcon className="size-8" />
				</div>

				<div className="flex flex-col gap-2">
					<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
						Could not build your weekly Sprint
					</h1>
					<p className="text-sm text-muted-foreground">{subtitle}</p>
					<p className="mt-2 text-sm/relaxed text-foreground">{errorMessage}</p>
				</div>

				<div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
					{onRetry ? (
						<Button
							type="button"
							size="xl"
							onClick={onRetry}
							className="h-11 px-6"
						>
							<RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
							Try Again
						</Button>
					) : null}
					{onBackToSetup ? (
						<Button
							type="button"
							variant="outline"
							size="xl"
							onClick={onBackToSetup}
							className="h-11 px-6"
						>
							{hasExistingPlan ? "Return to Weekly Sprint" : "Edit Preferences"}
						</Button>
					) : null}
				</div>
			</div>
		);
	}

	return (
		<div
			role="status"
			aria-live="polite"
			className="mx-auto flex min-h-[30rem] max-w-lg flex-col items-center justify-center gap-8 px-4 py-12 text-center"
		>
			{/* Circular animated progress emblem */}
			<div className="relative flex size-28 items-center justify-center">
				<svg
					viewBox="0 0 112 112"
					aria-hidden="true"
					className="size-full -rotate-90 motion-safe:animate-[spin_2.4s_linear_infinite]"
				>
					<circle
						cx="56"
						cy="56"
						r="48"
						fill="none"
						stroke="currentColor"
						strokeWidth="4"
						className="text-primary/15"
					/>
					<circle
						cx="56"
						cy="56"
						r="48"
						fill="none"
						stroke="currentColor"
						strokeWidth="4"
						strokeDasharray="240 62"
						strokeLinecap="round"
						className="text-primary"
					/>
				</svg>
				<div className="absolute inset-0 flex items-center justify-center">
					<CalendarDaysIcon
						className="size-10 stroke-[1.6] text-primary"
						aria-hidden="true"
					/>
				</div>
			</div>

			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[2rem]">
					Building your weekly Sprint
				</h1>
				<p className="text-base text-muted-foreground">{subtitle}</p>
			</div>

			<ol className="flex w-full max-w-sm flex-col gap-3.5 text-left">
				{GENERATION_STAGES.map((stageLabel, index) => {
					const isCompleted = index < activeStageIndex;
					const isActive = index === activeStageIndex;
					return (
						<li
							key={stageLabel}
							aria-current={isActive ? "step" : undefined}
							className="flex items-center gap-3 text-sm sm:text-base"
						>
							{isCompleted ? (
								<CheckCircle2Icon
									className="size-5 shrink-0 text-success"
									aria-hidden="true"
								/>
							) : isActive ? (
								<Loader2Icon
									className="size-5 shrink-0 text-primary motion-safe:animate-spin"
									aria-hidden="true"
								/>
							) : (
								<CircleIcon
									className="size-5 shrink-0 text-muted-foreground/40"
									aria-hidden="true"
								/>
							)}
							<span
								className={cn(
									isActive
										? "font-semibold text-primary"
										: isCompleted
											? "text-foreground"
											: "text-muted-foreground",
								)}
							>
								{stageLabel}
							</span>
						</li>
					);
				})}
			</ol>
		</div>
	);
}

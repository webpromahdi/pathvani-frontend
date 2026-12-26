"use client";

import { CheckIcon } from "lucide-react";
import type { MissionStage } from "@/api/contracts/learner/career-quest";
import { missionStageLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { cn } from "@/lib/utils";

const ALL_STAGES: MissionStage[] = [
	"brief",
	"discover",
	"challenge",
	"feedback",
	"summary",
];

interface MissionStepperProps {
	currentStage: MissionStage;
	hasDiscover: boolean;
	hasAttempt: boolean;
	hasFeedback: boolean;
	hasSummary: boolean;
	onSelectStage: (stage: MissionStage) => void;
}

export default function MissionStepper({
	currentStage,
	hasDiscover,
	hasAttempt,
	hasFeedback,
	hasSummary,
	onSelectStage,
}: MissionStepperProps) {
	const stages = hasDiscover
		? ALL_STAGES
		: ALL_STAGES.filter((s) => s !== "discover");
	const currentIdx = Math.max(0, stages.indexOf(currentStage));

	const isStageReachable = (stage: MissionStage): boolean => {
		if (stage === "brief") return true;
		if (stage === "discover") return hasDiscover;
		if (stage === "challenge") return hasAttempt;
		if (stage === "feedback") return hasFeedback;
		return hasSummary;
	};

	return (
		<nav
			aria-label="Mission stages"
			className="mx-auto w-full max-w-3xl overflow-x-auto py-1"
		>
			<ol className="flex min-w-[22rem] items-start justify-between">
				{stages.map((stage, idx) => {
					const isActive = stage === currentStage;
					const isCompleted = idx < currentIdx;
					const reachable = isStageReachable(stage);
					const isLast = idx === stages.length - 1;

					return (
						<li
							key={stage}
							className={cn(
								"relative flex flex-col items-center",
								!isLast && "flex-1",
							)}
						>
							{/* Horizontal connector line to next step */}
							{!isLast ? (
								<span
									aria-hidden="true"
									className={cn(
										"pointer-events-none absolute top-4 right-[-50%] left-[50%] h-px",
										idx < currentIdx ? "bg-primary/50" : "bg-border",
									)}
								/>
							) : null}

							<button
								type="button"
								disabled={!reachable}
								aria-current={isActive ? "step" : undefined}
								onClick={() => reachable && onSelectStage(stage)}
								className={cn(
									"group relative z-10 flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
									reachable ? "cursor-pointer" : "cursor-not-allowed",
								)}
							>
								<span
									className={cn(
										"flex size-8 items-center justify-center rounded-full font-mono text-xs font-semibold transition-colors",
										isCompleted || isActive
											? "bg-primary text-primary-foreground"
											: "border border-input bg-card text-muted-foreground",
										reachable &&
											!isActive &&
											!isCompleted &&
											"group-hover:border-primary/60 group-hover:text-foreground",
									)}
								>
									{isCompleted ? (
										<CheckIcon
											className="size-4 stroke-[2.5]"
											aria-hidden="true"
										/>
									) : (
										idx + 1
									)}
								</span>
								<span
									className={cn(
										"text-xs whitespace-nowrap transition-colors",
										isActive
											? "font-semibold text-foreground"
											: isCompleted
												? "font-medium text-foreground/85"
												: "text-muted-foreground",
									)}
								>
									{missionStageLabels[stage]}
								</span>
							</button>
						</li>
					);
				})}
			</ol>
		</nav>
	);
}

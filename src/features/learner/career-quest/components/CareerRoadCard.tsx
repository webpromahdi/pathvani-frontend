"use client";

import { ChevronRightIcon, FlameIcon, TrophyIcon } from "lucide-react";
import type {
	CareerQuestRoadSummary,
	CareerQuestStreakSummary,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Progress } from "@/components/ui/progress";
import { LEARNER_ROUTES } from "@/config/routes";

interface CareerRoadCardProps {
	careerRoad: CareerQuestRoadSummary;
	streak: CareerQuestStreakSummary;
}

export default function CareerRoadCard({
	careerRoad,
	streak,
}: CareerRoadCardProps) {
	const xpRightLabel =
		careerRoad.nextLevelXpRequired !== null
			? `${careerRoad.xpTotal.toLocaleString()} / ${careerRoad.nextLevelXpRequired.toLocaleString()} XP`
			: `${careerRoad.xpTotal.toLocaleString()} XP`;

	return (
		<section
			aria-labelledby="career-road-card-heading"
			className="flex flex-col gap-4 border border-border bg-card p-5"
		>
			<AppLink
				href={LEARNER_ROUTES.achievements}
				className="group flex items-center justify-between gap-2"
			>
				<div className="flex items-center gap-2">
					<TrophyIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<h2
						id="career-road-card-heading"
						className="text-base font-bold text-foreground transition-colors group-hover:text-primary"
					>
						Career Road
					</h2>
				</div>
				<ChevronRightIcon
					className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
					aria-hidden="true"
				/>
			</AppLink>

			<div className="flex flex-col gap-2">
				<div className="flex items-baseline justify-between gap-2">
					<span className="text-[15px] font-bold text-foreground">
						Level {careerRoad.currentLevel}
					</span>
					<span className="text-xs text-muted-foreground tabular-nums">
						{xpRightLabel}
					</span>
				</div>
				<Progress
					value={careerRoad.progressPercentInLevel}
					aria-label={`Level ${careerRoad.currentLevel} XP progress (${careerRoad.progressPercentInLevel}%)`}
					className="h-2 bg-primary/15"
				/>
			</div>

			<div className="flex items-center gap-2 border-t border-border pt-3.5 text-sm text-foreground">
				<FlameIcon
					className="size-4 shrink-0 text-warning"
					aria-hidden="true"
				/>
				<span className="font-medium tabular-nums">
					{streak.currentStreak > 0
						? `${streak.currentStreak}-day streak`
						: "0-day streak · Practice today"}
				</span>
			</div>
		</section>
	);
}

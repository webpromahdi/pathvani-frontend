"use client";

import {
	ArrowRightIcon,
	CheckCircle2Icon,
	CopyIcon,
	ZapIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
	type DailyQuestSummary,
	formatDailyQuestShareCardText,
} from "@/api/contracts/learner/career-quest";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { useDailyQuestShareCard } from "@/features/learner/career-quest/hooks/use-career-quest";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

interface DailyQuestCardProps {
	enrollmentId: string;
	dailyQuest: DailyQuestSummary | null;
	isPassExpired: boolean;
}

export default function DailyQuestCard({
	enrollmentId,
	dailyQuest,
	isPassExpired,
}: DailyQuestCardProps) {
	const { copy } = useCopyToClipboard({ resetDelayMs: 0 });
	const shareCardQuery = useDailyQuestShareCard(
		enrollmentId,
		Boolean(dailyQuest?.shareCardAvailable),
	);

	if (!dailyQuest) {
		return null;
	}

	const {
		mission,
		completedToday,
		xpAwardedToday,
		dailyQuestXpPotential,
		activeAttemptId,
		shareCardAvailable,
	} = dailyQuest;

	if (!mission) {
		return (
			<section
				aria-labelledby="daily-quest-card-heading"
				className="flex flex-col gap-3 border border-border bg-card p-5"
			>
				<div className="flex items-center gap-2">
					<ZapIcon
						className="size-4 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<h2
						id="daily-quest-card-heading"
						className="text-base font-bold text-foreground"
					>
						Daily Quest
					</h2>
				</div>
				<p className="text-xs/relaxed text-muted-foreground">
					{isPassExpired
						? "Daily Quests pause when your 3-Month Pass expires."
						: "Today's Batch Daily Quest is not available yet."}
				</p>
			</section>
		);
	}

	const hasDraft = Boolean(activeAttemptId);
	const shareSummaryText = shareCardQuery.data
		? formatDailyQuestShareCardText(shareCardQuery.data)
		: null;

	const handleCopyShare = async () => {
		if (!shareSummaryText) return;
		const ok = await copy(shareSummaryText);
		if (ok) {
			toast.success("Answer-free Daily Quest summary copied.");
		} else {
			toast.error("Could not copy automatically.");
		}
	};

	return (
		<section
			aria-labelledby="daily-quest-card-heading"
			className="flex flex-col gap-4 border border-border bg-card p-5"
		>
			<div className="flex items-center gap-2">
				<ZapIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
				<h2
					id="daily-quest-card-heading"
					className="text-base font-bold text-foreground"
				>
					Daily Quest
				</h2>
			</div>

			<div className="flex flex-col gap-1">
				<p className="text-[15px] font-semibold text-foreground">
					{mission.title}
				</p>
				{completedToday ? (
					<p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
						<CheckCircle2Icon className="size-3.5" aria-hidden="true" />
						<span>
							Completed today
							{mission.latestScore !== null
								? ` · ${Math.round(mission.latestScore)}%`
								: ""}
							{xpAwardedToday > 0 ? ` · +${xpAwardedToday} XP` : ""}
						</span>
					</p>
				) : (
					<p className="text-xs text-muted-foreground tabular-nums">
						{mission.estimatedMinutes} min · +{dailyQuestXpPotential} XP
					</p>
				)}
			</div>

			{completedToday ? (
				<div className="flex flex-col gap-2">
					<Button
						asChild
						variant="outline"
						size="lg"
						className="w-full border-primary/50 text-primary hover:bg-secondary"
					>
						<AppLink href={LEARNER_ROUTES.careerQuestMission(mission.id)}>
							Review daily quest
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
					{shareCardAvailable && shareSummaryText ? (
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={() => {
								void handleCopyShare();
							}}
							className="w-full text-xs text-muted-foreground hover:text-foreground"
						>
							<CopyIcon data-icon="inline-start" aria-hidden="true" />
							Copy answer-free result
						</Button>
					) : null}
				</div>
			) : (
				<Button
					asChild
					variant="outline"
					size="lg"
					className="w-full border-primary text-primary hover:bg-secondary"
				>
					<AppLink href={LEARNER_ROUTES.careerQuestMission(mission.id)}>
						{isPassExpired
							? "Inspect daily quest"
							: hasDraft
								? "Resume daily quest"
								: "Start daily quest"}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			)}
		</section>
	);
}

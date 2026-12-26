"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { getErrorCode, getErrorMessage } from "@/api/errors";
import Eyebrow from "@/components/shared/Eyebrow";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	ExpiredPassBanner,
	FreeQuestGate,
} from "@/features/learner/career-quest/components/QuestAccessGate";
import SkillPathwayChapterList from "@/features/learner/career-quest/components/SkillPathwayChapterList";
import SkillProgressSidebar from "@/features/learner/career-quest/components/SkillProgressSidebar";
import { useSkillDetail } from "@/features/learner/career-quest/hooks/use-career-quest";
import { skillStatusLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

export default function SkillDetailScreen({
	skillId,
	initialChapterId,
}: {
	skillId: string;
	initialChapterId?: string | null;
}) {
	const router = useRouter();
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const isFreeTier = enrollment?.accessTier === "free";

	const detailQuery = useSkillDetail(
		enrollmentId,
		skillId,
		Boolean(enrollmentId) && !isFreeTier,
	);

	if (
		journey.isPending ||
		(Boolean(enrollmentId) && !isFreeTier && detailQuery.isPending)
	) {
		return <LoadingState label="Loading Skill Pathway" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}

	const trackName = journey.data?.careerTrack?.title ?? "Career Quest";

	const isPaidPassRequired =
		detailQuery.isError &&
		getErrorCode(detailQuery.error) === "PAID_PASS_REQUIRED";

	if (isFreeTier || isPaidPassRequired) {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={trackName}
				moduleTitle="Skill Pathway"
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	if (detailQuery.isError) {
		return (
			<ErrorState
				description={getErrorMessage(detailQuery.error)}
				onRetry={() => detailQuery.refetch()}
			/>
		);
	}

	const data = detailQuery.data;
	if (!data || !enrollmentId) return null;

	if (data.accessState.accessTier === "free") {
		const pending = journey.data?.subscription?.pendingPayment ?? null;
		return (
			<FreeQuestGate
				trackName={trackName}
				moduleTitle={data.skill.name}
				pendingPaymentId={pending?.id}
				pendingPaymentRef={pending?.providerRef}
			/>
		);
	}

	const isExpired = data.accessState.isPassExpired;

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-1 sm:py-2">
			{/* Page Header + Switch Skill dropdown */}
			<header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div className="min-w-0 flex-1">
					<Eyebrow className="font-semibold text-primary">{trackName}</Eyebrow>
					<h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
						{data.skill.name}
					</h1>
					{data.skill.description ? (
						<p className="mt-1 text-sm text-muted-foreground sm:text-base">
							{data.skill.description}
						</p>
					) : null}
				</div>

				{data.availableSkills.length > 1 ? (
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								type="button"
								variant="outline"
								size="lg"
								className="h-10 w-full justify-between border-input bg-card px-4 text-sm font-medium text-foreground sm:w-auto sm:justify-center"
							>
								<span>Switch skill</span>
								<ChevronDownIcon
									className="size-4 text-muted-foreground"
									aria-hidden="true"
								/>
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-72 p-1">
							{data.availableSkills.map((opt) => {
								const isCurrent = opt.skillNodeId === data.skill.skillNodeId;
								return (
									<DropdownMenuItem
										key={opt.skillNodeId}
										onSelect={() => {
											if (!isCurrent) {
												router.push(
													LEARNER_ROUTES.careerQuestSkill(opt.skillNodeId),
												);
											}
										}}
										className="flex cursor-pointer items-center justify-between gap-3 py-2.5 text-sm"
									>
										<div className="flex min-w-0 items-center gap-2">
											<CheckIcon
												className={
													isCurrent
														? "size-4 shrink-0 text-primary"
														: "size-4 shrink-0 opacity-0"
												}
												aria-hidden="true"
											/>
											<span className="truncate font-medium">{opt.name}</span>
										</div>
										<span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
											{opt.status === "not_assessed"
												? skillStatusLabels[opt.status]
												: `${Math.round(opt.masteryScore)}%`}
										</span>
									</DropdownMenuItem>
								);
							})}
						</DropdownMenuContent>
					</DropdownMenu>
				) : null}
			</header>

			{isExpired ? (
				<ExpiredPassBanner passExpiresAt={data.accessState.passExpiresAt} />
			) : null}

			{/* Main two-column pathway layout */}
			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem] xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8">
				<SkillPathwayChapterList
					key={`${data.skill.skillNodeId}:${initialChapterId ?? ""}`}
					enrollmentId={enrollmentId}
					skillNodeId={data.skill.skillNodeId}
					chapters={data.chapters}
					isPassExpired={isExpired}
					initialExpandedChapterId={initialChapterId}
					onMissionGenerated={() => {
						void detailQuery.refetch();
					}}
				/>

				<SkillProgressSidebar
					enrollmentId={enrollmentId}
					data={data}
					isPassExpired={isExpired}
				/>
			</div>
		</div>
	);
}

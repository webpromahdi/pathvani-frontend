"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
	AlertCircleIcon,
	ArrowRightIcon,
	CheckCircle2Icon,
	Loader2Icon,
	RefreshCwIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { MissionGenerationStatus } from "@/api/contracts/learner/career-quest";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { useMissionGenerationStatus } from "@/features/learner/career-quest/hooks/use-career-quest";
import { generationStatusLabels } from "@/features/learner/career-quest/lib/quest-labels";
import { useLearnerId } from "@/features/learner/shared/hooks/use-learner-queries";
import { cn } from "@/lib/utils";

const PIPELINE_STEPS: Array<{ key: MissionGenerationStatus; label: string }> = [
	{ key: "planning", label: "Planning" },
	{ key: "retrieving", label: "RKP Evidence" },
	{ key: "generating", label: "Generating" },
	{ key: "validating", label: "Validating" },
];

function getStepIndex(status: MissionGenerationStatus): number {
	switch (status) {
		case "queued":
		case "planning":
			return 0;
		case "retrieving":
			return 1;
		case "generating":
			return 2;
		case "validating":
			return 3;
		case "completed":
			return 4;
		case "failed":
			return -1;
	}
}

interface MissionGenerationBannerProps {
	enrollmentId: string;
	generationId: string;
	title?: string;
	onCompleted?: (missionId: string) => void;
	onRetry?: () => void;
	onDismiss?: () => void;
	isRetrying?: boolean;
}

/**
 * Live async AI mission generation status tracker backed by
 * `GET /api/v1/career-quest/enrollments/:enrollmentId/generations/:generationId`.
 * Polls strictly on backend status without artificial timers.
 */
export default function MissionGenerationBanner({
	enrollmentId,
	generationId,
	title = "Preparing your Career Quest mission",
	onCompleted,
	onRetry,
	onDismiss,
	isRetrying = false,
}: MissionGenerationBannerProps) {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	const handledCompletionRef = useRef<string | null>(null);

	const statusQuery = useMissionGenerationStatus(enrollmentId, generationId, {
		enabled: Boolean(enrollmentId && generationId),
		poll: true,
	});

	const generation = statusQuery.data?.generation ?? null;
	const status: MissionGenerationStatus = generation?.status ?? "queued";
	const targetMissionId =
		generation?.targetMissionId ?? statusQuery.data?.mission?.id ?? null;

	useEffect(() => {
		if (
			status === "completed" &&
			targetMissionId &&
			handledCompletionRef.current !== generationId
		) {
			handledCompletionRef.current = generationId;
			void queryClient.invalidateQueries({
				queryKey: ["learner", learnerId, "career-quest", enrollmentId],
			});
			void queryClient.invalidateQueries({
				queryKey: ["learner", learnerId, "scoring", enrollmentId, "skill-map"],
			});
			onCompleted?.(targetMissionId);
		}
	}, [
		status,
		targetMissionId,
		generationId,
		enrollmentId,
		learnerId,
		queryClient,
		onCompleted,
	]);

	if (statusQuery.isError) {
		return (
			<div
				role="alert"
				className="flex flex-col gap-3 border border-destructive/40 bg-card p-5"
			>
				<div className="flex items-start gap-2.5 text-sm">
					<AlertCircleIcon
						className="mt-0.5 size-4 shrink-0 text-destructive"
						aria-hidden="true"
					/>
					<div>
						<p className="font-semibold text-foreground">
							Could not check mission generation status
						</p>
						<p className="mt-0.5 text-xs text-muted-foreground">
							{getErrorMessage(statusQuery.error)}
						</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => statusQuery.refetch()}
					>
						<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
						Check again
					</Button>
					{onDismiss ? (
						<Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
							Dismiss
						</Button>
					) : null}
				</div>
			</div>
		);
	}

	if (status === "failed") {
		return (
			<div
				role="alert"
				className="flex flex-col gap-3 border border-destructive/40 bg-card p-5"
			>
				<div className="flex items-start gap-2.5 text-sm">
					<AlertCircleIcon
						className="mt-0.5 size-4 shrink-0 text-destructive"
						aria-hidden="true"
					/>
					<div>
						<p className="font-semibold text-foreground">
							Mission generation did not complete
						</p>
						<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
							{generation?.errorMessage ??
								"The AI mission generator encountered a validation or provider error. Please try again."}
						</p>
					</div>
				</div>
				<div className="flex flex-wrap gap-2">
					{onRetry ? (
						<Button
							type="button"
							size="sm"
							disabled={isRetrying}
							onClick={onRetry}
						>
							<RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
							{isRetrying ? "Retrying…" : "Retry generation"}
						</Button>
					) : null}
					{onDismiss ? (
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onDismiss}
						>
							Close
						</Button>
					) : null}
				</div>
			</div>
		);
	}

	if (status === "completed" && targetMissionId) {
		return (
			<div
				role="status"
				aria-live="polite"
				className="flex flex-col gap-3 border border-success/40 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
			>
				<div className="flex items-start gap-2.5 text-sm">
					<CheckCircle2Icon
						className="mt-0.5 size-4 shrink-0 text-success"
						aria-hidden="true"
					/>
					<div>
						<p className="font-semibold text-foreground">
							{statusQuery.data?.mission?.title ?? "Mission ready"}
						</p>
						<p className="mt-0.5 text-xs text-muted-foreground">
							Grounded in Role Knowledge Pack
							{generation?.packVersion ? ` v${generation.packVersion}` : ""} and
							validated for Career Quest.
						</p>
					</div>
				</div>
				<div className="flex shrink-0 items-center gap-2">
					<Button asChild size="sm">
						<AppLink href={LEARNER_ROUTES.careerQuestMission(targetMissionId)}>
							Start mission
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</AppLink>
					</Button>
					{onDismiss ? (
						<Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
							Dismiss
						</Button>
					) : null}
				</div>
			</div>
		);
	}

	const activeIdx = getStepIndex(status);

	return (
		<div
			role="status"
			aria-live="polite"
			className="flex flex-col gap-4 border border-primary/35 bg-surface p-5"
		>
			<div className="flex items-start gap-3">
				<Loader2Icon
					className="mt-0.5 size-4 shrink-0 animate-spin text-primary"
					aria-hidden="true"
				/>
				<div>
					<p className="text-sm font-semibold text-foreground">{title}</p>
					<p className="mt-0.5 text-xs text-muted-foreground">
						{generationStatusLabels[status]}…
					</p>
				</div>
			</div>

			<ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{PIPELINE_STEPS.map((step, idx) => {
					const done = activeIdx > idx;
					const active = activeIdx === idx;
					return (
						<li
							key={step.key}
							className={cn(
								"flex items-center gap-2 border px-2.5 py-2 font-mono text-[11px]",
								done
									? "border-success/35 bg-background text-success"
									: active
										? "border-primary bg-background font-semibold text-primary"
										: "border-border bg-background/60 text-muted-foreground",
							)}
						>
							<span className="tabular-nums">0{idx + 1}</span>
							<span className="truncate">{step.label}</span>
						</li>
					);
				})}
			</ol>
		</div>
	);
}

"use client";

import {
	ArrowRightIcon,
	ClockIcon,
	Loader2Icon,
	ShieldCheckIcon,
	UsersIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type {
	PeerFormat,
	PeerRoomDifficulty,
	PrivateMatchResult,
} from "@/api/contracts/learner/interview";
import { getErrorMessage } from "@/api/errors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	useCancelPrivateMatch,
	useRequestPrivateMatch,
} from "../hooks/use-interviews";
import {
	buildPreferredPrivateStartOptions,
	formatDhakaDateTimeLabel,
} from "../lib/eligibility";

export interface PrivatePracticeTopicOption {
	id: string;
	name: string;
}

interface PrivatePracticeDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	enrollmentId: string;
	topics: PrivatePracticeTopicOption[];
	defaultTopicId?: string | null;
	batchLabel?: string | null;
	onEnterMatchedRoom: (roomId: string) => void;
}

const DIFFICULTY_LABELS: Record<PeerRoomDifficulty, string> = {
	beginner: "Foundational",
	intermediate: "Standard",
	advanced: "Challenging",
};

const FORMAT_DURATION_LABEL: Record<PeerFormat, string> = {
	role_swap: "Role swap (20 min)",
	candidate_only: "Candidate only (10 min)",
	interviewer_only: "Interviewer only (10 min)",
};

/**
 * Backend-driven Private 1-on-1 peer matching flow offered when declining shared
 * observation, clicking "Prefer private practice?", arriving late after cutoff, or
 * when fewer than 2 learners are ready. Matches squad-first then batch fallback.
 */
export default function PrivatePracticeDialog({
	open,
	onOpenChange,
	enrollmentId,
	topics,
	defaultTopicId,
	batchLabel,
	onEnterMatchedRoom,
}: PrivatePracticeDialogProps) {
	const requestMatchMutation = useRequestPrivateMatch();
	const cancelMatchMutation = useCancelPrivateMatch();

	const timeOptions = useMemo(
		() => (open ? buildPreferredPrivateStartOptions() : []),
		[open],
	);

	const [topicId, setTopicId] = useState<string>("");
	const [difficulty, setDifficulty] =
		useState<PeerRoomDifficulty>("intermediate");
	const [format, setFormat] = useState<PeerFormat>("role_swap");
	const [preferredStartIso, setPreferredStartIso] = useState<string>("");
	const [matchResult, setMatchResult] = useState<PrivateMatchResult | null>(
		null,
	);

	useEffect(() => {
		if (!open) return;
		const preferredTopic =
			defaultTopicId && topics.some((t) => t.id === defaultTopicId)
				? defaultTopicId
				: (topics[0]?.id ?? "");
		setTopicId((current) =>
			current && topics.some((t) => t.id === current)
				? current
				: preferredTopic,
		);
		setPreferredStartIso((current) =>
			current && timeOptions.some((o) => o.iso === current)
				? current
				: (timeOptions[0]?.iso ?? ""),
		);
	}, [defaultTopicId, open, timeOptions, topics]);

	const selectedTopicName =
		topics.find((t) => t.id === topicId)?.name ?? "Selected topic";

	const handleFindMatch = () => {
		if (!topicId || !preferredStartIso) {
			toast.error("Select a topic and preferred time before matching.");
			return;
		}
		requestMatchMutation.mutate(
			{
				enrollmentId,
				input: {
					topicSkillNodeId: topicId,
					difficulty,
					format,
					preferredStartAt: preferredStartIso,
				},
			},
			{
				onSuccess: (res) => {
					setMatchResult(res);
					if (res.matchedRoom) {
						toast.success("Matched for a private 1-on-1 practice session.");
					} else {
						toast.info(
							"Your private practice request is queued. We will pair you when a compatible partner requests a match.",
						);
					}
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const handleCancelSearchingRequest = () => {
		const requestId = matchResult?.request.id;
		if (!requestId) return;
		cancelMatchMutation.mutate(
			{ enrollmentId, requestId },
			{
				onSuccess: () => {
					setMatchResult(null);
					toast.info("Private practice request cancelled.");
				},
				onError: (err) => {
					toast.error(getErrorMessage(err));
				},
			},
		);
	};

	const handleClose = (next: boolean) => {
		if (!next) {
			setMatchResult(null);
		}
		onOpenChange(next);
	};

	return (
		<Dialog open={open} onOpenChange={handleClose}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle className="text-base font-semibold">
						Private 1-on-1 peer practice
					</DialogTitle>
					<DialogDescription>
						Matched privately with one compatible learner (squad first, then{" "}
						{batchLabel || "your batch"}). No observers; separate from shared
						scheduled rooms.
					</DialogDescription>
				</DialogHeader>

				{!matchResult ? (
					<div className="flex flex-col gap-4 py-1">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="pp-topic">Interview topic</Label>
							{topics.length === 0 ? (
								<p className="border bg-surface px-3 py-2 text-xs text-muted-foreground">
									No track topics available yet for private matching.
								</p>
							) : (
								<Select value={topicId} onValueChange={setTopicId}>
									<SelectTrigger id="pp-topic">
										<SelectValue placeholder="Choose a topic" />
									</SelectTrigger>
									<SelectContent>
										{topics.map((t) => (
											<SelectItem key={t.id} value={t.id}>
												{t.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
						</div>

						<div className="grid grid-cols-2 gap-3">
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="pp-difficulty">Difficulty</Label>
								<Select
									value={difficulty}
									onValueChange={(v) => setDifficulty(v as PeerRoomDifficulty)}
								>
									<SelectTrigger id="pp-difficulty">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{(
											Object.keys(DIFFICULTY_LABELS) as PeerRoomDifficulty[]
										).map((key) => (
											<SelectItem key={key} value={key}>
												{DIFFICULTY_LABELS[key]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div className="flex flex-col gap-1.5">
								<Label htmlFor="pp-format">Format</Label>
								<Select
									value={format}
									onValueChange={(v) => setFormat(v as PeerFormat)}
								>
									<SelectTrigger id="pp-format">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{(Object.keys(FORMAT_DURATION_LABEL) as PeerFormat[]).map(
											(key) => (
												<SelectItem key={key} value={key}>
													{FORMAT_DURATION_LABEL[key]}
												</SelectItem>
											),
										)}
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="pp-time">Preferred Dhaka time</Label>
							<Select
								value={preferredStartIso}
								onValueChange={setPreferredStartIso}
							>
								<SelectTrigger id="pp-time">
									<SelectValue placeholder="Select a time" />
								</SelectTrigger>
								<SelectContent>
									{timeOptions.map((opt) => (
										<SelectItem key={opt.iso} value={opt.iso}>
											{opt.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="flex items-center gap-2 border bg-surface px-3 py-2 text-xs text-muted-foreground">
							<ShieldCheckIcon
								className="size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>One-on-one only · Live session · Not recorded</span>
						</div>

						<DialogFooter>
							<Button variant="outline" onClick={() => handleClose(false)}>
								Cancel
							</Button>
							<Button
								disabled={
									topics.length === 0 ||
									!topicId ||
									!preferredStartIso ||
									requestMatchMutation.isPending
								}
								onClick={handleFindMatch}
							>
								{requestMatchMutation.isPending ? (
									<>
										<Loader2Icon
											className="size-4 animate-spin"
											data-icon="inline-start"
											aria-hidden="true"
										/>
										Finding partner…
									</>
								) : (
									"Find compatible partner"
								)}
							</Button>
						</DialogFooter>
					</div>
				) : matchResult.matchedRoom ? (
					<div className="flex flex-col gap-4 py-1">
						<div className="flex items-center justify-between gap-3 border bg-surface p-3.5">
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-center gap-2">
									<p className="text-sm font-semibold text-foreground">
										Partner matched
									</p>
									<Badge variant="secondary">
										{matchResult.matchedSource === "squad"
											? "Squad match"
											: `${batchLabel || "Batch"} match`}
									</Badge>
								</div>
								<p className="mt-1 text-xs text-muted-foreground">
									Your private 1-on-1 room is finalized and ready to enter.
								</p>
							</div>
						</div>

						<div className="grid gap-1.5 border p-3 text-xs">
							<div className="flex justify-between gap-2">
								<span className="text-muted-foreground">Topic</span>
								<span className="font-medium text-foreground">
									{selectedTopicName}
								</span>
							</div>
							<div className="flex justify-between gap-2">
								<span className="text-muted-foreground">Format</span>
								<span className="font-medium text-foreground">
									{FORMAT_DURATION_LABEL[format]}
								</span>
							</div>
							<div className="flex justify-between gap-2">
								<span className="text-muted-foreground">Scheduled</span>
								<span className="font-medium text-foreground">
									{formatDhakaDateTimeLabel(
										matchResult.matchedRoom.scheduledStartAt,
									)}{" "}
									Dhaka time
								</span>
							</div>
							<div className="flex justify-between gap-2">
								<span className="text-muted-foreground">Audience</span>
								<span className="inline-flex items-center gap-1 font-medium text-foreground">
									<UsersIcon className="size-3.5" aria-hidden="true" />
									No observers
								</span>
							</div>
						</div>

						<DialogFooter>
							<Button variant="outline" onClick={() => handleClose(false)}>
								Close
							</Button>
							<Button
								onClick={() => {
									const targetRoomId = matchResult.matchedRoom?.id;
									handleClose(false);
									if (targetRoomId) {
										onEnterMatchedRoom(targetRoomId);
									}
								}}
							>
								Enter private room
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						</DialogFooter>
					</div>
				) : (
					<div className="flex flex-col gap-4 py-1">
						<div className="flex items-start gap-3 border border-primary/25 bg-secondary/50 p-4">
							<ClockIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<div className="flex flex-col gap-1 text-xs">
								<p className="font-semibold text-foreground">
									Queued for private 1-on-1 matching
								</p>
								<p className="text-muted-foreground">
									No compatible learner is waiting right now. Your request for{" "}
									<strong className="text-foreground">
										{selectedTopicName}
									</strong>{" "}
									({FORMAT_DURATION_LABEL[format]}) is active. You can cancel it
									anytime or join a scheduled room instead.
								</p>
							</div>
						</div>

						<DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
							<Button
								type="button"
								variant="outline"
								disabled={cancelMatchMutation.isPending}
								onClick={handleCancelSearchingRequest}
							>
								{cancelMatchMutation.isPending
									? "Cancelling…"
									: "Cancel request"}
							</Button>
							<Button type="button" onClick={() => handleClose(false)}>
								Done
							</Button>
						</DialogFooter>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

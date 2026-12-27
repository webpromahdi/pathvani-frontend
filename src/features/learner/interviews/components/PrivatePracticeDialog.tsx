"use client";

import { ArrowRightIcon, ShieldCheckIcon, UsersIcon } from "lucide-react";
import { useState } from "react";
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
	findPrivatePracticeMatch,
	PRIVATE_PRACTICE_TOPICS,
} from "../data/peer-fixtures";
import type {
	PrivatePracticeFormat,
	PrivatePracticeMatch,
} from "../data/types";
import ParticipantAvatar from "./ParticipantAvatar";

interface PrivatePracticeDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	defaultTopicId?: string;
	onStartPrivateSession: (match: PrivatePracticeMatch) => void;
}

/**
 * Private 1-on-1 peer matching flow offered when declining shared observation,
 * clicking "Prefer private practice?", arriving late after cutoff, or when only 1 attendee is ready.
 * Matches squad-first then batch fallback, keeping 1-on-1 sessions separate from observed rooms.
 */
export default function PrivatePracticeDialog({
	open,
	onOpenChange,
	defaultTopicId = "model-evaluation",
	onStartPrivateSession,
}: PrivatePracticeDialogProps) {
	const [topicId, setTopicId] = useState(defaultTopicId);
	const [difficulty, setDifficulty] = useState<
		"Foundational" | "Standard" | "Challenging"
	>("Standard");
	const [format, setFormat] = useState<PrivatePracticeFormat>("role_swap");
	const [timeLabel, setTimeLabel] = useState("Tonight, 8:15 PM Dhaka time");
	const [matched, setMatched] = useState<PrivatePracticeMatch | null>(null);

	const handleFindMatch = () => {
		const result = findPrivatePracticeMatch({
			topicId,
			difficulty,
			format,
			timeLabel,
		});
		setMatched(result);
	};

	const handleClose = (next: boolean) => {
		if (!next) {
			setMatched(null);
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
						Matched privately with one compatible learner (squad first, then
						Batch 12). No observers; separate from shared scheduled rooms.
					</DialogDescription>
				</DialogHeader>

				{!matched ? (
					<div className="flex flex-col gap-4 py-1">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="pp-topic">Interview topic</Label>
							<Select value={topicId} onValueChange={setTopicId}>
								<SelectTrigger id="pp-topic">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{PRIVATE_PRACTICE_TOPICS.map((t) => (
										<SelectItem key={t.id} value={t.id}>
											{t.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="grid grid-cols-2 gap-3">
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="pp-difficulty">Difficulty</Label>
								<Select
									value={difficulty}
									onValueChange={(v) =>
										setDifficulty(
											v as "Foundational" | "Standard" | "Challenging",
										)
									}
								>
									<SelectTrigger id="pp-difficulty">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="Foundational">Foundational</SelectItem>
										<SelectItem value="Standard">Standard</SelectItem>
										<SelectItem value="Challenging">Challenging</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div className="flex flex-col gap-1.5">
								<Label htmlFor="pp-format">Format</Label>
								<Select
									value={format}
									onValueChange={(v) => setFormat(v as PrivatePracticeFormat)}
								>
									<SelectTrigger id="pp-format">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="role_swap">
											Role swap (20 min)
										</SelectItem>
										<SelectItem value="candidate_only">
											Candidate only (10 min)
										</SelectItem>
										<SelectItem value="interviewer_only">
											Interviewer only (10 min)
										</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="pp-time">Preferred Dhaka time</Label>
							<Select value={timeLabel} onValueChange={setTimeLabel}>
								<SelectTrigger id="pp-time">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="Tonight, 8:15 PM Dhaka time">
										Tonight, 8:15 PM Dhaka time
									</SelectItem>
									<SelectItem value="Tonight, 9:30 PM Dhaka time">
										Tonight, 9:30 PM Dhaka time
									</SelectItem>
									<SelectItem value="Tomorrow, 6:30 PM Dhaka time">
										Tomorrow, 6:30 PM Dhaka time
									</SelectItem>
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
							<Button onClick={handleFindMatch}>Find compatible partner</Button>
						</DialogFooter>
					</div>
				) : (
					<div className="flex flex-col gap-4 py-1">
						<div className="flex items-center gap-3 border bg-surface p-3.5">
							<ParticipantAvatar
								src={matched.partner.avatarUrl}
								name={matched.partner.fullName}
								initials={matched.partner.initials}
								size="md"
							/>
							<div className="min-w-0 flex-1">
								<div className="flex items-center gap-2">
									<p className="truncate text-sm font-semibold text-foreground">
										{matched.partner.fullName}
									</p>
									<Badge variant="secondary">
										{matched.source === "squad"
											? "Squad match"
											: "Batch 12 match"}
									</Badge>
								</div>
								<p className="text-xs text-muted-foreground">
									{matched.partner.trackTitle}
								</p>
							</div>
						</div>

						<div className="grid gap-1.5 border p-3 text-xs">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Topic</span>
								<span className="font-medium text-foreground">
									{matched.topic}
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Session</span>
								<span className="font-medium text-foreground">
									Private 1-on-1 · {matched.durationMinutes} min
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Schedule</span>
								<span className="font-medium text-foreground">
									{matched.timeLabel}
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-muted-foreground">Audience</span>
								<span className="inline-flex items-center gap-1 font-medium text-foreground">
									<UsersIcon className="size-3.5" aria-hidden="true" />
									No observers
								</span>
							</div>
						</div>

						<DialogFooter>
							<Button variant="outline" onClick={() => setMatched(null)}>
								Change preferences
							</Button>
							<Button
								onClick={() => {
									onStartPrivateSession(matched);
									handleClose(false);
								}}
							>
								Enter private room
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						</DialogFooter>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

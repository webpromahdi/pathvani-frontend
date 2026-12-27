"use client";

import { LockIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { PeerScorecardDraft, ScoringLevel } from "../data/types";

const SCORING_OPTIONS: Array<{ value: ScoringLevel; label: string }> = [
	{ value: "developing", label: "Developing" },
	{ value: "approaching", label: "Approaching" },
	{ value: "proficient", label: "Proficient" },
	{ value: "strong", label: "Strong" },
];

interface PeerScorecardDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	candidateName: string;
	topic: string;
	draft: PeerScorecardDraft;
	onSaveDraft: (draft: PeerScorecardDraft) => void;
	onSubmit: (draft: PeerScorecardDraft) => void;
	alreadySubmitted?: boolean;
}

/**
 * Private four-level interviewer scorecard offered after a completed interviewer turn.
 * Draft is saved automatically if closed or if the next turn starts so it never blocks the room.
 */
export default function PeerScorecardDialog({
	open,
	onOpenChange,
	candidateName,
	topic,
	draft,
	onSaveDraft,
	onSubmit,
	alreadySubmitted = false,
}: PeerScorecardDialogProps) {
	const [form, setForm] = useState<PeerScorecardDraft>(draft);
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		setForm(draft);
	}, [draft]);

	const updateField = <K extends keyof PeerScorecardDraft>(
		key: K,
		value: PeerScorecardDraft[K],
	) => {
		const next = { ...form, [key]: value };
		setForm(next);
		onSaveDraft(next);
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (isSubmitting || alreadySubmitted) return;
		if (form.strength.trim().length < 5) {
			toast.error("Please add at least one specific strength.");
			return;
		}
		if (form.improvement.trim().length < 5) {
			toast.error("Please add at least one constructive improvement point.");
			return;
		}
		setIsSubmitting(true);
		onSubmit(form);
		setIsSubmitting(false);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<div className="flex items-center gap-2 text-xs font-medium text-primary">
						<LockIcon className="size-3.5" aria-hidden="true" />
						Private interviewer scorecard · {topic}
					</div>
					<DialogTitle className="text-base font-semibold">
						Evaluate {candidateName}
					</DialogTitle>
					<DialogDescription>
						Shared privately with {candidateName} after submission. Closing this
						saves your draft and never pauses the next turn.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit}
					className="flex flex-col gap-4"
					noValidate
				>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{(
							[
								["technicalAccuracy", "Technical accuracy"],
								["conceptualUnderstanding", "Conceptual understanding"],
								["logicalReasoning", "Logical reasoning"],
								["communicationClarity", "Communication clarity"],
							] as const
						).map(([key, label]) => (
							<div key={key} className="flex flex-col gap-1.5">
								<Label htmlFor={`sc-${key}`}>{label}</Label>
								<Select
									value={form[key]}
									onValueChange={(val) => updateField(key, val as ScoringLevel)}
									disabled={alreadySubmitted}
								>
									<SelectTrigger id={`sc-${key}`}>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{SCORING_OPTIONS.map((opt) => (
											<SelectItem key={opt.value} value={opt.value}>
												{opt.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						))}
					</div>

					<div className="flex flex-col gap-1.5">
						<Label htmlFor="sc-overall">Overall four-level rating</Label>
						<Select
							value={form.overallLevel}
							onValueChange={(val) =>
								updateField("overallLevel", val as ScoringLevel)
							}
							disabled={alreadySubmitted}
						>
							<SelectTrigger id="sc-overall">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{SCORING_OPTIONS.map((opt) => (
									<SelectItem key={opt.value} value={opt.value}>
										{opt.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="flex flex-col gap-1.5">
						<Label htmlFor="sc-strength">One key strength</Label>
						<Input
							id="sc-strength"
							value={form.strength}
							onChange={(e) => updateField("strength", e.target.value)}
							placeholder="e.g., Connected false-positive cost clearly to spam filtering"
							disabled={alreadySubmitted}
						/>
					</div>

					<div className="flex flex-col gap-1.5">
						<Label htmlFor="sc-improvement">One improvement point</Label>
						<Input
							id="sc-improvement"
							value={form.improvement}
							onChange={(e) => updateField("improvement", e.target.value)}
							placeholder="e.g., Mention how threshold tuning impacts recall alongside precision"
							disabled={alreadySubmitted}
						/>
					</div>

					<div className="flex flex-col gap-1.5">
						<Label htmlFor="sc-note">Short feedback note</Label>
						<Textarea
							id="sc-note"
							value={form.note}
							onChange={(e) => updateField("note", e.target.value)}
							placeholder="Brief, constructive note for the candidate..."
							rows={3}
							disabled={alreadySubmitted}
						/>
					</div>

					<div className="flex flex-col gap-1.5">
						<Label htmlFor="sc-concepts">
							Recommended concepts to revise (comma-separated)
						</Label>
						<Input
							id="sc-concepts"
							value={form.recommendedConceptsText}
							onChange={(e) =>
								updateField("recommendedConceptsText", e.target.value)
							}
							placeholder="Precision-Recall curve, Probability calibration"
							disabled={alreadySubmitted}
						/>
					</div>

					<DialogFooter className="border-t pt-3">
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Save draft & close
						</Button>
						<Button type="submit" disabled={isSubmitting || alreadySubmitted}>
							{alreadySubmitted ? "Submitted (read-only)" : "Submit scorecard"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

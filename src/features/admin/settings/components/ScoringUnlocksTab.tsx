"use client";

import { HistoryIcon, SaveIcon, ShieldAlertIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { ScoringConfigVersion } from "@/features/admin/data/types";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export default function ScoringUnlocksTab() {
	const { scoringVersions, publishScoringConfig } = useAdminStore();
	const active = scoringVersions.find((v) => v.isActive) ?? scoringVersions[0];

	const [preset, setPreset] = useState<"full_45_15_40" | "pre_peer_60_0_40">(
		active?.preset ?? "full_45_15_40",
	);
	const [practiceWeight, setPracticeWeight] = useState(
		String(active?.practiceWeight ?? 45),
	);
	const [peerWeight, setPeerWeight] = useState(
		String(active?.peerWeight ?? 15),
	);
	const [mentorWeight, setMentorWeight] = useState(
		String(active?.mentorWeight ?? 40),
	);
	const [proUnlock, setProUnlock] = useState(
		String(active?.proInterviewUnlockThreshold ?? 51),
	);
	const [jobsInitial, setJobsInitial] = useState(
		String(active?.verifiedJobsInitialThreshold ?? 95),
	);
	const [jobsContinued, setJobsContinued] = useState(
		String(active?.verifiedJobsContinuedThreshold ?? 90),
	);
	const [minMentors, setMinMentors] = useState(
		String(active?.minQualifyingMentorInterviews ?? 3),
	);
	const [checkpointsMandatory, setCheckpointsMandatory] = useState(
		active?.requiredCheckpointsMandatory ?? true,
	);
	const [calMonths, setCalMonths] = useState(
		String(active?.mentorCalibrationValidityMonths ?? 6),
	);
	const [calMinAgreement, setCalMinAgreement] = useState(
		String(active?.mentorCalibrationMinAgreement ?? 85),
	);

	const [confirmOpen, setConfirmOpen] = useState(false);
	const [changeReason, setChangeReason] = useState("");
	const [snapshotVersion, setSnapshotVersion] =
		useState<ScoringConfigVersion | null>(null);

	if (!active) return null;

	const wPractice = Number(practiceWeight) || 0;
	const wPeer = Number(peerWeight) || 0;
	const wMentor = Number(mentorWeight) || 0;
	const weightSum = wPractice + wPeer + wMentor;
	const weightsValid = weightSum === 100;

	const isDirty =
		preset !== active.preset ||
		wPractice !== active.practiceWeight ||
		wPeer !== active.peerWeight ||
		wMentor !== active.mentorWeight ||
		Number(proUnlock) !== active.proInterviewUnlockThreshold ||
		Number(jobsInitial) !== active.verifiedJobsInitialThreshold ||
		Number(jobsContinued) !== active.verifiedJobsContinuedThreshold ||
		Number(minMentors) !== active.minQualifyingMentorInterviews ||
		checkpointsMandatory !== active.requiredCheckpointsMandatory ||
		Number(calMonths) !== active.mentorCalibrationValidityMonths ||
		Number(calMinAgreement) !== active.mentorCalibrationMinAgreement;

	const applyPreset = (next: "full_45_15_40" | "pre_peer_60_0_40") => {
		setPreset(next);
		if (next === "full_45_15_40") {
			setPracticeWeight("45");
			setPeerWeight("15");
			setMentorWeight("40");
		} else {
			setPracticeWeight("60");
			setPeerWeight("0");
			setMentorWeight("40");
		}
	};

	const resetForm = () => {
		setPreset(active.preset);
		setPracticeWeight(String(active.practiceWeight));
		setPeerWeight(String(active.peerWeight));
		setMentorWeight(String(active.mentorWeight));
		setProUnlock(String(active.proInterviewUnlockThreshold));
		setJobsInitial(String(active.verifiedJobsInitialThreshold));
		setJobsContinued(String(active.verifiedJobsContinuedThreshold));
		setMinMentors(String(active.minQualifyingMentorInterviews));
		setCheckpointsMandatory(active.requiredCheckpointsMandatory);
		setCalMonths(String(active.mentorCalibrationValidityMonths));
		setCalMinAgreement(String(active.mentorCalibrationMinAgreement));
	};

	return (
		<div className="flex flex-col gap-8">
			{/* Section 1: Scoring Weights */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<h2 className="text-sm font-bold text-foreground">
						Readiness Score Weights
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Configure Practice, Peer, and Mentor point distribution out of 100.
						Historical Score Ledger rows always retain the configuration version
						active when they were recorded.
					</p>
					<Badge variant="secondary" className="mt-3 font-mono">
						Active {active.version}
					</Badge>
				</div>

				<div className="lg:col-span-8">
					<FieldGroup className="gap-4">
						<Field className="max-w-sm gap-1.5">
							<FieldLabel htmlFor="sc-preset">Weight Preset</FieldLabel>
							<Select
								value={preset}
								onValueChange={(v) =>
									applyPreset(v as "full_45_15_40" | "pre_peer_60_0_40")
								}
							>
								<SelectTrigger id="sc-preset" className="h-9 w-full text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="full_45_15_40">
										Full Product (45 / 15 / 40)
									</SelectItem>
									<SelectItem value="pre_peer_60_0_40">
										Pre-Peer Mode (60 / 0 / 40)
									</SelectItem>
								</SelectContent>
							</Select>
						</Field>

						<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="w-practice">Practice Weight</FieldLabel>
								<Input
									id="w-practice"
									type="number"
									min={0}
									max={100}
									value={practiceWeight}
									onChange={(e) => setPracticeWeight(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="w-peer">Peer Weight</FieldLabel>
								<Input
									id="w-peer"
									type="number"
									min={0}
									max={100}
									value={peerWeight}
									onChange={(e) => setPeerWeight(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="w-mentor">Mentor Weight</FieldLabel>
								<Input
									id="w-mentor"
									type="number"
									min={0}
									max={100}
									value={mentorWeight}
									onChange={(e) => setMentorWeight(e.target.value)}
								/>
							</Field>
						</div>

						{!weightsValid ? (
							<FieldError>
								Weights must sum to exactly 100 (currently {weightSum}).
							</FieldError>
						) : (
							<FieldDescription className="font-mono text-xs">
								Pre-Mentor Total: {wPractice + wPeer}/100 · Mentor Final:{" "}
								{wMentor}/100 · Sum: 100/100
							</FieldDescription>
						)}
					</FieldGroup>
				</div>
			</section>

			{/* Section 2: Eligibility Thresholds */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<h2 className="text-sm font-bold text-foreground">
						Eligibility &amp; Unlock Thresholds
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Evaluated strictly on unrounded floats prior to 2-decimal display
						rounding.
					</p>
				</div>

				<div className="lg:col-span-8">
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="th-pro">
								Pro Interview Unlock (/60)
							</FieldLabel>
							<Input
								id="th-pro"
								type="number"
								min={30}
								max={60}
								value={proUnlock}
								onChange={(e) => setProUnlock(e.target.value)}
							/>
							<FieldDescription className="text-[11px]">
								Default: 51 (85% of 60)
							</FieldDescription>
						</Field>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="th-jobs-init">
								Verified Jobs Initial (/100)
							</FieldLabel>
							<Input
								id="th-jobs-init"
								type="number"
								min={70}
								max={100}
								value={jobsInitial}
								onChange={(e) => setJobsInitial(e.target.value)}
							/>
							<FieldDescription className="text-[11px]">
								Default: 95/100
							</FieldDescription>
						</Field>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="th-jobs-cont">
								Verified Jobs Continued (/100)
							</FieldLabel>
							<Input
								id="th-jobs-cont"
								type="number"
								min={65}
								max={100}
								value={jobsContinued}
								onChange={(e) => setJobsContinued(e.target.value)}
							/>
							<FieldDescription className="text-[11px]">
								Default: 90/100
							</FieldDescription>
						</Field>
					</div>
				</div>
			</section>

			{/* Section 3: Checkpoints & Mentor Calibration */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<h2 className="text-sm font-bold text-foreground">
						Checkpoints &amp; Mentor Calibration
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Controls mandatory Chapter Checkpoints and mentor rubric agreement
						validity windows.
					</p>
				</div>

				<div className="flex flex-col gap-4 lg:col-span-8">
					<div className="flex items-center gap-2.5 border border-border bg-surface/50 p-3 text-xs text-foreground">
						<Checkbox
							id="sc-checkpoints-mandatory"
							checked={checkpointsMandatory}
							onCheckedChange={(checked) =>
								setCheckpointsMandatory(checked === true)
							}
						/>
						<label
							htmlFor="sc-checkpoints-mandatory"
							className="cursor-pointer"
						>
							Require passing all mandatory Chapter Checkpoints before unlocking
							Professional Mock Interviews
						</label>
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="min-mentors">
								Min Qualifying Mentor Interviews
							</FieldLabel>
							<Input
								id="min-mentors"
								type="number"
								min={1}
								max={10}
								value={minMentors}
								onChange={(e) => setMinMentors(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="cal-months">
								Calibration Validity (Months)
							</FieldLabel>
							<Input
								id="cal-months"
								type="number"
								min={1}
								max={24}
								value={calMonths}
								onChange={(e) => setCalMonths(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="cal-min">
								Min Rubric Agreement (%)
							</FieldLabel>
							<Input
								id="cal-min"
								type="number"
								min={60}
								max={100}
								value={calMinAgreement}
								onChange={(e) => setCalMinAgreement(e.target.value)}
							/>
						</Field>
					</div>
				</div>
			</section>

			{/* Change Preview & Actions */}
			{isDirty ? (
				<section className="border border-primary/40 bg-surface p-5">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<p className="font-mono text-[11px] font-semibold tracking-[0.1em] text-primary uppercase">
								Unpublished Configuration Diff Preview
							</p>
							<p className="mt-1 text-xs text-foreground">
								Weights: {active.practiceWeight}/{active.peerWeight}/
								{active.mentorWeight} →{" "}
								<strong>
									{wPractice}/{wPeer}/{wMentor}
								</strong>{" "}
								· Pro Unlock: {active.proInterviewUnlockThreshold} →{" "}
								<strong>{proUnlock}</strong> · Calibration Agreement:{" "}
								{active.mentorCalibrationMinAgreement}% →{" "}
								<strong>{calMinAgreement}%</strong>
							</p>
						</div>
						<div className="flex items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={resetForm}
							>
								Cancel
							</Button>
							<Button
								type="button"
								size="sm"
								disabled={!weightsValid}
								onClick={() => setConfirmOpen(true)}
							>
								<SaveIcon data-icon="inline-start" />
								Publish New Version
							</Button>
						</div>
					</div>
				</section>
			) : (
				<div className="flex justify-end gap-2">
					<Button type="button" variant="outline" disabled>
						Cancel
					</Button>
					<Button type="button" disabled>
						No Unsaved Changes
					</Button>
				</div>
			)}

			{/* Version History */}
			<section className="border border-border bg-card">
				<div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
					<HistoryIcon className="size-4 text-primary" aria-hidden="true" />
					<h3 className="text-sm font-bold text-foreground">
						Configuration Version History
					</h3>
				</div>
				<Table>
					<TableHeader className="bg-surface/70">
						<TableRow>
							<TableHead className="px-4">Version</TableHead>
							<TableHead className="px-4">Weights (P/Peer/M)</TableHead>
							<TableHead className="px-4">Unlocks</TableHead>
							<TableHead className="px-4">Published</TableHead>
							<TableHead className="px-4">Change Reason</TableHead>
							<TableHead className="px-4 text-right">Snapshot</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{scoringVersions.map((ver) => (
							<TableRow key={ver.version}>
								<TableCell className="px-4 py-3">
									<div className="flex items-center gap-2">
										<span className="font-mono font-bold text-foreground">
											{ver.version}
										</span>
										{ver.isActive ? (
											<Badge variant="success">Active</Badge>
										) : (
											<Badge variant="outline">Archived</Badge>
										)}
									</div>
								</TableCell>
								<TableCell className="px-4 py-3 font-mono text-foreground">
									{ver.practiceWeight} / {ver.peerWeight} / {ver.mentorWeight}
								</TableCell>
								<TableCell className="px-4 py-3 font-mono text-muted-foreground">
									Pro ≥{ver.proInterviewUnlockThreshold} · Jobs ≥
									{ver.verifiedJobsInitialThreshold}
								</TableCell>
								<TableCell className="px-4 py-3 font-mono text-muted-foreground">
									{formatIsoTimestampInDhaka(ver.publishedAt)}
								</TableCell>
								<TableCell className="max-w-xs px-4 py-3 whitespace-normal text-muted-foreground">
									{ver.changeReason}
								</TableCell>
								<TableCell className="px-4 py-3 text-right">
									<Button
										type="button"
										variant="outline"
										size="xs"
										onClick={() => setSnapshotVersion(ver)}
									>
										Inspect
									</Button>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>

			{/* Sensitive Confirmation Dialog */}
			<Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<ShieldAlertIcon className="size-4 text-warning" />
							Confirm Sensitive Scoring Configuration Change
						</DialogTitle>
						<DialogDescription>
							Publishing creates a new immutable version and preserves{" "}
							{active.version} for historical assessment traceability.
						</DialogDescription>
					</DialogHeader>
					<Field className="gap-1.5">
						<FieldLabel htmlFor="score-reason">
							Change Reason (Recorded in Audit Log)
						</FieldLabel>
						<Textarea
							id="score-reason"
							rows={3}
							value={changeReason}
							onChange={(e) => setChangeReason(e.target.value)}
							placeholder="Explain governance rationale for updating scoring weights or unlock thresholds..."
							className="text-xs"
						/>
					</Field>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setConfirmOpen(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={!changeReason.trim()}
							onClick={() => {
								publishScoringConfig({
									preset,
									practiceWeight: wPractice,
									peerWeight: wPeer,
									mentorWeight: wMentor,
									proInterviewUnlockThreshold: Number(proUnlock) || 51,
									verifiedJobsInitialThreshold: Number(jobsInitial) || 95,
									verifiedJobsContinuedThreshold: Number(jobsContinued) || 90,
									minQualifyingMentorInterviews: Number(minMentors) || 3,
									requiredCheckpointsMandatory: checkpointsMandatory,
									mentorCalibrationValidityMonths: Number(calMonths) || 6,
									mentorCalibrationMinAgreement: Number(calMinAgreement) || 85,
									changeReason: changeReason.trim(),
								});
								toast.success("Published new versioned scoring configuration.");
								setChangeReason("");
								setConfirmOpen(false);
							}}
						>
							Confirm &amp; Publish
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Snapshot Modal */}
			<Dialog
				open={Boolean(snapshotVersion)}
				onOpenChange={(open) => {
					if (!open) setSnapshotVersion(null);
				}}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>
							Scoring Configuration Snapshot · {snapshotVersion?.version}
						</DialogTitle>
						<DialogDescription>
							Published by {snapshotVersion?.publishedBy}
						</DialogDescription>
					</DialogHeader>
					{snapshotVersion ? (
						<pre className="max-h-72 overflow-auto border border-border bg-surface p-3 font-mono text-[11px] text-foreground">
							{JSON.stringify(snapshotVersion, null, 2)}
						</pre>
					) : null}
					<DialogFooter showCloseButton />
				</DialogContent>
			</Dialog>
		</div>
	);
}

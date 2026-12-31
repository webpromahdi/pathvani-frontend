"use client";

import { useMutation } from "@tanstack/react-query";
import { HistoryIcon, SaveIcon, ShieldAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type { AdminConfigVersionHistoryItem } from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import {
	useAdminConfigVersionHistory,
	useAdminScoringSettings,
	useAdminThresholdSettings,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export default function ScoringUnlocksTab() {
	const invalidate = useInvalidateAdmin();
	const scoringQuery = useAdminScoringSettings();
	const thresholdsQuery = useAdminThresholdSettings();
	const historyQuery = useAdminConfigVersionHistory({ page: 1, limit: 15 });

	const weightsCfg = scoringQuery.data?.scoringWeights;
	const thresholdsCfg = thresholdsQuery.data?.unlockThresholds;

	const [preset, setPreset] = useState<"full_45_15_40" | "pre_peer_60_0_40">(
		"full_45_15_40",
	);
	const [practiceWeight, setPracticeWeight] = useState("45");
	const [peerWeight, setPeerWeight] = useState("15");
	const [mentorWeight, setMentorWeight] = useState("40");
	const [proUnlock, setProUnlock] = useState("51");
	const [jobsInitial, setJobsInitial] = useState("95");
	const [jobsContinued, setJobsContinued] = useState("90");
	const [minMentors, setMinMentors] = useState("3");
	const [checkpointsMandatory, setCheckpointsMandatory] = useState(true);
	const [mentorValidityMonths, setMentorValidityMonths] = useState("12");

	const [confirmOpen, setConfirmOpen] = useState(false);
	const [snapshotVersion, setSnapshotVersion] =
		useState<AdminConfigVersionHistoryItem | null>(null);

	useEffect(() => {
		if (weightsCfg?.payload) {
			const p = weightsCfg.payload;
			setPreset(p.mode);
			setPracticeWeight(String(p.practiceWeight));
			setPeerWeight(String(p.peerWeight));
			setMentorWeight(String(p.mentorWeight));
		}
	}, [weightsCfg]);

	useEffect(() => {
		if (thresholdsCfg?.payload) {
			const t = thresholdsCfg.payload;
			setProUnlock(String(t.mockInterviewMinPreMentorScore));
			setJobsInitial(String(t.verifiedJobsInitialReadinessScore));
			setJobsContinued(String(t.verifiedJobsContinuedReadinessScore));
			setMinMentors(String(t.passportMinQualifyingInterviews));
			setCheckpointsMandatory(t.mockInterviewRequireAllCheckpoints);
			setMentorValidityMonths(String(t.mentorScoreValidityMonths));
		}
	}, [thresholdsCfg]);

	const publishMutation = useMutation({
		mutationFn: async () => {
			if (!weightsCfg?.payload || !thresholdsCfg?.payload) {
				throw new Error("Configuration not loaded.");
			}
			const wPractice = Number(practiceWeight);
			const wPeer = Number(peerWeight);
			const wMentor = Number(mentorWeight);

			const weightsChanged =
				preset !== weightsCfg.payload.mode ||
				wPractice !== weightsCfg.payload.practiceWeight ||
				wPeer !== weightsCfg.payload.peerWeight ||
				wMentor !== weightsCfg.payload.mentorWeight;

			const thresholdsChanged =
				Number(proUnlock) !==
					thresholdsCfg.payload.mockInterviewMinPreMentorScore ||
				Number(jobsInitial) !==
					thresholdsCfg.payload.verifiedJobsInitialReadinessScore ||
				Number(jobsContinued) !==
					thresholdsCfg.payload.verifiedJobsContinuedReadinessScore ||
				Number(minMentors) !==
					thresholdsCfg.payload.passportMinQualifyingInterviews ||
				checkpointsMandatory !==
					thresholdsCfg.payload.mockInterviewRequireAllCheckpoints ||
				Number(mentorValidityMonths) !==
					thresholdsCfg.payload.mentorScoreValidityMonths;

			if (weightsChanged) {
				await adminClient.updateScoringSettings({
					careerTrackId: null,
					scoringWeights: {
						...weightsCfg.payload,
						mode: preset,
						practiceWeight: wPractice,
						peerWeight: wPeer,
						mentorWeight: wMentor,
					},
				});
			}

			if (thresholdsChanged) {
				const minQual = Number(minMentors) || 3;
				await adminClient.updateThresholdSettings({
					careerTrackId: null,
					unlockThresholds: {
						...thresholdsCfg.payload,
						mockInterviewMinPreMentorScore: Number(proUnlock) || 51,
						mockInterviewRequireAllCheckpoints: checkpointsMandatory,
						passportMinQualifyingInterviews: minQual,
						verifiedJobsMinQualifyingInterviews: minQual,
						verifiedJobsInitialReadinessScore: Number(jobsInitial) || 95,
						verifiedJobsContinuedReadinessScore: Number(jobsContinued) || 90,
						mentorScoreValidityMonths: Number(mentorValidityMonths) || 12,
					},
				});
			}
		},
		onSuccess: () => {
			toast.success("Published new versioned scoring configuration.");
			setConfirmOpen(false);
			invalidate.settings();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (scoringQuery.isLoading || thresholdsQuery.isLoading) {
		return <LoadingState label="Loading scoring & unlock settings..." />;
	}

	if (scoringQuery.isError || thresholdsQuery.isError) {
		return (
			<ErrorState
				title="Unable to load scoring settings"
				description={getErrorMessage(
					scoringQuery.error ?? thresholdsQuery.error,
				)}
				onRetry={() => {
					void scoringQuery.refetch();
					void thresholdsQuery.refetch();
				}}
			/>
		);
	}

	if (!weightsCfg?.payload || !thresholdsCfg?.payload) return null;

	const wPractice = Number(practiceWeight) || 0;
	const wPeer = Number(peerWeight) || 0;
	const wMentor = Number(mentorWeight) || 0;
	const weightSum = wPractice + wPeer + wMentor;
	const weightsValid = weightSum === 100;

	const isDirty =
		preset !== weightsCfg.payload.mode ||
		wPractice !== weightsCfg.payload.practiceWeight ||
		wPeer !== weightsCfg.payload.peerWeight ||
		wMentor !== weightsCfg.payload.mentorWeight ||
		Number(proUnlock) !==
			thresholdsCfg.payload.mockInterviewMinPreMentorScore ||
		Number(jobsInitial) !==
			thresholdsCfg.payload.verifiedJobsInitialReadinessScore ||
		Number(jobsContinued) !==
			thresholdsCfg.payload.verifiedJobsContinuedReadinessScore ||
		Number(minMentors) !==
			thresholdsCfg.payload.passportMinQualifyingInterviews ||
		checkpointsMandatory !==
			thresholdsCfg.payload.mockInterviewRequireAllCheckpoints ||
		Number(mentorValidityMonths) !==
			thresholdsCfg.payload.mentorScoreValidityMonths;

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
		setPreset(weightsCfg.payload.mode);
		setPracticeWeight(String(weightsCfg.payload.practiceWeight));
		setPeerWeight(String(weightsCfg.payload.peerWeight));
		setMentorWeight(String(weightsCfg.payload.mentorWeight));
		setProUnlock(String(thresholdsCfg.payload.mockInterviewMinPreMentorScore));
		setJobsInitial(
			String(thresholdsCfg.payload.verifiedJobsInitialReadinessScore),
		);
		setJobsContinued(
			String(thresholdsCfg.payload.verifiedJobsContinuedReadinessScore),
		);
		setMinMentors(
			String(thresholdsCfg.payload.passportMinQualifyingInterviews),
		);
		setCheckpointsMandatory(
			thresholdsCfg.payload.mockInterviewRequireAllCheckpoints,
		);
		setMentorValidityMonths(
			String(thresholdsCfg.payload.mentorScoreValidityMonths),
		);
	};

	const historyItems = historyQuery.data?.items ?? [];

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
						Active v{weightsCfg.version}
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
					<Badge variant="outline" className="mt-3 font-mono">
						Thresholds v{thresholdsCfg.version}
					</Badge>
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
								min={0}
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
								min={0}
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
								min={0}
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

			{/* Section 3: Checkpoints & Mentor Validity */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<h2 className="text-sm font-bold text-foreground">
						Checkpoints &amp; Verification Policy
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Controls mandatory Chapter Checkpoints and qualifying mentor
						assessment requirements.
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

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="min-mentors">
								Min Qualifying Mentor Interviews
							</FieldLabel>
							<Input
								id="min-mentors"
								type="number"
								min={1}
								max={20}
								value={minMentors}
								onChange={(e) => setMinMentors(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="cal-months">
								Mentor Score Validity (Months)
							</FieldLabel>
							<Input
								id="cal-months"
								type="number"
								min={1}
								max={36}
								value={mentorValidityMonths}
								onChange={(e) => setMentorValidityMonths(e.target.value)}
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
								Weights: {weightsCfg.payload.practiceWeight}/
								{weightsCfg.payload.peerWeight}/
								{weightsCfg.payload.mentorWeight} →{" "}
								<strong>
									{wPractice}/{wPeer}/{wMentor}
								</strong>{" "}
								· Pro Unlock:{" "}
								{thresholdsCfg.payload.mockInterviewMinPreMentorScore} →{" "}
								<strong>{proUnlock}</strong>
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
								disabled={!weightsValid || publishMutation.isPending}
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
				{historyQuery.isLoading ? (
					<LoadingState className="py-6" label="Loading version history..." />
				) : historyItems.length === 0 ? (
					<p className="p-5 text-xs text-muted-foreground">
						No versioned configurations recorded yet.
					</p>
				) : (
					<Table>
						<TableHeader className="bg-surface/70">
							<TableRow>
								<TableHead className="px-4">Config Type</TableHead>
								<TableHead className="px-4">Version</TableHead>
								<TableHead className="px-4">Published By</TableHead>
								<TableHead className="px-4">Effective From</TableHead>
								<TableHead className="px-4 text-right">Snapshot</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{historyItems.map((ver) => (
								<TableRow key={ver.id}>
									<TableCell className="px-4 py-3 font-mono text-xs text-foreground">
										{ver.configType}
									</TableCell>
									<TableCell className="px-4 py-3">
										<div className="flex items-center gap-2">
											<span className="font-mono font-bold text-foreground">
												v{ver.version}
											</span>
											{ver.isActive ? (
												<Badge variant="success">Active</Badge>
											) : (
												<Badge variant="outline">Archived</Badge>
											)}
										</div>
									</TableCell>
									<TableCell className="px-4 py-3 text-xs text-muted-foreground">
										{ver.createdByUser?.fullName ?? "System Seed"}
									</TableCell>
									<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
										{formatIsoTimestampInDhaka(ver.effectiveFrom)}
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
				)}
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
							Publishing creates a new immutable version in the backend
							configuration registry and preserves previous versions for
							historical assessment traceability.
						</DialogDescription>
					</DialogHeader>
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
							disabled={publishMutation.isPending}
							onClick={() => publishMutation.mutate()}
						>
							{publishMutation.isPending
								? "Publishing..."
								: "Confirm & Publish"}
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
				<DialogContent className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>
							Configuration Snapshot · {snapshotVersion?.configType} v
							{snapshotVersion?.version}
						</DialogTitle>
						<DialogDescription>
							Published by{" "}
							{snapshotVersion?.createdByUser?.fullName ?? "System Seed"}
						</DialogDescription>
					</DialogHeader>
					{snapshotVersion ? (
						<pre className="max-h-72 overflow-auto border border-border bg-surface p-3 font-mono text-[11px] text-foreground">
							{JSON.stringify(snapshotVersion.payload, null, 2)}
						</pre>
					) : null}
					<DialogFooter showCloseButton />
				</DialogContent>
			</Dialog>
		</div>
	);
}

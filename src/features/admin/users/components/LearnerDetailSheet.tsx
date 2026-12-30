"use client";

import {
	CalendarIcon,
	CheckCircle2Icon,
	LockIcon,
	MailIcon,
	PhoneIcon,
	RefreshCwIcon,
	ShieldAlertIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import type { AdminLearnerRecord } from "@/features/admin/data/types";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import {
	formatDhakaDateDayMonthYear,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";

interface LearnerDetailSheetProps {
	learner: AdminLearnerRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function LearnerDetailSheet({
	learner,
	open,
	onOpenChange,
}: LearnerDetailSheetProps) {
	const {
		batches,
		getTrackName,
		getBatchName,
		toggleLearnerAccountStatus,
		reassignLearnerBatch,
	} = useAdminStore();

	const [targetBatchId, setTargetBatchId] = useState<string>("");
	const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);

	if (!learner) return null;

	const compatibleBatches = batches.filter(
		(b) =>
			b.trackId === learner.trackId &&
			b.id !== learner.batchId &&
			b.status === "open" &&
			b.memberCount < b.capacity,
	);

	// Strictly unrounded float evaluation before display rounding
	const proMockEligible =
		learner.passStatus !== "free_tier" &&
		learner.passStatus !== "expired" &&
		learner.passStatus !== "suspended" &&
		learner.preMentorScore >= 51 &&
		learner.requiredCheckpointsPassed >= learner.requiredCheckpointsTotal;

	const verifiedJobsEligible =
		learner.readinessScore !== null &&
		learner.readinessScore >= 95 &&
		learner.qualifyingMentorCount >= 3;

	const refundEligible =
		learner.passStatus !== "free_tier" && learner.proInterviewsUsed < 3;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-center gap-3.5">
							<InitialsAvatar name={learner.fullName} size="md" />
							<div className="min-w-0 flex-1">
								<SheetTitle className="truncate text-base font-bold">
									{learner.fullName}
								</SheetTitle>
								<SheetDescription className="truncate text-xs">
									{getTrackName(learner.trackId)} ·{" "}
									{getBatchName(learner.batchId)}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={learner.passStatus} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-6 p-6">
							{/* Profile & Enrollment */}
							<section className="flex flex-col gap-3">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Profile &amp; Enrollment
								</h3>
								<div className="grid grid-cols-1 gap-2.5 border border-border bg-surface/50 p-4 text-xs sm:grid-cols-2">
									<div className="flex items-center gap-2 text-foreground">
										<MailIcon className="size-3.5 text-muted-foreground" />
										<span className="truncate">{learner.email}</span>
									</div>
									<div className="flex items-center gap-2 text-foreground">
										<PhoneIcon className="size-3.5 text-muted-foreground" />
										<span className="font-mono">{learner.phone}</span>
									</div>
									<div className="flex items-center gap-2 text-muted-foreground">
										<CalendarIcon className="size-3.5" />
										<span>
											Enrolled {formatDhakaDateDayMonthYear(learner.enrolledAt)}
										</span>
									</div>
									<div className="text-muted-foreground">
										Last active:{" "}
										<span className="text-foreground">
											{formatIsoTimestampInDhaka(learner.lastActiveAt)}
										</span>
									</div>
								</div>
							</section>

							{/* Subscription Details */}
							<section className="flex flex-col gap-3">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									3-Month Pass &amp; Subscription
								</h3>
								<div className="grid grid-cols-2 gap-3 border border-border bg-card p-4 text-xs sm:grid-cols-4">
									<div>
										<p className="text-muted-foreground">Status</p>
										<div className="mt-1">
											<AdminStatusBadge status={learner.passStatus} />
										</div>
									</div>
									<div>
										<p className="text-muted-foreground">Pass Window</p>
										<p className="mt-1 font-mono font-medium text-foreground">
											{learner.passExpiresAt
												? `Ends ${formatDhakaDateDayMonthYear(learner.passExpiresAt)}`
												: "Free Tier"}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Pro Interviews</p>
										<p className="mt-1 font-mono font-semibold text-foreground tabular-nums">
											{learner.proInterviewsUsed} / {learner.proInterviewsCap}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Refund Policy</p>
										<p className="mt-1 font-medium text-foreground">
											{learner.passStatus === "free_tier"
												? "N/A"
												: refundEligible
													? "Eligible (< 3 pro)"
													: "Ineligible (≥ 3 pro)"}
										</p>
									</div>
								</div>
							</section>

							{/* Readiness & Eligibility (Strictly Read-Only) */}
							<section className="flex flex-col gap-3">
								<div className="flex items-center justify-between gap-2">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Readiness &amp; Eligibility
									</h3>
									<span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
										<LockIcon className="size-3" aria-hidden="true" />
										Computed from append-only ledger
									</span>
								</div>
								<div className="grid grid-cols-2 gap-3 border border-border bg-card p-4 sm:grid-cols-3">
									<div>
										<p className="text-xs text-muted-foreground">
											Pre-Mentor Score
										</p>
										<p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
											{learner.preMentorScore.toFixed(2)}
											<span className="text-xs font-normal text-muted-foreground">
												{" "}
												/ 60
											</span>
										</p>
									</div>
									<div>
										<p className="text-xs text-muted-foreground">
											Total Readiness
										</p>
										<p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
											{learner.readinessScore !== null
												? learner.readinessScore.toFixed(2)
												: "Pending"}
											{learner.readinessScore !== null ? (
												<span className="text-xs font-normal text-muted-foreground">
													{" "}
													/ 100
												</span>
											) : null}
										</p>
									</div>
									<div className="col-span-2 sm:col-span-1">
										<p className="text-xs text-muted-foreground">
											Qualifying Mentor
										</p>
										<p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
											{learner.qualifyingMentorCount}
											<span className="text-xs font-normal text-muted-foreground">
												{" "}
												/ 3 min
											</span>
										</p>
									</div>
								</div>
								<div className="flex flex-wrap gap-2">
									<Badge variant={proMockEligible ? "success" : "outline"}>
										{proMockEligible ? (
											<CheckCircle2Icon className="size-3" />
										) : null}
										Pro Interviews:{" "}
										{proMockEligible ? "Unlocked (≥ 51)" : "Locked"}
									</Badge>
									<Badge variant={verifiedJobsEligible ? "success" : "outline"}>
										Verified Jobs:{" "}
										{verifiedJobsEligible ? "Qualified (≥ 95)" : "Not yet"}
									</Badge>
									<AdminStatusBadge status={learner.supportStatus} />
								</div>
								{learner.supportReason ? (
									<p className="border-l-2 border-warning bg-warning/10 px-3 py-2 text-xs text-foreground">
										{learner.supportReason}
									</p>
								) : null}
							</section>

							{/* Skill Progress & Sprint Summary */}
							<section className="flex flex-col gap-3">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Skill Progress &amp; Weekly Sprint
								</h3>
								<div className="grid grid-cols-3 gap-2.5 border border-border bg-surface/50 p-3 text-xs">
									<div>
										<span className="text-muted-foreground">Sprint Week</span>
										<p className="mt-0.5 font-mono font-semibold text-foreground">
											{learner.sprintWeekNumber > 0
												? `Week ${learner.sprintWeekNumber}`
												: "Not started"}
										</p>
									</div>
									<div>
										<span className="text-muted-foreground">Active (28d)</span>
										<p className="mt-0.5 font-mono font-semibold text-foreground">
											{learner.activeDaysLast28} days
										</p>
									</div>
									<div>
										<span className="text-muted-foreground">Pauses Used</span>
										<p className="mt-0.5 font-mono font-semibold text-foreground">
											{learner.pauseDaysUsed} days
										</p>
									</div>
								</div>
								<div className="flex flex-col gap-2.5 border border-border bg-card p-4">
									{learner.skills.map((skill) => (
										<div key={skill.skillName} className="flex flex-col gap-1">
											<div className="flex items-center justify-between text-xs">
												<span className="font-medium text-foreground">
													{skill.skillName}
												</span>
												<span className="font-mono text-muted-foreground tabular-nums">
													{skill.score}% · Freshness {skill.freshnessPercent}%
												</span>
											</div>
											<Progress value={skill.score} className="h-1.5" />
										</div>
									))}
								</div>
							</section>

							{/* Career Quest & Interview History */}
							<section className="flex flex-col gap-3">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Career Quest &amp; Interview Summary
								</h3>
								<div className="grid grid-cols-3 gap-2.5 border border-border bg-card p-4 text-xs">
									<div>
										<p className="text-muted-foreground">Missions Done</p>
										<p className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
											{learner.missionsCompleted}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Checkpoints</p>
										<p className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
											{learner.requiredCheckpointsPassed} /{" "}
											{learner.requiredCheckpointsTotal}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Peer Interviews</p>
										<p className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
											{learner.peerInterviewsCompleted}
										</p>
									</div>
								</div>
							</section>

							<Separator />

							{/* Account Management Actions */}
							<section className="flex flex-col gap-4">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Account Management
								</h3>

								{compatibleBatches.length > 0 &&
								learner.passStatus !== "free_tier" ? (
									<div className="flex flex-col gap-2 border border-border bg-surface/50 p-4">
										<p className="text-xs font-medium text-foreground">
											Reassign to another open batch (same Career Track)
										</p>
										<div className="flex flex-col gap-2 sm:flex-row">
											<Select
												value={targetBatchId}
												onValueChange={setTargetBatchId}
											>
												<SelectTrigger className="h-9 flex-1 bg-background text-xs">
													<SelectValue placeholder="Select compatible open batch" />
												</SelectTrigger>
												<SelectContent position="popper">
													{compatibleBatches.map((b) => (
														<SelectItem key={b.id} value={b.id}>
															{b.name} ({b.memberCount}/{b.capacity})
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											<Button
												type="button"
												variant="outline"
												size="lg"
												disabled={!targetBatchId}
												onClick={() => {
													if (!targetBatchId) return;
													reassignLearnerBatch(learner.id, targetBatchId);
													toast.success("Learner reassigned to new batch.");
													setTargetBatchId("");
												}}
											>
												<RefreshCwIcon data-icon="inline-start" />
												Reassign
											</Button>
										</div>
									</div>
								) : null}

								<div className="flex flex-wrap gap-2">
									<Button
										type="button"
										variant="outline"
										onClick={() =>
											toast.success(
												`Password reset link sent to ${learner.email}.`,
											)
										}
									>
										Send Password Reset
									</Button>
									<Button
										type="button"
										variant={
											learner.accountStatus === "active"
												? "destructive"
												: "default"
										}
										onClick={() => setConfirmSuspendOpen(true)}
									>
										<ShieldAlertIcon data-icon="inline-start" />
										{learner.accountStatus === "active"
											? "Suspend Account"
											: "Reactivate Account"}
									</Button>
								</div>
							</section>
						</div>
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={confirmSuspendOpen}
				onOpenChange={setConfirmSuspendOpen}
				destructive={learner.accountStatus === "active"}
				title={
					learner.accountStatus === "active"
						? `Suspend ${learner.fullName}?`
						: `Reactivate ${learner.fullName}?`
				}
				description={
					learner.accountStatus === "active"
						? "Suspending pauses active interview booking and platform access while preserving historical score ledger records."
						: "Restores learner sign-in and paid preparation privileges if their pass is still active."
				}
				confirmLabel={
					learner.accountStatus === "active" ? "Suspend Account" : "Reactivate"
				}
				onConfirm={() => {
					toggleLearnerAccountStatus(learner.id);
					toast.success(
						learner.accountStatus === "active"
							? `${learner.fullName} suspended.`
							: `${learner.fullName} reactivated.`,
					);
				}}
			/>
		</>
	);
}

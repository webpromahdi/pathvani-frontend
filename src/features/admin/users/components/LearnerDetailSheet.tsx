"use client";

import { useMutation } from "@tanstack/react-query";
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
import { adminClient } from "@/api/clients/admin.client";
import { getErrorMessage } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminBatchesList,
	useAdminLearnerProgress,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import {
	formatDhakaDateDayMonthYear,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";

interface LearnerDetailSheetProps {
	userId: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function LearnerDetailSheet({
	userId,
	open,
	onOpenChange,
}: LearnerDetailSheetProps) {
	const invalidate = useInvalidateAdmin();
	const progressQuery = useAdminLearnerProgress(open ? userId : null);
	const batchesQuery = useAdminBatchesList({ limit: 100 });

	const [targetBatchId, setTargetBatchId] = useState<string>("");
	const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);

	const reassignMutation = useMutation({
		mutationFn: ({
			enrollmentId,
			batchId,
		}: {
			enrollmentId: string;
			batchId: string;
		}) => adminClient.reassignEnrollmentBatch(enrollmentId, { batchId }),
		onSuccess: () => {
			toast.success("Learner reassigned to new batch.");
			setTargetBatchId("");
			invalidate.users();
			invalidate.batches();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const statusMutation = useMutation({
		mutationFn: ({
			targetUserId,
			status,
			reason,
		}: {
			targetUserId: string;
			status: "active" | "suspended";
			reason: string;
		}) => adminClient.updateUserStatus(targetUserId, { status, reason }),
		onSuccess: (_data, variables) => {
			toast.success(
				variables.status === "suspended"
					? "Learner account suspended."
					: "Learner account reactivated.",
			);
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const revokeSessionsMutation = useMutation({
		mutationFn: (targetUserId: string) =>
			adminClient.revokeUserSessions(targetUserId, {
				reason: "Administrative security session reset from Platform Admin.",
			}),
		onSuccess: () => {
			toast.success("All active learner sessions revoked.");
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const detail = progressQuery.data;
	const learner = detail?.learner;
	const primaryEnrollment = detail?.enrollments[0] ?? null;

	const passStatusBadge = !learner
		? "free_tier"
		: learner.status === "suspended"
			? "suspended"
			: primaryEnrollment?.accessState.accessTier !== "paid_pass"
				? "free_tier"
				: primaryEnrollment.accessState.isPassExpired
					? "expired"
					: "active_pass";

	const compatibleBatches = (batchesQuery.data?.items ?? []).filter(
		(b) =>
			primaryEnrollment &&
			b.careerTrackId === primaryEnrollment.careerTrack.id &&
			b.id !== primaryEnrollment.batch?.id &&
			b.status === "open" &&
			b.enrolledCount < b.capacity,
	);

	const refundEligible =
		primaryEnrollment &&
		primaryEnrollment.accessState.accessTier === "paid_pass" &&
		primaryEnrollment.interviews.completedProfessionalCount < 3;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						{learner ? (
							<div className="flex items-center gap-3.5">
								<InitialsAvatar name={learner.fullName} size="md" />
								<div className="min-w-0 flex-1">
									<SheetTitle className="truncate text-base font-bold">
										{learner.fullName}
									</SheetTitle>
									<SheetDescription className="truncate text-xs">
										{primaryEnrollment?.careerTrack.name ?? "No track enrolled"}{" "}
										· {primaryEnrollment?.batch?.name ?? "Unassigned"}
									</SheetDescription>
								</div>
								<AdminStatusBadge status={passStatusBadge} />
							</div>
						) : (
							<>
								<SheetTitle className="text-base font-bold">
									Learner Details
								</SheetTitle>
								<SheetDescription className="text-xs">
									Loading enrollment and readiness evidence...
								</SheetDescription>
							</>
						)}
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						{progressQuery.isLoading ? (
							<LoadingState
								className="py-12"
								label="Loading learner profile..."
							/>
						) : progressQuery.isError ? (
							<div className="p-6">
								<ErrorState
									title="Unable to load learner details"
									description={getErrorMessage(progressQuery.error)}
									onRetry={() => void progressQuery.refetch()}
								/>
							</div>
						) : learner ? (
							<div className="flex flex-col gap-6 p-6">
								{/* Profile & Enrollment */}
								<section className="flex flex-col gap-3">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Profile &amp; Enrollment
									</h3>
									<div className="grid grid-cols-1 gap-2.5 border border-border bg-surface/50 p-4 text-xs sm:grid-cols-2">
										<div className="flex items-center gap-2 text-foreground">
											<MailIcon className="size-3.5 text-muted-foreground" />
											<span className="truncate">{learner.email ?? "—"}</span>
										</div>
										<div className="flex items-center gap-2 text-foreground">
											<PhoneIcon className="size-3.5 text-muted-foreground" />
											<span className="font-mono">{learner.phone ?? "—"}</span>
										</div>
										<div className="flex items-center gap-2 text-muted-foreground">
											<CalendarIcon className="size-3.5" />
											<span>
												Joined{" "}
												{formatDhakaDateDayMonthYear(
													learner.createdAt.slice(0, 10),
												)}
											</span>
										</div>
										<div className="text-muted-foreground">
											Updated:{" "}
											<span className="text-foreground">
												{formatIsoTimestampInDhaka(learner.updatedAt)}
											</span>
										</div>
									</div>
								</section>

								{primaryEnrollment ? (
									<>
										{/* Subscription Details */}
										<section className="flex flex-col gap-3">
											<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
												3-Month Pass &amp; Subscription
											</h3>
											<div className="grid grid-cols-2 gap-3 border border-border bg-card p-4 text-xs sm:grid-cols-4">
												<div>
													<p className="text-muted-foreground">Status</p>
													<div className="mt-1">
														<AdminStatusBadge status={passStatusBadge} />
													</div>
												</div>
												<div>
													<p className="text-muted-foreground">Pass Window</p>
													<p className="mt-1 font-mono font-medium text-foreground">
														{primaryEnrollment.accessState.passExpiresAt
															? `Ends ${formatDhakaDateDayMonthYear(
																	primaryEnrollment.accessState.passExpiresAt.slice(
																		0,
																		10,
																	),
																)}`
															: "Free Tier"}
													</p>
												</div>
												<div>
													<p className="text-muted-foreground">
														Pro Interviews
													</p>
													<p className="mt-1 font-mono font-semibold text-foreground tabular-nums">
														{
															primaryEnrollment.interviews
																.completedProfessionalCount
														}{" "}
														/ 13
													</p>
												</div>
												<div>
													<p className="text-muted-foreground">Refund Policy</p>
													<p className="mt-1 font-medium text-foreground">
														{primaryEnrollment.accessState.accessTier !==
														"paid_pass"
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
														{primaryEnrollment.scores.preMentorScore.toFixed(2)}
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
														{primaryEnrollment.scores.mentorScore !== null
															? primaryEnrollment.scores.readinessScore.toFixed(
																	2,
																)
															: "Pending"}
														{primaryEnrollment.scores.mentorScore !== null ? (
															<span className="text-xs font-normal text-muted-foreground">
																{" "}
																/ 100
															</span>
														) : null}
													</p>
												</div>
												<div className="col-span-2 sm:col-span-1">
													<p className="text-xs text-muted-foreground">
														Mentor Score
													</p>
													<p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
														{primaryEnrollment.scores.mentorScore !== null
															? primaryEnrollment.scores.mentorScore.toFixed(2)
															: "—"}
													</p>
												</div>
											</div>
											<div className="flex flex-wrap gap-2">
												<Badge
													variant={
														primaryEnrollment.scores.mockInterviewUnlocked
															? "success"
															: "outline"
													}
												>
													{primaryEnrollment.scores.mockInterviewUnlocked ? (
														<CheckCircle2Icon className="size-3" />
													) : null}
													Pro Interviews:{" "}
													{primaryEnrollment.scores.mockInterviewUnlocked
														? "Unlocked"
														: "Locked"}
												</Badge>
												<Badge
													variant={
														primaryEnrollment.scores.verifiedJobsUnlocked
															? "success"
															: "outline"
													}
												>
													Verified Jobs:{" "}
													{primaryEnrollment.scores.verifiedJobsUnlocked
														? "Qualified"
														: "Not yet"}
												</Badge>
											</div>
										</section>

										{/* Skill Progress & Engagement Summary */}
										<section className="flex flex-col gap-3">
											<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
												Skill Progress &amp; Engagement
											</h3>
											<div className="grid grid-cols-3 gap-2.5 border border-border bg-surface/50 p-3 text-xs">
												<div>
													<span className="text-muted-foreground">
														Current Streak
													</span>
													<p className="mt-0.5 font-mono font-semibold text-foreground">
														{primaryEnrollment.engagement.currentStreak} days
													</p>
												</div>
												<div>
													<span className="text-muted-foreground">
														Total XP
													</span>
													<p className="mt-0.5 font-mono font-semibold text-foreground">
														{primaryEnrollment.engagement.xpTotal.toLocaleString()}
													</p>
												</div>
												<div>
													<span className="text-muted-foreground">
														Active Pauses
													</span>
													<p className="mt-0.5 font-mono font-semibold text-foreground">
														{primaryEnrollment.activePausesCount}
													</p>
												</div>
											</div>
											{primaryEnrollment.skills &&
											primaryEnrollment.skills.length > 0 ? (
												<div className="flex flex-col gap-2.5 border border-border bg-card p-4">
													{primaryEnrollment.skills.map((skill) => (
														<div
															key={skill.skillNodeId}
															className="flex flex-col gap-1"
														>
															<div className="flex items-center justify-between text-xs">
																<span className="font-medium text-foreground">
																	{skill.skillName}
																</span>
																<span className="font-mono text-muted-foreground tabular-nums">
																	{skill.masteryScore.toFixed(0)}% · Freshness{" "}
																	{skill.freshnessPercent}%
																</span>
															</div>
															<Progress
																value={Math.min(100, skill.masteryScore)}
																className="h-1.5"
															/>
														</div>
													))}
												</div>
											) : null}
										</section>

										{/* Interview & Diagnostic Summary */}
										<section className="flex flex-col gap-3">
											<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
												Diagnostic &amp; Interview Summary
											</h3>
											<div className="grid grid-cols-3 gap-2.5 border border-border bg-card p-4 text-xs">
												<div>
													<p className="text-muted-foreground">Diagnostic</p>
													<p className="mt-1 font-mono text-base font-bold text-foreground capitalize">
														{primaryEnrollment.diagnostic?.analysisStatus ??
															"Not started"}
													</p>
												</div>
												<div>
													<p className="text-muted-foreground">
														Practice Credits
													</p>
													<p className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
														{primaryEnrollment.engagement.practiceCredits}
													</p>
												</div>
												<div>
													<p className="text-muted-foreground">
														Peer Interviews
													</p>
													<p className="mt-1 font-mono text-base font-bold text-foreground tabular-nums">
														{primaryEnrollment.interviews.completedPeerCount}
													</p>
												</div>
											</div>
										</section>
									</>
								) : null}

								<Separator />

								{/* Account Management Actions */}
								<section className="flex flex-col gap-4">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Account Management
									</h3>

									{primaryEnrollment &&
									compatibleBatches.length > 0 &&
									primaryEnrollment.accessState.hasActivePaidPass ? (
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
																{b.name} ({b.enrolledCount}/{b.capacity})
															</SelectItem>
														))}
													</SelectContent>
												</Select>
												<Button
													type="button"
													variant="outline"
													size="lg"
													disabled={
														!targetBatchId || reassignMutation.isPending
													}
													onClick={() => {
														if (!targetBatchId) return;
														reassignMutation.mutate({
															enrollmentId: primaryEnrollment.enrollmentId,
															batchId: targetBatchId,
														});
													}}
												>
													<RefreshCwIcon data-icon="inline-start" />
													{reassignMutation.isPending
														? "Reassigning..."
														: "Reassign"}
												</Button>
											</div>
										</div>
									) : null}

									<div className="flex flex-wrap gap-2">
										<Button
											type="button"
											variant="outline"
											disabled={revokeSessionsMutation.isPending}
											onClick={() => revokeSessionsMutation.mutate(learner.id)}
										>
											{revokeSessionsMutation.isPending
												? "Revoking..."
												: "Revoke Active Sessions"}
										</Button>
										<Button
											type="button"
											variant={
												learner.status === "active" ? "destructive" : "default"
											}
											disabled={statusMutation.isPending}
											onClick={() => setConfirmSuspendOpen(true)}
										>
											<ShieldAlertIcon data-icon="inline-start" />
											{learner.status === "active"
												? "Suspend Account"
												: "Reactivate Account"}
										</Button>
									</div>
								</section>
							</div>
						) : null}
					</ScrollArea>
				</SheetContent>
			</Sheet>

			{learner ? (
				<AdminConfirmDialog
					open={confirmSuspendOpen}
					onOpenChange={setConfirmSuspendOpen}
					destructive={learner.status === "active"}
					title={
						learner.status === "active"
							? `Suspend ${learner.fullName}?`
							: `Reactivate ${learner.fullName}?`
					}
					description={
						learner.status === "active"
							? "Suspending pauses active interview booking and platform access while preserving historical score ledger records."
							: "Restores learner sign-in and paid preparation privileges if their pass is still active."
					}
					confirmLabel={
						learner.status === "active" ? "Suspend Account" : "Reactivate"
					}
					onConfirm={() => {
						const nextStatus =
							learner.status === "active" ? "suspended" : "active";
						statusMutation.mutate({
							targetUserId: learner.id,
							status: nextStatus,
							reason:
								nextStatus === "suspended"
									? "Suspended by Platform Admin from Users directory."
									: "Reactivated by Platform Admin from Users directory.",
						});
					}}
				/>
			) : null}
		</>
	);
}

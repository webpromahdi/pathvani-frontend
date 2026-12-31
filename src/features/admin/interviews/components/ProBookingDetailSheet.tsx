"use client";

import { useMutation } from "@tanstack/react-query";
import {
	AlertTriangleIcon,
	LockIcon,
	RefreshCwIcon,
	UserXIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type { AdminProInterviewItem } from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminProInterviewDetail,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

interface ProBookingDetailSheetProps {
	booking: AdminProInterviewItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function ProBookingDetailSheet({
	booking,
	open,
	onOpenChange,
}: ProBookingDetailSheetProps) {
	const invalidate = useInvalidateAdmin();
	const detailQuery = useAdminProInterviewDetail(
		open && booking ? booking.id : null,
	);

	const [redoReason, setRedoReason] = useState(
		"Verified LiveKit SFU connectivity disruption confirmed by Platform Admin.",
	);
	const [noShowParty, setNoShowParty] = useState<
		"candidate" | "interviewer" | null
	>(null);

	const redoMutation = useMutation({
		mutationFn: () => {
			if (!booking) throw new Error("Missing booking.");
			return adminClient.issueProfessionalRedo(booking.id, {
				reason: redoReason.trim(),
			});
		},
		onSuccess: () => {
			toast.success(
				`Verified technical redo granted for ${booking?.candidate?.fullName ?? "learner"}.`,
			);
			invalidate.interviews();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const noShowMutation = useMutation({
		mutationFn: (party: "candidate" | "interviewer") => {
			if (!booking) throw new Error("Missing booking.");
			return adminClient.recordProfessionalNoShow(booking.id, {
				party,
				reason:
					party === "interviewer"
						? "Mentor no-show recorded by Platform Admin."
						: "Learner no-show recorded by Platform Admin.",
			});
		},
		onSuccess: (_data, party) => {
			toast.success(
				party === "interviewer"
					? "Recorded mentor no-show."
					: "Recorded learner no-show.",
			);
			setNoShowParty(null);
			invalidate.interviews();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!booking) return null;

	const detail = detailQuery.data;
	const status = detail?.interview.status ?? booking.status;
	const issueReports = detail?.issueReports ?? [];

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-start justify-between gap-3">
							<div>
								<SheetTitle className="font-mono text-sm font-bold">
									Professional Interview · {booking.id.slice(0, 8)}
								</SheetTitle>
								<SheetDescription className="mt-0.5 text-xs">
									{booking.careerTrackName} · 10 min live session
								</SheetDescription>
							</div>
							<AdminStatusBadge status={status} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						{detailQuery.isLoading ? (
							<LoadingState className="py-10" label="Loading booking..." />
						) : detailQuery.isError ? (
							<div className="p-6">
								<ErrorState
									title="Failed to load booking details"
									description={getErrorMessage(detailQuery.error)}
									onRetry={() => void detailQuery.refetch()}
								/>
							</div>
						) : (
							<div className="flex flex-col gap-6 p-6">
								<section className="grid grid-cols-1 gap-3 border border-border bg-surface/50 p-4 text-xs sm:grid-cols-2">
									<div>
										<p className="text-muted-foreground">Learner</p>
										<p className="mt-0.5 font-semibold text-foreground">
											{booking.candidate?.fullName ?? "Unassigned"}
										</p>
										<p className="text-[11px] text-muted-foreground">
											{booking.candidate?.email ?? "—"}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Calibrated Mentor</p>
										<p className="mt-0.5 font-semibold text-foreground">
											{booking.mentor?.fullName ?? "—"}
										</p>
										<p className="text-[11px] text-muted-foreground">
											{booking.mentor?.email ?? "—"}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Session Window</p>
										<p className="mt-0.5 font-mono text-[11px] font-medium text-foreground">
											{formatIsoTimestampInDhaka(booking.scheduledStartAt)}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Scorecard</p>
										<p className="mt-0.5 font-medium text-foreground">
											{booking.scorecard
												? `Submitted (${booking.scorecard.overallNormalized.toFixed(1)}%)`
												: "Pending"}
										</p>
									</div>
								</section>

								{issueReports.length > 0 ? (
									<div className="flex flex-col gap-2">
										{issueReports.map((issue) => (
											<div
												key={issue.id}
												className="flex items-start gap-2.5 border-l-2 border-warning bg-warning/10 p-3.5 text-xs text-foreground"
											>
												<AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" />
												<div>
													<p className="font-semibold capitalize">
														{issue.category.replace(/_/g, " ")} ({issue.status})
													</p>
													<p className="mt-0.5 text-muted-foreground">
														{issue.description}
													</p>
												</div>
											</div>
										))}
									</div>
								) : null}

								<div className="flex items-start gap-2.5 border border-border bg-surface/40 px-3.5 py-2.5 text-xs text-muted-foreground">
									<LockIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
									<p>
										Professional interviews are unrecorded. Private speaking
										delivery feedback remains restricted to the learner.
									</p>
								</div>

								<Separator />

								{/* Verified Technical Redo Workflow */}
								<section className="flex flex-col gap-3">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Verified Technical Redo
									</h3>
									<p className="text-xs text-muted-foreground">
										Granting a verified technical redo restores the
										learner&apos;s weekly professional interview eligibility at
										no extra cost without consuming their 13-interview pass cap.
									</p>
									<Field className="gap-1.5">
										<FieldLabel htmlFor="redo-reason">
											Verification Note
										</FieldLabel>
										<Textarea
											id="redo-reason"
											rows={2}
											value={redoReason}
											onChange={(e) => setRedoReason(e.target.value)}
											className="text-xs"
										/>
									</Field>
									<Button
										type="button"
										disabled={
											status === "completed" ||
											status === "technical_failure" ||
											redoReason.trim().length < 5 ||
											redoMutation.isPending
										}
										onClick={() => redoMutation.mutate()}
									>
										<RefreshCwIcon data-icon="inline-start" />
										{redoMutation.isPending
											? "Granting Redo..."
											: "Grant Free Technical Redo"}
									</Button>
								</section>

								{/* No-Show Handling */}
								{status === "scheduled" ? (
									<>
										<Separator />
										<section className="flex flex-col gap-3">
											<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
												No-Show Handling
											</h3>
											<div className="flex flex-wrap gap-2">
												<Button
													type="button"
													variant="outline"
													disabled={noShowMutation.isPending}
													onClick={() => setNoShowParty("candidate")}
												>
													<UserXIcon data-icon="inline-start" />
													Mark Learner No-Show
												</Button>
												<Button
													type="button"
													variant="destructive"
													disabled={noShowMutation.isPending}
													onClick={() => setNoShowParty("interviewer")}
												>
													<UserXIcon data-icon="inline-start" />
													Mark Mentor No-Show
												</Button>
											</div>
										</section>
									</>
								) : null}
							</div>
						)}
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={Boolean(noShowParty)}
				onOpenChange={(open) => {
					if (!open) setNoShowParty(null);
				}}
				destructive
				title={
					noShowParty === "interviewer"
						? `Mark ${booking.mentor?.fullName ?? "Mentor"} as No-Show?`
						: `Mark ${booking.candidate?.fullName ?? "Learner"} as No-Show?`
				}
				description={
					noShowParty === "interviewer"
						? "Records a confirmed mentor no-show in the platform audit log."
						: "Records a confirmed learner absence for this scheduled weekly booking."
				}
				confirmLabel="Confirm No-Show"
				onConfirm={() => {
					if (!noShowParty) return;
					noShowMutation.mutate(noShowParty);
				}}
			/>
		</>
	);
}

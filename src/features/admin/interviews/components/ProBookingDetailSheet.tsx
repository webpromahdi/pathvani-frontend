"use client";

import {
	AlertTriangleIcon,
	LockIcon,
	RefreshCwIcon,
	UserXIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import type { AdminProInterviewRecord } from "@/features/admin/data/types";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

interface ProBookingDetailSheetProps {
	booking: AdminProInterviewRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function ProBookingDetailSheet({
	booking,
	open,
	onOpenChange,
}: ProBookingDetailSheetProps) {
	const {
		getTrackName,
		learners,
		mentors,
		markProInterviewNoShow,
		grantProInterviewRedo,
	} = useAdminStore();

	const [redoReason, setRedoReason] = useState(
		"Verified LiveKit SFU connectivity drop confirmed via heartbeat telemetry.",
	);
	const [noShowParty, setNoShowParty] = useState<"learner" | "mentor" | null>(
		null,
	);

	if (!booking) return null;

	const learner = learners.find((l) => l.id === booking.learnerId);
	const mentor = mentors.find((m) => m.id === booking.mentorId);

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
								<SheetTitle className="text-base font-bold">
									Professional Interview · {booking.id}
								</SheetTitle>
								<SheetDescription className="mt-0.5 text-xs">
									{getTrackName(booking.trackId)} · {booking.durationMinutes}{" "}
									min live session
								</SheetDescription>
							</div>
							<AdminStatusBadge status={booking.status} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-6 p-6">
							<section className="grid grid-cols-1 gap-3 border border-border bg-surface/50 p-4 text-xs sm:grid-cols-2">
								<div>
									<p className="text-muted-foreground">Learner</p>
									<p className="mt-0.5 font-semibold text-foreground">
										{booking.learnerName}
									</p>
									{learner ? (
										<p className="font-mono text-[11px] text-muted-foreground">
											Pre-Mentor: {learner.preMentorScore.toFixed(2)}/60 ·{" "}
											{learner.proInterviewsUsed}/{learner.proInterviewsCap}{" "}
											used
										</p>
									) : null}
								</div>
								<div>
									<p className="text-muted-foreground">Calibrated Mentor</p>
									<p className="mt-0.5 font-semibold text-foreground">
										{booking.mentorName}
									</p>
									{mentor ? (
										<p className="text-[11px] text-muted-foreground">
											{mentor.organization}
										</p>
									) : null}
								</div>
								<div>
									<p className="text-muted-foreground">Session Window</p>
									<p className="mt-0.5 font-medium text-foreground">
										{formatDhakaDateDayMonthYear(booking.scheduledDate)}
									</p>
									<p className="font-mono text-[11px] text-muted-foreground">
										{booking.scheduledTimeLabel} (Asia/Dhaka)
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Assessment Focus</p>
									<p className="mt-0.5 font-medium text-foreground">
										{booking.focusTopic}
									</p>
									<p className="text-[11px] text-muted-foreground">
										Scorecard:{" "}
										{booking.scorecardSubmitted ? "Submitted" : "Pending"}
									</p>
								</div>
							</section>

							{booking.notes ? (
								<div className="flex items-start gap-2.5 border-l-2 border-warning bg-warning/10 p-3.5 text-xs text-foreground">
									<AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" />
									<p>{booking.notes}</p>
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
									Granting a verified technical redo restores the learner&apos;s
									weekly professional interview eligibility at no extra cost
									without consuming their 13-interview pass cap.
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
										booking.status === "redo_granted" ||
										booking.status === "completed" ||
										!redoReason.trim()
									}
									onClick={() => {
										grantProInterviewRedo(booking.id, redoReason.trim());
										toast.success(
											`Verified technical redo granted for ${booking.learnerName}.`,
										);
									}}
								>
									<RefreshCwIcon data-icon="inline-start" />
									Grant Free Technical Redo
								</Button>
							</section>

							{/* No-Show Handling */}
							{booking.status === "scheduled" ? (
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
												onClick={() => setNoShowParty("learner")}
											>
												<UserXIcon data-icon="inline-start" />
												Mark Learner No-Show
											</Button>
											<Button
												type="button"
												variant="destructive"
												onClick={() => setNoShowParty("mentor")}
											>
												<UserXIcon data-icon="inline-start" />
												Mark Mentor No-Show
											</Button>
										</div>
									</section>
								</>
							) : null}
						</div>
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
					noShowParty === "mentor"
						? `Mark ${booking.mentorName} as No-Show?`
						: `Mark ${booking.learnerName} as No-Show?`
				}
				description={
					noShowParty === "mentor"
						? "Flags mentor reliability review and automatically makes the learner eligible for a free redo slot."
						: "Records a confirmed learner absence for this scheduled weekly booking."
				}
				confirmLabel="Confirm No-Show"
				onConfirm={() => {
					if (!noShowParty) return;
					markProInterviewNoShow(booking.id, noShowParty);
					toast.success(
						noShowParty === "mentor"
							? "Recorded mentor no-show; learner marked redo-eligible."
							: "Recorded learner no-show.",
					);
					setNoShowParty(null);
				}}
			/>
		</>
	);
}

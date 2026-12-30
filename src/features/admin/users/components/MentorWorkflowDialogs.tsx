"use client";

import { useMutation } from "@tanstack/react-query";
import {
	CheckCircle2Icon,
	MailIcon,
	ShieldCheckIcon,
	SlidersHorizontalIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminMentorListItem,
	BackendMentorScreeningStatus,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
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
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminMentorDetail,
	useAdminTracksList,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

export function AddMentorDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const tracksQuery = useAdminTracksList();
	const tracks = tracksQuery.data?.items ?? [];

	const [fullName, setFullName] = useState("");
	const [email, setEmail] = useState("");
	const [phone, setPhone] = useState("");
	const [organization, setOrganization] = useState("");
	const [weeklyCapacitySlots, setWeeklyCapacitySlots] = useState("10");
	const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (open && selectedTrackIds.length === 0 && tracks[0]) {
			setSelectedTrackIds([tracks[0].id]);
		}
	}, [open, selectedTrackIds.length, tracks]);

	const provisionMutation = useMutation({
		mutationFn: async () => {
			const res = await adminClient.provisionUser({
				fullName: fullName.trim(),
				email: email.trim().toLowerCase(),
				...(phone.trim() ? { phone: phone.trim() } : {}),
				role: "mentor",
				mentorProfile: {
					expertiseTrackIds: selectedTrackIds,
					credentialsSummary: organization.trim(),
				},
			});
			const parsedCap = Math.max(
				1,
				Math.min(40, Number(weeklyCapacitySlots) || 5),
			);
			await adminClient.upsertMentorProfile(res.user.id, {
				approvedTrackIds: selectedTrackIds,
				company: organization.trim(),
				credentials: organization.trim(),
				weeklyCapacity: parsedCap,
				isActive: true,
			});
			return res;
		},
		onSuccess: (res) => {
			toast.success(
				res.inviteEmailSent
					? `Provisioned ${res.user.fullName} and sent account-access invitation email.`
					: `Provisioned ${res.user.fullName} (email delivery pending).`,
			);
			setFullName("");
			setEmail("");
			setPhone("");
			setOrganization("");
			setError(null);
			invalidate.users();
			onOpenChange(false);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	const toggleTrack = (trackId: string) => {
		setSelectedTrackIds((prev) =>
			prev.includes(trackId)
				? prev.filter((id) => id !== trackId)
				: [...prev, trackId],
		);
	};

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!fullName.trim() || !email.includes("@") || !organization.trim()) {
			setError("Enter a valid full name, email address, and organization.");
			return;
		}
		if (selectedTrackIds.length === 0) {
			setError("Select at least one Career Track specialization.");
			return;
		}
		setError(null);
		provisionMutation.mutate();
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Add &amp; Provision Mentor</DialogTitle>
					<DialogDescription>
						Mentors do not self-register. Creating a profile emails a secure
						account-access link and starts the screening &amp; calibration
						workflow.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<FieldGroup className="gap-3.5">
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="mentor-name">Full name</FieldLabel>
								<Input
									id="mentor-name"
									placeholder="e.g. Tariqul Islam"
									value={fullName}
									onChange={(e) => setFullName(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="mentor-email">Email address</FieldLabel>
								<Input
									id="mentor-email"
									type="email"
									placeholder="mentor@company.com"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
								/>
							</Field>
						</div>

						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="mentor-org">
									Role &amp; Organization
								</FieldLabel>
								<Input
									id="mentor-org"
									placeholder="Senior Engineer, Company"
									value={organization}
									onChange={(e) => setOrganization(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="mentor-phone">Phone (Optional)</FieldLabel>
								<Input
									id="mentor-phone"
									placeholder="+880 17..."
									value={phone}
									onChange={(e) => setPhone(e.target.value)}
								/>
							</Field>
						</div>

						<Field className="max-w-xs gap-1.5">
							<FieldLabel htmlFor="mentor-cap">
								Weekly slots (10-min each)
							</FieldLabel>
							<Input
								id="mentor-cap"
								type="number"
								min={1}
								max={40}
								value={weeklyCapacitySlots}
								onChange={(e) => setWeeklyCapacitySlots(e.target.value)}
							/>
						</Field>

						<Field className="gap-2">
							<FieldLabel>Career Track specializations</FieldLabel>
							<div className="grid grid-cols-1 gap-2 border border-border bg-surface/50 p-3 sm:grid-cols-2">
								{tracks.map((track) => {
									const checkboxId = `mentor-track-${track.id}`;
									return (
										<div
											key={track.id}
											className="flex items-center gap-2 text-xs text-foreground"
										>
											<Checkbox
												id={checkboxId}
												checked={selectedTrackIds.includes(track.id)}
												onCheckedChange={() => toggleTrack(track.id)}
											/>
											<label htmlFor={checkboxId} className="cursor-pointer">
												{track.name}
											</label>
										</div>
									);
								})}
							</div>
						</Field>
					</FieldGroup>

					{error ? <FieldError>{error}</FieldError> : null}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={provisionMutation.isPending}>
							<MailIcon data-icon="inline-start" />
							{provisionMutation.isPending
								? "Provisioning..."
								: "Create & Send Invite"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function CalibrateMentorDialog({
	mentor,
	open,
	onOpenChange,
}: {
	mentor: AdminMentorListItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const tracksQuery = useAdminTracksList();
	const tracks = tracksQuery.data?.items ?? [];

	const minAgreement = 85;
	const [trackId, setTrackId] = useState("");
	const [agreement, setAgreement] = useState("92");
	const [validMonths, setValidMonths] = useState("6");
	const [note, setNote] = useState(
		"Standardized sample rubric calibration reviewed by Platform Admin.",
	);

	useEffect(() => {
		if (mentor && open) {
			const preferredTrack = mentor.approvedTrackIds[0] ?? tracks[0]?.id ?? "";
			setTrackId(preferredTrack);
		}
	}, [mentor, open, tracks]);

	const calibrateMutation = useMutation({
		mutationFn: () => {
			if (!mentor || !trackId) {
				throw new Error("Select a Career Track for calibration.");
			}
			const parsedAgreement = Number(agreement) || 0;
			const passed = parsedAgreement >= minAgreement;
			const level: 1 | 2 | 3 | 4 =
				parsedAgreement >= 90
					? 4
					: parsedAgreement >= 75
						? 3
						: parsedAgreement >= 50
							? 2
							: 1;
			return adminClient.recordMentorCalibration(mentor.user.id, {
				careerTrackId: trackId,
				isCalibrated: passed,
				validityMonths: Number(validMonths) || 6,
				criteriaScores: [
					{
						key: "rubric_alignment",
						label: "Scoring Guide Alignment",
						level,
						note: `Observed agreement: ${parsedAgreement}%`,
					},
				],
				assessmentNote: `${note.trim()} (Agreement: ${parsedAgreement}%)`,
			});
		},
		onSuccess: () => {
			const parsedAgreement = Number(agreement) || 0;
			const passed = parsedAgreement >= minAgreement;
			toast.success(
				passed
					? `${mentor?.user.fullName} is now calibrated and eligible to submit qualifying scorecards.`
					: `Recorded calibration attempt (${parsedAgreement}%) for ${mentor?.user.fullName}.`,
			);
			invalidate.users();
			invalidate.overview();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!mentor) return null;

	const parsedAgreement = Number(agreement) || 0;
	const willPass = parsedAgreement >= minAgreement;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{mentor.calibrationStatus === "recalibration_required" ||
						mentor.calibrationStatus === "expired"
							? "Recalibrate Mentor"
							: "Record Mentor Calibration"}
					</DialogTitle>
					<DialogDescription>
						Record standardized sample interview agreement for{" "}
						<span className="font-medium text-foreground">
							{mentor.user.fullName}
						</span>
						. Minimum passing threshold is {minAgreement}%.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-4">
					<Field className="gap-1.5">
						<FieldLabel htmlFor="cal-track">Career Track</FieldLabel>
						<Select value={trackId} onValueChange={setTrackId}>
							<SelectTrigger id="cal-track" className="h-9 w-full text-xs">
								<SelectValue placeholder="Select track" />
							</SelectTrigger>
							<SelectContent position="popper">
								{tracks.map((t) => (
									<SelectItem key={t.id} value={t.id}>
										{t.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</Field>

					<Field className="gap-1.5">
						<FieldLabel htmlFor="cal-agreement">
							Rubric agreement score (%)
						</FieldLabel>
						<Input
							id="cal-agreement"
							type="number"
							min={0}
							max={100}
							value={agreement}
							onChange={(e) => setAgreement(e.target.value)}
						/>
					</Field>

					<Field className="gap-1.5">
						<FieldLabel htmlFor="cal-validity">Validity period</FieldLabel>
						<Select value={validMonths} onValueChange={setValidMonths}>
							<SelectTrigger id="cal-validity" className="h-9 w-full text-xs">
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectItem value="3">3 months</SelectItem>
								<SelectItem value="6">6 months (Standard)</SelectItem>
								<SelectItem value="12">12 months</SelectItem>
							</SelectContent>
						</Select>
					</Field>

					<Field className="gap-1.5">
						<FieldLabel htmlFor="cal-note">Assessment Note</FieldLabel>
						<Input
							id="cal-note"
							value={note}
							onChange={(e) => setNote(e.target.value)}
							className="text-xs"
						/>
					</Field>

					<div className="border border-border bg-surface/60 p-3 text-xs">
						<span className="text-muted-foreground">Outcome preview: </span>
						<span
							className={
								willPass
									? "font-semibold text-success"
									: "font-semibold text-destructive"
							}
						>
							{willPass
								? `Passes calibration (valid ${validMonths} months)`
								: `Below ${minAgreement}% threshold — recalibration required`}
						</span>
					</div>
				</div>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={
							!trackId || note.trim().length < 5 || calibrateMutation.isPending
						}
						onClick={() => calibrateMutation.mutate()}
					>
						<ShieldCheckIcon data-icon="inline-start" />
						{calibrateMutation.isPending ? "Saving..." : "Save Calibration"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

const SCREENING_STEPS: {
	status: BackendMentorScreeningStatus;
	label: string;
}[] = [
	{ status: "pending", label: "Application Received" },
	{ status: "in_review", label: "Screening & Trial Review" },
	{ status: "approved", label: "Approved Mentor" },
];

export function MentorDetailSheet({
	mentor,
	open,
	onOpenChange,
	onOpenCalibrate,
}: {
	mentor: AdminMentorListItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onOpenCalibrate: (mentor: AdminMentorListItem) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const tracksQuery = useAdminTracksList();
	const detailQuery = useAdminMentorDetail(
		open && mentor ? mentor.user.id : null,
	);

	const tracks = tracksQuery.data?.items ?? [];
	const getTrackName = (id: string) =>
		tracks.find((t) => t.id === id)?.name ?? "Track";

	const screeningMutation = useMutation({
		mutationFn: ({
			userId,
			status,
		}: {
			userId: string;
			status: BackendMentorScreeningStatus;
		}) =>
			adminClient.updateMentorScreening(userId, {
				screeningStatus: status,
				note: `Screening stage updated to ${status} by Platform Admin.`,
			}),
		onSuccess: (_data, vars) => {
			toast.success(`Screening status updated to ${vars.status}.`);
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const resendMutation = useMutation({
		mutationFn: (userId: string) => adminClient.resendUserInvite(userId),
		onSuccess: (res) => {
			toast.success(
				res.inviteEmailSent
					? "Account-access invitation resent."
					: "Invitation token regenerated.",
			);
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const toggleStatusMutation = useMutation({
		mutationFn: ({
			userId,
			nextStatus,
		}: {
			userId: string;
			nextStatus: "active" | "suspended";
		}) =>
			adminClient.updateUserStatus(userId, {
				status: nextStatus,
				reason:
					nextStatus === "suspended"
						? "Mentor suspended by Platform Admin."
						: "Mentor reactivated by Platform Admin.",
			}),
		onSuccess: (_data, vars) => {
			toast.success(
				vars.nextStatus === "suspended"
					? "Mentor account suspended."
					: "Mentor account reactivated.",
			);
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!mentor) return null;

	const detail = detailQuery.data;
	const screeningStatus = detail?.screeningStatus ?? mentor.screeningStatus;
	const calibrationStatus =
		detail?.calibrationStatus ?? mentor.calibrationStatus;
	const latestCalibration = detail?.calibrations[0] ?? null;

	const currentStepIdx = SCREENING_STEPS.findIndex(
		(s) => s.status === screeningStatus,
	);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b border-border px-6 py-5 pr-12">
					<div className="flex items-center gap-3.5">
						<InitialsAvatar name={mentor.user.fullName} size="md" />
						<div className="min-w-0 flex-1">
							<SheetTitle className="truncate text-base font-bold">
								{mentor.user.fullName}
							</SheetTitle>
							<SheetDescription className="truncate text-xs">
								{mentor.company ??
									mentor.user.mentorProfile?.credentialsSummary ??
									mentor.user.email}
							</SheetDescription>
						</div>
						<AdminStatusBadge status={mentor.user.status} />
					</div>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					{detailQuery.isLoading ? (
						<LoadingState className="py-10" label="Loading mentor profile..." />
					) : detailQuery.isError ? (
						<div className="p-6">
							<ErrorState
								title="Failed to load mentor details"
								description={getErrorMessage(detailQuery.error)}
								onRetry={() => void detailQuery.refetch()}
							/>
						</div>
					) : (
						<div className="flex flex-col gap-6 p-6">
							<section className="flex flex-col gap-2.5">
								<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
									Specializations &amp; Capacity
								</h3>
								<div className="flex flex-wrap gap-1.5">
									{mentor.approvedTrackIds.length > 0 ? (
										mentor.approvedTrackIds.map((id) => (
											<Badge key={id} variant="secondary">
												{getTrackName(id)}
											</Badge>
										))
									) : (
										<span className="text-xs text-muted-foreground">
											No tracks assigned yet
										</span>
									)}
								</div>
								<div className="grid grid-cols-3 gap-3 border border-border bg-surface/50 p-3.5 text-xs">
									<div>
										<p className="text-muted-foreground">Weekly Slots</p>
										<p className="mt-0.5 font-mono font-semibold text-foreground">
											{mentor.metrics.upcomingScheduledCount} /{" "}
											{mentor.weeklyCapacity}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Completed</p>
										<p className="mt-0.5 font-mono font-semibold text-foreground">
											{mentor.metrics.completedInterviewsCount}
										</p>
									</div>
									<div>
										<p className="text-muted-foreground">Open Slots</p>
										<p className="mt-0.5 font-mono text-foreground">
											{mentor.metrics.upcomingOpenSlotsCount}
										</p>
									</div>
								</div>
							</section>

							{/* Screening Pipeline */}
							<section className="flex flex-col gap-3">
								<div className="flex items-center justify-between">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Screening &amp; Verification
									</h3>
									<AdminStatusBadge status={screeningStatus} />
								</div>
								<ol className="flex flex-col gap-2 border border-border bg-card p-4">
									{SCREENING_STEPS.map((step, index) => {
										const done =
											screeningStatus !== "rejected" && currentStepIdx >= index;
										return (
											<li
												key={step.status}
												className="flex items-center justify-between gap-2 text-xs"
											>
												<span
													className={
														done
															? "flex items-center gap-2 font-medium text-foreground"
															: "flex items-center gap-2 text-muted-foreground"
													}
												>
													<CheckCircle2Icon
														className={
															done
																? "size-3.5 text-success"
																: "size-3.5 text-muted-foreground/40"
														}
													/>
													{step.label}
												</span>
												{screeningStatus !== step.status ? (
													<Button
														type="button"
														variant="ghost"
														size="xs"
														disabled={screeningMutation.isPending}
														onClick={() =>
															screeningMutation.mutate({
																userId: mentor.user.id,
																status: step.status,
															})
														}
													>
														Set
													</Button>
												) : null}
											</li>
										);
									})}
								</ol>
							</section>

							{/* Calibration Status */}
							<section className="flex flex-col gap-3">
								<div className="flex items-center justify-between">
									<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
										Calibration Validity
									</h3>
									<AdminStatusBadge status={calibrationStatus} />
								</div>
								<div className="flex flex-col gap-2 border border-border bg-surface/50 p-4 text-xs">
									<div className="flex justify-between">
										<span className="text-muted-foreground">
											Latest Calibration Score
										</span>
										<span className="font-mono font-semibold text-foreground">
											{latestCalibration
												? `${Number(latestCalibration.overallNormalized).toFixed(0)}%`
												: "Not calibrated yet"}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-muted-foreground">Valid until</span>
										<span className="font-mono text-foreground">
											{mentor.calibrationExpiresAt
												? formatDhakaDateDayMonthYear(
														mentor.calibrationExpiresAt.slice(0, 10),
													)
												: "—"}
										</span>
									</div>
									<p className="mt-1 text-[11px] text-muted-foreground">
										Only mentors with valid calibration can submit qualifying
										scorecards toward learner Readiness Scores.
									</p>
								</div>
								<Button
									type="button"
									variant="default"
									onClick={() => onOpenCalibrate(mentor)}
								>
									<SlidersHorizontalIcon data-icon="inline-start" />
									{calibrationStatus === "recalibration_required" ||
									calibrationStatus === "expired"
										? "Run Recalibration"
										: "Record Calibration Assessment"}
								</Button>
							</section>

							<Separator />

							<div className="flex flex-wrap gap-2">
								{mentor.user.status === "pending_invite" ? (
									<Button
										type="button"
										variant="outline"
										disabled={resendMutation.isPending}
										onClick={() => resendMutation.mutate(mentor.user.id)}
									>
										<MailIcon data-icon="inline-start" />
										{resendMutation.isPending
											? "Sending..."
											: "Resend Email Invite"}
									</Button>
								) : null}
								{mentor.user.status !== "pending_invite" ? (
									<Button
										type="button"
										variant={
											mentor.user.status === "suspended"
												? "default"
												: "destructive"
										}
										disabled={toggleStatusMutation.isPending}
										onClick={() =>
											toggleStatusMutation.mutate({
												userId: mentor.user.id,
												nextStatus:
													mentor.user.status === "suspended"
														? "active"
														: "suspended",
											})
										}
									>
										{mentor.user.status === "suspended"
											? "Reactivate Mentor"
											: "Suspend Mentor"}
									</Button>
								) : null}
							</div>
						</div>
					)}
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}

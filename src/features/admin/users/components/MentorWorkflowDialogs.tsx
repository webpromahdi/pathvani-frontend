"use client";

import {
	CheckCircle2Icon,
	MailIcon,
	ShieldCheckIcon,
	SlidersHorizontalIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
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
import type {
	AdminMentorRecord,
	MentorScreeningStatus,
} from "@/features/admin/data/types";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

export function AddMentorDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { tracks, addMentor } = useAdminStore();
	const [fullName, setFullName] = useState("");
	const [email, setEmail] = useState("");
	const [phone, setPhone] = useState("+880 17");
	const [organization, setOrganization] = useState("");
	const [experienceYears, setExperienceYears] = useState("6");
	const [weeklyCapacitySlots, setWeeklyCapacitySlots] = useState("10");
	const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([
		"trk-frontend",
	]);
	const [error, setError] = useState<string | null>(null);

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
		const mentor = addMentor({
			fullName,
			email,
			phone,
			organization,
			experienceYears: Math.max(1, Number(experienceYears) || 5),
			weeklyCapacitySlots: Math.max(2, Number(weeklyCapacitySlots) || 8),
			specializationTrackIds: selectedTrackIds,
		});
		toast.success(
			`Provisioned ${mentor.fullName} and sent account-access invitation email.`,
		);
		setFullName("");
		setEmail("");
		setOrganization("");
		setError(null);
		onOpenChange(false);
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
								<FieldLabel htmlFor="mentor-phone">Phone</FieldLabel>
								<Input
									id="mentor-phone"
									value={phone}
									onChange={(e) => setPhone(e.target.value)}
								/>
							</Field>
						</div>

						<div className="grid grid-cols-2 gap-3">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="mentor-exp">Experience (years)</FieldLabel>
								<Input
									id="mentor-exp"
									type="number"
									min={1}
									max={40}
									value={experienceYears}
									onChange={(e) => setExperienceYears(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="mentor-cap">
									Weekly slots (10-min each)
								</FieldLabel>
								<Input
									id="mentor-cap"
									type="number"
									min={2}
									max={40}
									value={weeklyCapacitySlots}
									onChange={(e) => setWeeklyCapacitySlots(e.target.value)}
								/>
							</Field>
						</div>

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
						<Button type="submit">
							<MailIcon data-icon="inline-start" />
							Create &amp; Send Invite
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
	mentor: AdminMentorRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { calibrateMentor, scoringVersions } = useAdminStore();
	const activeConfig = scoringVersions.find((v) => v.isActive);
	const minAgreement = activeConfig?.mentorCalibrationMinAgreement ?? 85;
	const defaultMonths = activeConfig?.mentorCalibrationValidityMonths ?? 6;

	const [agreement, setAgreement] = useState("92");
	const [validMonths, setValidMonths] = useState(String(defaultMonths));

	if (!mentor) return null;

	const parsedAgreement = Number(agreement) || 0;
	const willPass = parsedAgreement >= minAgreement;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{mentor.calibrationStatus === "recalibration_required"
							? "Recalibrate Mentor"
							: "Record Mentor Calibration"}
					</DialogTitle>
					<DialogDescription>
						Record standardized sample interview agreement for{" "}
						<span className="font-medium text-foreground">
							{mentor.fullName}
						</span>
						. Minimum passing threshold is {minAgreement}%.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-4">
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
								: `Below ${minAgreement}% threshold — recalibration still required`}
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
						onClick={() => {
							calibrateMentor(
								mentor.id,
								parsedAgreement,
								Number(validMonths) || 6,
							);
							toast.success(
								willPass
									? `${mentor.fullName} is now calibrated and eligible to submit qualifying scorecards.`
									: `Recorded calibration attempt (${parsedAgreement}%) for ${mentor.fullName}.`,
							);
							onOpenChange(false);
						}}
					>
						<ShieldCheckIcon data-icon="inline-start" />
						Save Calibration
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

const SCREENING_STEPS: { status: MentorScreeningStatus; label: string }[] = [
	{ status: "applied", label: "Application Received" },
	{ status: "identity_verified", label: "Identity & Credentials Verified" },
	{ status: "trial_pending", label: "Trial Mock Interview & Rubric Review" },
	{ status: "approved", label: "Approved Mentor" },
];

export function MentorDetailSheet({
	mentor,
	open,
	onOpenChange,
	onOpenCalibrate,
}: {
	mentor: AdminMentorRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onOpenCalibrate: (mentor: AdminMentorRecord) => void;
}) {
	const {
		getTrackName,
		updateMentorScreening,
		sendMentorInvite,
		toggleMentorAccountStatus,
	} = useAdminStore();

	if (!mentor) return null;

	const currentStepIdx = SCREENING_STEPS.findIndex(
		(s) => s.status === mentor.screeningStatus,
	);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b border-border px-6 py-5 pr-12">
					<div className="flex items-center gap-3.5">
						<InitialsAvatar name={mentor.fullName} size="md" />
						<div className="min-w-0 flex-1">
							<SheetTitle className="truncate text-base font-bold">
								{mentor.fullName}
							</SheetTitle>
							<SheetDescription className="truncate text-xs">
								{mentor.organization} · {mentor.experienceYears} yrs exp
							</SheetDescription>
						</div>
						<AdminStatusBadge status={mentor.accountStatus} />
					</div>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						<section className="flex flex-col gap-2.5">
							<h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
								Specializations &amp; Capacity
							</h3>
							<div className="flex flex-wrap gap-1.5">
								{mentor.specializationTrackIds.map((id) => (
									<Badge key={id} variant="secondary">
										{getTrackName(id)}
									</Badge>
								))}
							</div>
							<div className="grid grid-cols-3 gap-3 border border-border bg-surface/50 p-3.5 text-xs">
								<div>
									<p className="text-muted-foreground">Weekly Slots</p>
									<p className="mt-0.5 font-mono font-semibold text-foreground">
										{mentor.weeklyBookedSlots} / {mentor.weeklyCapacitySlots}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Completed (Mo)</p>
									<p className="mt-0.5 font-mono font-semibold text-foreground">
										{mentor.completedInterviewsThisMonth}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">Invite Sent</p>
									<p className="mt-0.5 font-mono text-foreground">
										{mentor.inviteSentAt
											? formatDhakaDateDayMonthYear(mentor.inviteSentAt)
											: "Not sent"}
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
								<AdminStatusBadge status={mentor.screeningStatus} />
							</div>
							<ol className="flex flex-col gap-2 border border-border bg-card p-4">
								{SCREENING_STEPS.map((step, index) => {
									const done =
										mentor.screeningStatus !== "rejected" &&
										currentStepIdx >= index;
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
											{mentor.screeningStatus !== step.status ? (
												<Button
													type="button"
													variant="ghost"
													size="xs"
													onClick={() => {
														updateMentorScreening(mentor.id, step.status);
														toast.success(
															`Screening status set to ${step.label}.`,
														);
													}}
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
								<AdminStatusBadge status={mentor.calibrationStatus} />
							</div>
							<div className="flex flex-col gap-2 border border-border bg-surface/50 p-4 text-xs">
								<div className="flex justify-between">
									<span className="text-muted-foreground">
										Rubric agreement score
									</span>
									<span className="font-mono font-semibold text-foreground">
										{mentor.calibrationAgreementPercent !== null
											? `${mentor.calibrationAgreementPercent}%`
											: "Not calibrated yet"}
									</span>
								</div>
								<div className="flex justify-between">
									<span className="text-muted-foreground">Valid until</span>
									<span className="font-mono text-foreground">
										{mentor.calibrationValidUntil
											? formatDhakaDateDayMonthYear(
													mentor.calibrationValidUntil,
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
								{mentor.calibrationStatus === "recalibration_required"
									? "Run Recalibration"
									: "Record Calibration Assessment"}
							</Button>
						</section>

						<Separator />

						<div className="flex flex-wrap gap-2">
							<Button
								type="button"
								variant="outline"
								onClick={() => {
									sendMentorInvite(mentor.id);
									toast.success(
										`Account-access invitation sent to ${mentor.email}.`,
									);
								}}
							>
								<MailIcon data-icon="inline-start" />
								Resend Email Invite
							</Button>
							<Button
								type="button"
								variant={
									mentor.accountStatus === "suspended"
										? "default"
										: "destructive"
								}
								onClick={() => {
									toggleMentorAccountStatus(mentor.id);
									toast.success(
										mentor.accountStatus === "suspended"
											? `${mentor.fullName} activated.`
											: `${mentor.fullName} suspended.`,
									);
								}}
							>
								{mentor.accountStatus === "suspended"
									? "Reactivate Mentor"
									: "Suspend Mentor"}
							</Button>
						</div>
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}

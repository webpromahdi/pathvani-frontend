"use client";

import { SaveIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import { useAdminStore } from "@/features/admin/store/admin-store";

export default function PreparationRulesTab() {
	const { preparationRules, savePreparationRules } = useAdminStore();

	const [selfRest, setSelfRest] = useState(
		String(preparationRules.selfRestDaysPerWeek),
	);
	const [examDays, setExamDays] = useState(
		String(preparationRules.examPauseDaysPerPass),
	);
	const [holidayDays, setHolidayDays] = useState(
		String(preparationRules.holidayPauseDaysPerPass),
	);
	const [approvalThreshold, setApprovalThreshold] = useState(
		String(preparationRules.adminApprovalThresholdConsecutiveDays),
	);
	const [proMaxMin, setProMaxMin] = useState(
		String(preparationRules.proInterviewMaxMinutes),
	);
	const [proPerWeek, setProPerWeek] = useState(
		String(preparationRules.proInterviewsPerWeekLimit),
	);
	const [proPerPass, setProPerPass] = useState(
		String(preparationRules.proInterviewsPerPassCap),
	);
	const [peerSeats, setPeerSeats] = useState(
		String(preparationRules.peerRoomMaxSeats),
	);
	const [samePartnerMax, setSamePartnerMax] = useState(
		String(preparationRules.peerSamePartnerMaxInFourWeeks),
	);
	const [graceDays, setGraceDays] = useState(
		String(preparationRules.freshnessGraceDays),
	);
	const [decayPercent, setDecayPercent] = useState(
		String(preparationRules.freshnessDailyDecayPercent),
	);
	const [floorPercent, setFloorPercent] = useState(
		String(preparationRules.freshnessFloorPercent),
	);
	const [consistencyDays, setConsistencyDays] = useState(
		String(preparationRules.consistencyRollingDays),
	);
	const [dailyMinMinutes, setDailyMinMinutes] = useState(
		String(preparationRules.dailyActiveMinMinutes),
	);
	const [dailyXpCap, setDailyXpCap] = useState(
		String(preparationRules.dailyXpCap),
	);

	const [confirmOpen, setConfirmOpen] = useState(false);

	const isDirty =
		Number(selfRest) !== preparationRules.selfRestDaysPerWeek ||
		Number(examDays) !== preparationRules.examPauseDaysPerPass ||
		Number(holidayDays) !== preparationRules.holidayPauseDaysPerPass ||
		Number(approvalThreshold) !==
			preparationRules.adminApprovalThresholdConsecutiveDays ||
		Number(proMaxMin) !== preparationRules.proInterviewMaxMinutes ||
		Number(proPerWeek) !== preparationRules.proInterviewsPerWeekLimit ||
		Number(proPerPass) !== preparationRules.proInterviewsPerPassCap ||
		Number(peerSeats) !== preparationRules.peerRoomMaxSeats ||
		Number(samePartnerMax) !== preparationRules.peerSamePartnerMaxInFourWeeks ||
		Number(graceDays) !== preparationRules.freshnessGraceDays ||
		Number(decayPercent) !== preparationRules.freshnessDailyDecayPercent ||
		Number(floorPercent) !== preparationRules.freshnessFloorPercent ||
		Number(consistencyDays) !== preparationRules.consistencyRollingDays ||
		Number(dailyMinMinutes) !== preparationRules.dailyActiveMinMinutes ||
		Number(dailyXpCap) !== preparationRules.dailyXpCap;

	const handleCancel = () => {
		setSelfRest(String(preparationRules.selfRestDaysPerWeek));
		setExamDays(String(preparationRules.examPauseDaysPerPass));
		setHolidayDays(String(preparationRules.holidayPauseDaysPerPass));
		setApprovalThreshold(
			String(preparationRules.adminApprovalThresholdConsecutiveDays),
		);
		setProMaxMin(String(preparationRules.proInterviewMaxMinutes));
		setProPerWeek(String(preparationRules.proInterviewsPerWeekLimit));
		setProPerPass(String(preparationRules.proInterviewsPerPassCap));
		setPeerSeats(String(preparationRules.peerRoomMaxSeats));
		setSamePartnerMax(String(preparationRules.peerSamePartnerMaxInFourWeeks));
		setGraceDays(String(preparationRules.freshnessGraceDays));
		setDecayPercent(String(preparationRules.freshnessDailyDecayPercent));
		setFloorPercent(String(preparationRules.freshnessFloorPercent));
		setConsistencyDays(String(preparationRules.consistencyRollingDays));
		setDailyMinMinutes(String(preparationRules.dailyActiveMinMinutes));
		setDailyXpCap(String(preparationRules.dailyXpCap));
	};

	return (
		<div className="flex flex-col gap-6">
			{/* Pause Limits */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<div className="flex items-center gap-2">
						<h2 className="text-sm font-bold text-foreground">Pause Limits</h2>
						<Badge variant="outline" className="font-mono">
							{preparationRules.version}
						</Badge>
					</div>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Self-declared rest, exam, and holiday allowances. Approved pauses
						suspend freshness decay and Consistency without extending 3-Month
						Pass expiry.
					</p>
				</div>
				<div className="lg:col-span-8">
					<FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="pr-rest">Self-Rest Days / Week</FieldLabel>
							<Input
								id="pr-rest"
								type="number"
								min={0}
								max={4}
								value={selfRest}
								onChange={(e) => setSelfRest(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="pr-exam">Exam Pause Days / Pass</FieldLabel>
							<Input
								id="pr-exam"
								type="number"
								min={0}
								max={30}
								value={examDays}
								onChange={(e) => setExamDays(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="pr-holiday">
								Holiday Pause Days / Pass
							</FieldLabel>
							<Input
								id="pr-holiday"
								type="number"
								min={0}
								max={21}
								value={holidayDays}
								onChange={(e) => setHolidayDays(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="pr-approval">
								Admin Approval Required After (Consecutive Days)
							</FieldLabel>
							<Input
								id="pr-approval"
								type="number"
								min={1}
								max={14}
								value={approvalThreshold}
								onChange={(e) => setApprovalThreshold(e.target.value)}
							/>
						</Field>
					</FieldGroup>
				</div>
			</section>

			{/* Interview Duration & Weekly Limits */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<h2 className="text-sm font-bold text-foreground">
						Interview Duration &amp; Limits
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Enforces weekly Asia/Dhaka Monday–Sunday booking cadence and
						anti-collusion peer pairing constraints.
					</p>
				</div>
				<div className="lg:col-span-8">
					<FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="int-dur">Pro Duration (Min)</FieldLabel>
							<Input
								id="int-dur"
								type="number"
								min={5}
								max={30}
								value={proMaxMin}
								onChange={(e) => setProMaxMin(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="int-week">Pro Max / Week</FieldLabel>
							<Input
								id="int-week"
								type="number"
								min={1}
								max={3}
								value={proPerWeek}
								onChange={(e) => setProPerWeek(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="int-cap">Pro Max / 3-Month Pass</FieldLabel>
							<Input
								id="int-cap"
								type="number"
								min={1}
								max={20}
								value={proPerPass}
								onChange={(e) => setProPerPass(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="int-seats">
								Peer Squad Room Max Seats
							</FieldLabel>
							<Input
								id="int-seats"
								type="number"
								min={2}
								max={12}
								value={peerSeats}
								onChange={(e) => setPeerSeats(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5 sm:col-span-2">
							<FieldLabel htmlFor="int-partner">
								Max Scored Peer Interviews w/ Same Partner (4 Weeks)
							</FieldLabel>
							<Input
								id="int-partner"
								type="number"
								min={1}
								max={5}
								value={samePartnerMax}
								onChange={(e) => setSamePartnerMax(e.target.value)}
							/>
						</Field>
					</FieldGroup>
				</div>
			</section>

			{/* Skill Freshness & Consistency */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<h2 className="text-sm font-bold text-foreground">
						Skill Freshness &amp; Preparation Rules
					</h2>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Decay grace window, floor limit, rolling Consistency period, and
						daily XP anti-farming cap.
					</p>
				</div>
				<div className="lg:col-span-8">
					<FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="fr-grace">Freshness Grace (Days)</FieldLabel>
							<Input
								id="fr-grace"
								type="number"
								min={7}
								max={60}
								value={graceDays}
								onChange={(e) => setGraceDays(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="fr-decay">Daily Decay (%)</FieldLabel>
							<Input
								id="fr-decay"
								type="number"
								min={0}
								max={5}
								step={0.5}
								value={decayPercent}
								onChange={(e) => setDecayPercent(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="fr-floor">Freshness Floor (%)</FieldLabel>
							<Input
								id="fr-floor"
								type="number"
								min={50}
								max={95}
								value={floorPercent}
								onChange={(e) => setFloorPercent(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="con-window">
								Consistency Window (Days)
							</FieldLabel>
							<Input
								id="con-window"
								type="number"
								min={14}
								max={60}
								value={consistencyDays}
								onChange={(e) => setConsistencyDays(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="con-mins">
								Active Day Min (Minutes)
							</FieldLabel>
							<Input
								id="con-mins"
								type="number"
								min={5}
								max={60}
								value={dailyMinMinutes}
								onChange={(e) => setDailyMinMinutes(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="xp-cap">Daily XP Cap (Dhaka Day)</FieldLabel>
							<Input
								id="xp-cap"
								type="number"
								min={50}
								max={1000}
								step={50}
								value={dailyXpCap}
								onChange={(e) => setDailyXpCap(e.target.value)}
							/>
							<FieldDescription className="text-[11px]">
								Default: 300 XP/day
							</FieldDescription>
						</Field>
					</FieldGroup>
				</div>
			</section>

			<div className="flex justify-end gap-2">
				<Button
					type="button"
					variant="outline"
					disabled={!isDirty}
					onClick={handleCancel}
				>
					Cancel
				</Button>
				<Button
					type="button"
					disabled={!isDirty}
					onClick={() => setConfirmOpen(true)}
				>
					<SaveIcon data-icon="inline-start" />
					Save Preparation Rules
				</Button>
			</div>

			<AdminConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title="Save updated Preparation Rules?"
				description="Updates platform-wide pause allowances, interview limits, and freshness decay configuration for new evaluations while preserving prior rule versions."
				confirmLabel="Save & Version Rules"
				onConfirm={() => {
					savePreparationRules(
						{
							selfRestDaysPerWeek: Number(selfRest) || 2,
							examPauseDaysPerPass: Number(examDays) || 14,
							holidayPauseDaysPerPass: Number(holidayDays) || 7,
							adminApprovalThresholdConsecutiveDays:
								Number(approvalThreshold) || 7,
							proInterviewMaxMinutes: Number(proMaxMin) || 10,
							proInterviewsPerWeekLimit: Number(proPerWeek) || 1,
							proInterviewsPerPassCap: Number(proPerPass) || 13,
							peerRoomMaxSeats: Number(peerSeats) || 6,
							peerSamePartnerMaxInFourWeeks: Number(samePartnerMax) || 2,
							freshnessGraceDays: Number(graceDays) || 21,
							freshnessDailyDecayPercent: Number(decayPercent) || 1,
							freshnessFloorPercent: Number(floorPercent) || 80,
							consistencyRollingDays: Number(consistencyDays) || 28,
							dailyActiveMinMinutes: Number(dailyMinMinutes) || 10,
							dailyXpCap: Number(dailyXpCap) || 300,
						},
						"Updated platform preparation rules from Admin Settings.",
					);
					toast.success("Saved new versioned Preparation Rules.");
				}}
			/>
		</div>
	);
}

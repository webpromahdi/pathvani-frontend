"use client";

import {
	AlertTriangleIcon,
	BadgeCheckIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ChevronUpIcon,
	ClipboardCheckIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import { SCORING_LEVEL_LABELS } from "../../lib/schedule-utils";
import { useMentorStore } from "../../store/MentorStoreContext";
import {
	type CalibrationStatus,
	type SampleCalibrationAssessment,
	SCORING_LEVELS,
	type ScoringLevel,
} from "../../types";

interface ProfileVerificationSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Optional display name from active session account. */
	accountName?: string;
}

export default function ProfileVerificationSheet({
	open,
	onOpenChange,
	accountName,
}: ProfileVerificationSheetProps) {
	const { profile, setSimulatedCalibrationStatus, submitSampleCalibration } =
		useMentorStore();

	const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
	const [sampleRatings, setSampleRatings] = useState<
		Record<string, Record<string, ScoringLevel>>
	>({});

	const resolvedName = accountName?.trim() || profile.displayName;
	const needsRecalibration =
		profile.calibrationStatus === "recalibration_required";
	const expiringSoon = profile.calibrationStatus === "expiring_soon";

	const handleSelectRating = (
		sampleId: string,
		criterionId: string,
		level: ScoringLevel,
	) => {
		setSampleRatings((prev) => ({
			...prev,
			[sampleId]: {
				...(prev[sampleId] ?? {}),
				[criterionId]: level,
			},
		}));
	};

	const handleSubmitSample = (sample: SampleCalibrationAssessment) => {
		const ratings = sampleRatings[sample.id] ?? {};
		const missing = sample.criteria.filter((c) => !ratings[c.id]);
		if (missing.length > 0) {
			toast.error(
				`Rate all ${sample.criteria.length} criteria before submitting this sample assessment.`,
			);
			return;
		}
		const result = submitSampleCalibration(sample.id, ratings);
		if (result.passed) {
			toast.success(
				`Calibration sample passed (${result.agreementPercent}% agreement). Qualifying Scorecard submission is active.`,
			);
		} else {
			toast.warning(
				`Agreement was ${result.agreementPercent}% (threshold ${profile.calibrationThresholdPercent}%). Review the Scoring Guide and reassess to restore calibration.`,
			);
		}
		setActiveSampleId(null);
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-xl"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-bold tracking-tight">
						Profile &amp; Verification
					</SheetTitle>
					<SheetDescription>
						Mentor screening credentials, approved Career Tracks, calibration
						status, and assigned sample assessments.
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{/* Mentor Identity Card */}
						<section className="flex items-start gap-4 border bg-surface p-4">
							<InitialsAvatar name={resolvedName} size="md" />
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-center gap-2">
									<p className="text-sm font-bold text-foreground">
										{resolvedName}
									</p>
									<Badge
										variant="secondary"
										className="gap-1 bg-success/15 text-xs font-medium text-success"
									>
										<BadgeCheckIcon className="size-3.5" aria-hidden="true" />
										Verified Mentor
									</Badge>
								</div>
								<p className="mt-0.5 text-xs text-muted-foreground">
									{profile.headline} · {profile.organization}
								</p>
								<div className="mt-3 flex flex-wrap gap-1.5">
									{profile.approvedTracks.map((track) => (
										<Badge
											key={track.id}
											variant="secondary"
											className="bg-secondary text-xs font-medium text-primary"
										>
											{track.name}
										</Badge>
									))}
								</div>
							</div>
						</section>

						{/* Calibration Status Section */}
						<section className="flex flex-col gap-3">
							<div className="flex items-center justify-between gap-2">
								<h3 className="text-sm font-semibold text-foreground">
									Calibration status
								</h3>
								<Badge
									variant="secondary"
									className={cn(
										"text-xs font-medium",
										needsRecalibration
											? "bg-destructive/15 text-destructive"
											: expiringSoon
												? "bg-warning/15 text-warning"
												: "bg-success/15 text-success",
									)}
								>
									{needsRecalibration
										? "Recalibration required"
										: expiringSoon
											? "Expiring soon"
											: "Calibrated"}
								</Badge>
							</div>

							<div
								className={cn(
									"border p-4",
									needsRecalibration
										? "border-destructive/35 bg-destructive/5"
										: expiringSoon
											? "border-warning/35 bg-warning/5"
											: "bg-card",
								)}
							>
								<div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
									<div>
										<p className="text-xs text-muted-foreground">
											Agreement score
										</p>
										<p className="mt-1 text-lg font-bold tabular-nums text-foreground">
											{profile.calibrationAgreementPercent}%
										</p>
									</div>
									<div>
										<p className="text-xs text-muted-foreground">Threshold</p>
										<p className="mt-1 text-lg font-bold tabular-nums text-foreground">
											{profile.calibrationThresholdPercent}%
										</p>
									</div>
									<div className="col-span-2 sm:col-span-1">
										<p className="text-xs text-muted-foreground">Valid until</p>
										<p className="mt-1 text-sm font-semibold text-foreground">
											{formatDhakaDateDayMonthYear(
												profile.calibrationValidUntil,
											)}
										</p>
									</div>
								</div>

								<p className="mt-3 text-xs leading-relaxed text-muted-foreground">
									{needsRecalibration
										? "Qualifying Scorecard submissions are paused until you reach at least 85% agreement on an assigned sample assessment below."
										: "Only mentors with current verification and valid calibration can submit Scorecards that count toward professional verification."}
								</p>

								{/* Local prototype calibration simulation control */}
								<div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
									<span className="font-mono text-[11px] text-muted-foreground uppercase">
										Demo calibration state
									</span>
									<Select
										value={profile.calibrationStatus}
										onValueChange={(value) => {
											setSimulatedCalibrationStatus(value as CalibrationStatus);
											toast.info(
												value === "recalibration_required"
													? "Simulated recalibration-required state. Scorecard submission is now gated."
													: value === "expiring_soon"
														? "Simulated calibration expiring-soon reminder."
														: "Calibration restored to valid status.",
											);
										}}
									>
										<SelectTrigger
											aria-label="Simulate calibration status"
											className="h-8 w-52 text-xs"
										>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="calibrated">
												Calibrated (92% agreement)
											</SelectItem>
											<SelectItem value="expiring_soon">
												Expiring soon (88% agreement)
											</SelectItem>
											<SelectItem value="recalibration_required">
												Recalibration due (78% agreement)
											</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>
						</section>

						<Separator />

						{/* Assigned Sample Assessments (§9.3) */}
						<section className="flex flex-col gap-3">
							<div className="flex items-center justify-between gap-2">
								<h3 className="text-sm font-semibold text-foreground">
									Assigned sample assessments
								</h3>
								<span className="font-mono text-xs text-muted-foreground">
									{
										profile.sampleAssessments.filter(
											(s) => s.status === "assigned",
										).length
									}{" "}
									pending
								</span>
							</div>

							<div className="flex flex-col gap-3">
								{profile.sampleAssessments.map((sample) => {
									const isExpanded = activeSampleId === sample.id;
									const currentRatings =
										sampleRatings[sample.id] ?? sample.submittedRatings ?? {};

									return (
										<div key={sample.id} className="border bg-card">
											<div className="flex flex-wrap items-start justify-between gap-3 p-4">
												<div className="min-w-0 flex-1">
													<div className="flex flex-wrap items-center gap-2">
														<p className="text-sm font-semibold text-foreground">
															{sample.title}
														</p>
														<Badge
															variant="secondary"
															className={cn(
																"text-[11px] font-medium",
																sample.status === "completed"
																	? "bg-success/15 text-success"
																	: "bg-secondary text-primary",
															)}
														>
															{sample.status === "completed"
																? `Completed · ${sample.agreementPercent}% agreement`
																: "Assigned"}
														</Badge>
													</div>
													<p className="mt-1 text-xs text-muted-foreground">
														{sample.trackName} · Due{" "}
														{formatDhakaDateDayMonthYear(sample.dueDate)}
													</p>
												</div>
												<Button
													type="button"
													variant={
														sample.status === "assigned" ? "default" : "outline"
													}
													size="sm"
													onClick={() =>
														setActiveSampleId(isExpanded ? null : sample.id)
													}
													className="gap-1.5"
												>
													<ClipboardCheckIcon
														className="size-3.5"
														aria-hidden="true"
													/>
													{isExpanded
														? "Hide"
														: sample.status === "assigned"
															? "Assess sample"
															: "Review"}
													{isExpanded ? (
														<ChevronUpIcon
															className="size-3.5"
															aria-hidden="true"
														/>
													) : (
														<ChevronDownIcon
															className="size-3.5"
															aria-hidden="true"
														/>
													)}
												</Button>
											</div>

											{isExpanded ? (
												<div className="flex flex-col gap-4 border-t bg-surface/60 p-4">
													<div className="border bg-card p-3">
														<p className="font-mono text-[11px] font-medium text-muted-foreground uppercase">
															Standardized interview summary ·{" "}
															{sample.candidateAlias}
														</p>
														<p className="mt-1.5 text-xs leading-relaxed text-foreground">
															{sample.transcriptExcerpt}
														</p>
													</div>

													<div className="flex flex-col gap-3">
														{sample.criteria.map((criterion) => {
															const selected = currentRatings[criterion.id];
															return (
																<div
																	key={criterion.id}
																	className="flex flex-col gap-2 border bg-card p-3"
																>
																	<div className="flex flex-wrap items-center justify-between gap-2">
																		<p className="text-xs font-semibold text-foreground">
																			{criterion.name}
																		</p>
																		{sample.status === "completed" ? (
																			<span className="font-mono text-[11px] text-muted-foreground">
																				Reference:{" "}
																				<strong className="text-foreground">
																					{
																						SCORING_LEVEL_LABELS[
																							criterion.referenceLevel
																						]
																					}
																				</strong>
																			</span>
																		) : null}
																	</div>
																	<p className="text-xs text-muted-foreground">
																		<strong className="font-medium text-foreground">
																			Prompt:
																		</strong>{" "}
																		{criterion.prompt}
																	</p>
																	<p className="text-xs text-muted-foreground">
																		<strong className="font-medium text-foreground">
																			Candidate:
																		</strong>{" "}
																		{criterion.candidateResponse}
																	</p>
																	<div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
																		{SCORING_LEVELS.map((lvl) => {
																			const active = selected === lvl.value;
																			return (
																				<button
																					key={lvl.value}
																					type="button"
																					disabled={
																						sample.status === "completed"
																					}
																					onClick={() =>
																						handleSelectRating(
																							sample.id,
																							criterion.id,
																							lvl.value,
																						)
																					}
																					aria-pressed={active}
																					className={cn(
																						"border px-2 py-1.5 text-xs font-medium transition-colors",
																						active
																							? "border-primary bg-primary text-primary-foreground"
																							: "border-border bg-background text-foreground hover:bg-secondary/60",
																						sample.status === "completed" &&
																							"cursor-default opacity-85",
																					)}
																				>
																					{lvl.label}
																				</button>
																			);
																		})}
																	</div>
																</div>
															);
														})}
													</div>

													{sample.status === "assigned" ? (
														<div className="flex items-center justify-between gap-3 pt-1">
															<p className="text-xs text-muted-foreground">
																Agreement is measured against the approved
																reference evaluation.
															</p>
															<Button
																type="button"
																size="sm"
																onClick={() => handleSubmitSample(sample)}
															>
																Submit calibration
															</Button>
														</div>
													) : (
														<div className="flex items-center gap-2 text-xs text-success">
															<CheckCircle2Icon
																className="size-4 shrink-0"
																aria-hidden="true"
															/>
															<span>
																Recorded on{" "}
																{sample.completedAtIso
																	? formatDhakaDateDayMonthYear(
																			sample.completedAtIso,
																		)
																	: "record"}{" "}
																with {sample.agreementPercent}% agreement.
															</span>
														</div>
													)}
												</div>
											) : null}
										</div>
									);
								})}
							</div>
						</section>

						<Separator />

						{/* Screening & Verification Record */}
						<section className="flex flex-col gap-3">
							<h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
								<ShieldCheckIcon
									className="size-4 text-primary"
									aria-hidden="true"
								/>
								Verification &amp; screening record
							</h3>
							<ul className="divide-y border bg-card">
								{profile.screeningSteps.map((step) => (
									<li
										key={step.label}
										className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
									>
										<span className="flex items-center gap-2 text-foreground">
											<CheckCircle2Icon
												className="size-3.5 shrink-0 text-success"
												aria-hidden="true"
											/>
											{step.label}
										</span>
										<span className="shrink-0 font-mono text-[11px] text-muted-foreground">
											{step.completedAt}
										</span>
									</li>
								))}
							</ul>
							{needsRecalibration ? (
								<div className="flex items-start gap-2 border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
									<AlertTriangleIcon
										className="mt-0.5 size-4 shrink-0"
										aria-hidden="true"
									/>
									<span>
										Complete the pending sample assessment above to restore
										qualifying Scorecard submission privileges.
									</span>
								</div>
							) : null}
						</section>
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}

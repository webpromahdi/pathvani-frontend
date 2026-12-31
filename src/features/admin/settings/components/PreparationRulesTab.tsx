"use client";

import { useMutation } from "@tanstack/react-query";
import { SaveIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import {
	useAdminPrepRules,
	useAdminScoringSettings,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";

export default function PreparationRulesTab() {
	const invalidate = useInvalidateAdmin();
	const rulesQuery = useAdminPrepRules();
	const scoringQuery = useAdminScoringSettings();

	const pauseCfg = rulesQuery.data?.pauseLimits;
	const creditsCfg = rulesQuery.data?.practiceCredits;
	const xpCfg = rulesQuery.data?.xpCaps;
	const freshnessCfg = scoringQuery.data?.freshnessRules;
	const weightsCfg = scoringQuery.data?.scoringWeights;

	const [selfRest, setSelfRest] = useState("2");
	const [examDays, setExamDays] = useState("14");
	const [holidayDays, setHolidayDays] = useState("7");
	const [approvalThreshold, setApprovalThreshold] = useState("7");
	const [samePartnerMax, setSamePartnerMax] = useState("2");
	const [graceDays, setGraceDays] = useState("21");
	const [decayPercent, setDecayPercent] = useState("1");
	const [floorPercent, setFloorPercent] = useState("80");
	const [consistencyDays, setConsistencyDays] = useState("28");
	const [dailyMinMinutes, setDailyMinMinutes] = useState("10");
	const [dailyXpCap, setDailyXpCap] = useState("300");

	const [confirmOpen, setConfirmOpen] = useState(false);

	useEffect(() => {
		if (pauseCfg?.payload) {
			setSelfRest(String(pauseCfg.payload.maxSelfDeclaredRestDaysPerWeek));
			setExamDays(String(pauseCfg.payload.maxSelfDeclaredExamPauseDaysPerPass));
			setHolidayDays(
				String(pauseCfg.payload.maxSelfDeclaredHolidayPauseDaysPerPass),
			);
			setApprovalThreshold(
				String(pauseCfg.payload.requireAdminApprovalAboveDays),
			);
		}
		if (creditsCfg?.payload) {
			setSamePartnerMax(
				String(creditsCfg.payload.maxScoredInterviewsSamePartnerIn28Days),
			);
		}
		if (xpCfg?.payload) {
			setDailyXpCap(String(xpCfg.payload.dailyXpCap));
		}
	}, [creditsCfg, pauseCfg, xpCfg]);

	useEffect(() => {
		if (freshnessCfg?.payload) {
			setGraceDays(String(freshnessCfg.payload.gracePeriodDays));
			setDecayPercent(String(freshnessCfg.payload.dailyDecayPercent));
			setFloorPercent(
				String(Math.round(freshnessCfg.payload.floorRatioOfBestScore * 100)),
			);
		}
		if (weightsCfg?.payload) {
			setConsistencyDays(String(weightsCfg.payload.consistencyWindowDays));
			setDailyMinMinutes(String(weightsCfg.payload.activeDayMinMinutes));
		}
	}, [freshnessCfg, weightsCfg]);

	const saveMutation = useMutation({
		mutationFn: async () => {
			if (
				!pauseCfg?.payload ||
				!creditsCfg?.payload ||
				!xpCfg?.payload ||
				!freshnessCfg?.payload ||
				!weightsCfg?.payload
			) {
				throw new Error("Rules configuration not loaded.");
			}

			await adminClient.updatePrepRules({
				careerTrackId: null,
				pauseLimits: {
					maxSelfDeclaredRestDaysPerWeek: Number(selfRest) || 2,
					maxSelfDeclaredExamPauseDaysPerPass: Number(examDays) || 14,
					maxSelfDeclaredHolidayPauseDaysPerPass: Number(holidayDays) || 7,
					requireAdminApprovalAboveDays: Number(approvalThreshold) || 7,
				},
				practiceCredits: {
					...creditsCfg.payload,
					maxScoredInterviewsSamePartnerIn28Days: Number(samePartnerMax) || 2,
				},
				xpCaps: {
					...xpCfg.payload,
					dailyXpCap: Number(dailyXpCap) || 300,
				},
			});

			await adminClient.updateScoringSettings({
				careerTrackId: null,
				scoringWeights: {
					...weightsCfg.payload,
					consistencyWindowDays: Number(consistencyDays) || 28,
					activeDayMinMinutes: Number(dailyMinMinutes) || 10,
				},
				freshnessRules: {
					...freshnessCfg.payload,
					gracePeriodDays: Number(graceDays) || 21,
					dailyDecayPercent: Number(decayPercent) || 1,
					floorRatioOfBestScore: Math.max(
						0.1,
						Math.min(1, (Number(floorPercent) || 80) / 100),
					),
				},
			});
		},
		onSuccess: () => {
			toast.success("Saved new versioned Preparation Rules.");
			invalidate.settings();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (rulesQuery.isLoading || scoringQuery.isLoading) {
		return <LoadingState label="Loading preparation rules..." />;
	}

	if (rulesQuery.isError || scoringQuery.isError) {
		return (
			<ErrorState
				title="Unable to load preparation rules"
				description={getErrorMessage(rulesQuery.error ?? scoringQuery.error)}
				onRetry={() => {
					void rulesQuery.refetch();
					void scoringQuery.refetch();
				}}
			/>
		);
	}

	if (
		!pauseCfg?.payload ||
		!creditsCfg?.payload ||
		!xpCfg?.payload ||
		!freshnessCfg?.payload ||
		!weightsCfg?.payload
	) {
		return null;
	}

	const isDirty =
		Number(selfRest) !== pauseCfg.payload.maxSelfDeclaredRestDaysPerWeek ||
		Number(examDays) !== pauseCfg.payload.maxSelfDeclaredExamPauseDaysPerPass ||
		Number(holidayDays) !==
			pauseCfg.payload.maxSelfDeclaredHolidayPauseDaysPerPass ||
		Number(approvalThreshold) !==
			pauseCfg.payload.requireAdminApprovalAboveDays ||
		Number(samePartnerMax) !==
			creditsCfg.payload.maxScoredInterviewsSamePartnerIn28Days ||
		Number(graceDays) !== freshnessCfg.payload.gracePeriodDays ||
		Number(decayPercent) !== freshnessCfg.payload.dailyDecayPercent ||
		Number(floorPercent) !==
			Math.round(freshnessCfg.payload.floorRatioOfBestScore * 100) ||
		Number(consistencyDays) !== weightsCfg.payload.consistencyWindowDays ||
		Number(dailyMinMinutes) !== weightsCfg.payload.activeDayMinMinutes ||
		Number(dailyXpCap) !== xpCfg.payload.dailyXpCap;

	const handleCancel = () => {
		setSelfRest(String(pauseCfg.payload.maxSelfDeclaredRestDaysPerWeek));
		setExamDays(String(pauseCfg.payload.maxSelfDeclaredExamPauseDaysPerPass));
		setHolidayDays(
			String(pauseCfg.payload.maxSelfDeclaredHolidayPauseDaysPerPass),
		);
		setApprovalThreshold(
			String(pauseCfg.payload.requireAdminApprovalAboveDays),
		);
		setSamePartnerMax(
			String(creditsCfg.payload.maxScoredInterviewsSamePartnerIn28Days),
		);
		setGraceDays(String(freshnessCfg.payload.gracePeriodDays));
		setDecayPercent(String(freshnessCfg.payload.dailyDecayPercent));
		setFloorPercent(
			String(Math.round(freshnessCfg.payload.floorRatioOfBestScore * 100)),
		);
		setConsistencyDays(String(weightsCfg.payload.consistencyWindowDays));
		setDailyMinMinutes(String(weightsCfg.payload.activeDayMinMinutes));
		setDailyXpCap(String(xpCfg.payload.dailyXpCap));
	};

	return (
		<div className="flex flex-col gap-6">
			{/* Pause Limits */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<div className="flex items-center gap-2">
						<h2 className="text-sm font-bold text-foreground">Pause Limits</h2>
						<Badge variant="outline" className="font-mono">
							v{pauseCfg.version}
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
								max={7}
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
								max={60}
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
								max={60}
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
								max={60}
								value={approvalThreshold}
								onChange={(e) => setApprovalThreshold(e.target.value)}
							/>
						</Field>
					</FieldGroup>
				</div>
			</section>

			{/* Anti-Collusion & Practice Credit Limits */}
			<section className="grid grid-cols-1 gap-6 border border-border bg-card p-6 lg:grid-cols-12">
				<div className="lg:col-span-4">
					<div className="flex items-center gap-2">
						<h2 className="text-sm font-bold text-foreground">
							Peer Interview Integrity
						</h2>
						<Badge variant="outline" className="font-mono">
							v{creditsCfg.version}
						</Badge>
					</div>
					<p className="mt-1 text-xs/relaxed text-muted-foreground">
						Controls anti-collusion pairing caps across Asia/Dhaka rolling
						windows.
					</p>
				</div>
				<div className="lg:col-span-8">
					<Field className="max-w-sm gap-1.5">
						<FieldLabel htmlFor="int-partner">
							Max Scored Peer Interviews w/ Same Partner (28 Days)
						</FieldLabel>
						<Input
							id="int-partner"
							type="number"
							min={1}
							max={10}
							value={samePartnerMax}
							onChange={(e) => setSamePartnerMax(e.target.value)}
						/>
					</Field>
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
								min={1}
								max={180}
								value={graceDays}
								onChange={(e) => setGraceDays(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="fr-decay">Daily Decay (%)</FieldLabel>
							<Input
								id="fr-decay"
								type="number"
								min={0.1}
								max={20}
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
								min={10}
								max={100}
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
								min={7}
								max={90}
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
								min={1}
								max={180}
								value={dailyMinMinutes}
								onChange={(e) => setDailyMinMinutes(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="xp-cap">Daily XP Cap (Dhaka Day)</FieldLabel>
							<Input
								id="xp-cap"
								type="number"
								min={10}
								max={10000}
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
					disabled={!isDirty || saveMutation.isPending}
					onClick={() => setConfirmOpen(true)}
				>
					<SaveIcon data-icon="inline-start" />
					{saveMutation.isPending ? "Saving..." : "Save Preparation Rules"}
				</Button>
			</div>

			<AdminConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title="Save updated Preparation Rules?"
				description="Publishes new versioned pause allowances, peer limits, XP caps, and freshness decay settings while preserving prior rule versions."
				confirmLabel="Save & Version Rules"
				onConfirm={() => saveMutation.mutate()}
			/>
		</div>
	);
}

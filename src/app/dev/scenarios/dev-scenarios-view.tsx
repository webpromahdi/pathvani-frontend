"use client";

import { FlaskConicalIcon, RotateCcwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type { ScoringWeightMode } from "@/api/contracts/learner/scoring";
import type {
	MockCheckoutOutcome,
	PaymentVerificationOutcome,
} from "@/api/contracts/learner/subscription";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { LEARNER_ROUTES } from "@/config/routes";
import {
	useReadinessSummary,
	useSetScoringConfigMode,
} from "@/features/learner/scoring/hooks/use-scoring";
import {
	useApplyScenario,
	useResetScenario,
	useSetFailNextPaymentHistory,
	useSetFailNextSprintGeneration,
	useSetFailNextSubmission,
	useSetPaymentSimulationOptions,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import {
	SCORING_WEIGHT_PRESETS,
	scoringConfig,
	subscriptionPlanConfig,
} from "@/mocks/config/policy-defaults";
import { careerTracks } from "@/mocks/data/career-tracks";
import { scenarioDescriptions } from "@/mocks/data/learner-scenarios";

const DESTINATION_BY_SCENARIO: Partial<Record<LearnerScenario, string>> = {
	diagnosed_free: LEARNER_ROUTES.careerTrack,
	subscription_checkout: LEARNER_ROUTES.subscription,
	payment_processing: LEARNER_ROUTES.subscription,
	payment_pending: LEARNER_ROUTES.subscription,
	payment_pending_resolved: LEARNER_ROUTES.subscription,
	payment_failed: LEARNER_ROUTES.subscription,
	payment_cancelled: LEARNER_ROUTES.subscription,
	payment_verified_success: LEARNER_ROUTES.subscription,
	paid_new: LEARNER_ROUTES.sprint,
	paid: LEARNER_ROUTES.subscription,
	paid_pauses: LEARNER_ROUTES.sprint,
	paid_expired: LEARNER_ROUTES.subscription,
	sprint_generating: LEARNER_ROUTES.sprint,
	sprint_generation_failed: LEARNER_ROUTES.sprint,
	sprint_active_demo: LEARNER_ROUTES.sprint,
	sprint_partial: LEARNER_ROUTES.sprint,
	sprint_rest_day: LEARNER_ROUTES.sprint,
	sprint_all_done_today: LEARNER_ROUTES.sprint,
	sprint_week_completed: LEARNER_ROUTES.sprint,
	sprint_next_week_updated: LEARNER_ROUTES.sprint,
	sprint_pause_pending: LEARNER_ROUTES.sprint,
	sprint_pause_active_exam: LEARNER_ROUTES.sprint,
	sprint_pause_resumed: LEARNER_ROUTES.sprint,
	quest_in_progress: LEARNER_ROUTES.careerQuest,
	quest_draft: LEARNER_ROUTES.careerQuest,
	quest_assisted: LEARNER_ROUTES.careerQuest,
	quest_independent: LEARNER_ROUTES.skillMap,
	quest_retry: LEARNER_ROUTES.careerQuest,
	checkpoint_failed: LEARNER_ROUTES.careerQuest,
	checkpoint_passed: LEARNER_ROUTES.skillMap,
	daily_quest_done: LEARNER_ROUTES.careerQuest,
	review_due: LEARNER_ROUTES.careerQuestReview,
	mock_eligible: LEARNER_ROUTES.readiness,
	readiness_finalized: LEARNER_ROUTES.readiness,
};

const NEXT_OUTCOME_OPTIONS: Array<{
	value: MockCheckoutOutcome;
	label: string;
}> = [
	{ value: "completed", label: "Verified success (default)" },
	{ value: "pending", label: "Pending verification" },
	{ value: "failed", label: "Failed payment" },
	{ value: "cancelled", label: "Cancelled payment" },
	{ value: "network_timeout", label: "Network timeout (preserves pending)" },
];

const CHANNEL_OPTIONS: Array<{ value: string; label: string }> = [
	...subscriptionPlanConfig.mockGatewayChannels.map((channel) => ({
		value: channel,
		label: `${channel} via SSLCommerz`,
	})),
	{ value: "__none__", label: "Channel unavailable (fallback: SSLCommerz)" },
];

const PENDING_RESOLUTION_OPTIONS: Array<{
	value: PaymentVerificationOutcome;
	label: string;
}> = [
	{ value: "pending", label: "Stay pending" },
	{ value: "completed", label: "Resolve as verified success" },
	{ value: "failed", label: "Resolve as failed" },
	{ value: "cancelled", label: "Resolve as cancelled" },
];

/** DEVELOPMENT ONLY. Not linked from product navigation. */
export default function DevScenariosView() {
	const router = useRouter();
	const apply = useApplyScenario();
	const reset = useResetScenario();
	const setPaymentSim = useSetPaymentSimulationOptions();
	const setFailSubmission = useSetFailNextSubmission();
	const setFailPaymentHistory = useSetFailNextPaymentHistory();
	const setFailSprintGeneration = useSetFailNextSprintGeneration();
	const journey = useLearnerJourney();
	const setScoringMode = useSetScoringConfigMode();
	const readiness = useReadinessSummary(5, Boolean(journey.data?.enrollment));

	const defaultTrackSlug =
		careerTracks.find((item) => item.slug === "backend-developer")?.slug ??
		careerTracks[0]?.slug ??
		"";
	const [track, setTrack] = useState(defaultTrackSlug);
	const [failNextSubmission, setFailNextSubmissionState] = useState(false);
	const [failNextPayments, setFailNextPaymentsState] = useState(false);
	const [failNextSprintGen, setFailNextSprintGenState] = useState(false);
	const [failNextStatusCheck, setFailNextStatusCheckState] = useState(false);
	const [nextOutcome, setNextOutcome] =
		useState<MockCheckoutOutcome>("completed");
	const [mockChannel, setMockChannel] = useState<string>("bKash");
	const [pendingResolution, setPendingResolution] =
		useState<PaymentVerificationOutcome>("pending");

	const activeScoringMode: ScoringWeightMode =
		readiness.data?.config.mode ?? "pre_peer_60_0_40";

	const allScenarios = Object.keys(scenarioDescriptions) as LearnerScenario[];
	const foundationScenarios = allScenarios.filter(
		(s) => scenarioDescriptions[s].group === "foundation",
	);
	const sprintScenarios = allScenarios.filter(
		(s) => scenarioDescriptions[s].group === "sprint",
	);
	const phase3Scenarios = allScenarios.filter(
		(s) => scenarioDescriptions[s].group === "phase3",
	);
	const phase4Scenarios = allScenarios.filter(
		(s) => scenarioDescriptions[s].group === "phase4",
	);

	const onApply = (scenario: LearnerScenario, targetHref?: string) =>
		apply.mutate(
			{ scenario, careerTrackSlug: track },
			{
				onSuccess: () => {
					toast.success(
						`Scenario applied: ${scenarioDescriptions[scenario].label}`,
					);
					router.push(
						targetHref ??
							DESTINATION_BY_SCENARIO[scenario] ??
							LEARNER_ROUTES.home,
					);
				},
				onError: (error) => toast.error(getErrorMessage(error)),
			},
		);

	const onReset = () =>
		reset.mutate(track, {
			onSuccess: () => {
				setNextOutcome("completed");
				setMockChannel("bKash");
				setPendingResolution("pending");
				setFailNextStatusCheckState(false);
				setFailNextSubmissionState(false);
				setFailNextPaymentsState(false);
				setFailNextSprintGenState(false);
				toast.success(
					"Mock subscription, payment, and Sprint state reset to diagnosed free learner.",
				);
			},
			onError: (error) => toast.error(getErrorMessage(error)),
		});

	return (
		<div className="min-h-svh bg-surface">
			<header className="border-b bg-background">
				<div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
					<BrandLogo className="h-7" />
					<AppLink
						href={LEARNER_ROUTES.home}
						className="text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						Back to workspace
					</AppLink>
				</div>
			</header>

			<main
				id="main"
				className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6"
			>
				<div className="flex gap-3 border border-dashed border-warning/50 bg-background p-4 text-sm/relaxed text-foreground">
					<FlaskConicalIcon
						className="mt-0.5 size-5 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<p>
						<strong className="font-semibold">Development only.</strong>{" "}
						Rewrites the signed-in learner&apos;s isolated mock data to a known
						state for testing. Mock eligibility and SSLCommerz simulation
						controls stay strictly outside learner-facing screens.
					</p>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-4">
					<h1 className="text-page font-semibold">Learner scenarios</h1>
					<Button
						type="button"
						variant="outline"
						size="lg"
						disabled={reset.isPending || apply.isPending}
						onClick={onReset}
					>
						<RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
						{reset.isPending ? "Resetting..." : "Reset Mock State"}
					</Button>
				</div>

				<section aria-labelledby="track-title" className="flex flex-col gap-3">
					<h2 id="track-title" className="text-base font-semibold">
						Career Track
					</h2>
					<RadioGroup
						value={track}
						onValueChange={setTrack}
						className="flex flex-wrap gap-4"
					>
						{careerTracks.map((item) => (
							<div key={item.slug} className="flex items-center gap-2">
								<RadioGroupItem id={`dev-${item.slug}`} value={item.slug} />
								<Label htmlFor={`dev-${item.slug}`} className="text-sm">
									{item.title}
								</Label>
							</div>
						))}
					</RadioGroup>
				</section>

				<section
					aria-labelledby="sprint-scenario-title"
					className="flex flex-col gap-3"
				>
					<h2 id="sprint-scenario-title" className="text-base font-semibold">
						Personalized Weekly Sprint Scenarios
					</h2>
					<ul className="divide-y border bg-background">
						<li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
							<div>
								<p className="text-sm font-medium text-foreground">
									Active pass · Incomplete Sprint setup
								</p>
								<p className="text-[13px] text-muted-foreground">
									Active 3-Month Pass ready for first-time Sprint Setup
									(01-Sprint-Setup).
								</p>
							</div>
							<Button
								variant="outline"
								size="lg"
								className="h-9 shrink-0 text-[13px]"
								disabled={apply.isPending}
								onClick={() => onApply("paid_new", LEARNER_ROUTES.sprint)}
							>
								Open Sprint
							</Button>
						</li>
						{sprintScenarios.map((scenario) => (
							<li
								key={scenario}
								className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div>
									<p className="text-sm font-medium text-foreground">
										{scenarioDescriptions[scenario].label}
									</p>
									<p className="text-[13px] text-muted-foreground">
										{scenarioDescriptions[scenario].description}
									</p>
								</div>
								<Button
									variant="outline"
									size="lg"
									className="h-9 shrink-0 text-[13px]"
									disabled={apply.isPending}
									onClick={() => onApply(scenario, LEARNER_ROUTES.sprint)}
								>
									Open Sprint
								</Button>
							</li>
						))}
						<li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
							<div>
								<p className="text-sm font-medium text-foreground">
									Expired subscription (Sprint read-only view)
								</p>
								<p className="text-[13px] text-muted-foreground">
									Expired 3-Month Pass opening directly on /learner/sprint with
									preserved history and renewal CTA.
								</p>
							</div>
							<Button
								variant="outline"
								size="lg"
								className="h-9 shrink-0 text-[13px]"
								disabled={apply.isPending}
								onClick={() => onApply("paid_expired", LEARNER_ROUTES.sprint)}
							>
								Open Sprint
							</Button>
						</li>
					</ul>
				</section>

				<section
					aria-labelledby="phase3-scenario-title"
					className="flex flex-col gap-3"
				>
					<h2 id="phase3-scenario-title" className="text-base font-semibold">
						Subscription, SSLCommerz Payments, Batches &amp; Sprint
					</h2>
					<ul className="divide-y border bg-background">
						{phase3Scenarios.map((scenario) => (
							<li
								key={scenario}
								className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div>
									<p className="text-sm font-medium text-foreground">
										{scenarioDescriptions[scenario].label}
									</p>
									<p className="text-[13px] text-muted-foreground">
										{scenarioDescriptions[scenario].description}
									</p>
								</div>
								<div className="flex shrink-0 gap-2">
									<Button
										variant="outline"
										size="lg"
										className="h-9 text-[13px]"
										disabled={apply.isPending}
										onClick={() => onApply(scenario)}
									>
										Open Screen
									</Button>
									<Button
										variant="ghost"
										size="lg"
										className="h-9 text-[13px]"
										disabled={apply.isPending}
										onClick={() => onApply(scenario, LEARNER_ROUTES.home)}
									>
										Overview
									</Button>
								</div>
							</li>
						))}
					</ul>
				</section>

				<section
					aria-labelledby="sslcommerz-sim-title"
					className="flex flex-col gap-3"
				>
					<h2 id="sslcommerz-sim-title" className="text-base font-semibold">
						SSLCommerz Mock Simulation Controls
					</h2>
					<div className="flex flex-col divide-y border bg-background">
						<div className="flex flex-col gap-3 p-4">
							<p className="text-sm font-medium text-foreground">
								Next checkout simulation outcome (applies once)
							</p>
							<RadioGroup
								value={nextOutcome}
								onValueChange={(value) => {
									const next = value as MockCheckoutOutcome;
									setNextOutcome(next);
									setPaymentSim.mutate(
										{ nextPaymentOutcome: next },
										{
											onSuccess: () =>
												toast.success(`Next SSLCommerz outcome: ${next}`),
											onError: (error) => toast.error(getErrorMessage(error)),
										},
									);
								}}
								className="grid gap-2.5 sm:grid-cols-2"
							>
								{NEXT_OUTCOME_OPTIONS.map((opt) => (
									<div key={opt.value} className="flex items-center gap-2">
										<RadioGroupItem
											id={`dev-outcome-${opt.value}`}
											value={opt.value}
										/>
										<Label
											htmlFor={`dev-outcome-${opt.value}`}
											className="text-xs font-normal"
										>
											{opt.label}
										</Label>
									</div>
								))}
							</RadioGroup>
						</div>

						<div className="flex flex-col gap-3 p-4">
							<p className="text-sm font-medium text-foreground">
								Verified payment channel returned by SSLCommerz
							</p>
							<RadioGroup
								value={mockChannel}
								onValueChange={(value) => {
									setMockChannel(value);
									const resolvedChannel = value === "__none__" ? null : value;
									setPaymentSim.mutate(
										{ mockPaymentChannel: resolvedChannel },
										{
											onSuccess: () =>
												toast.success(
													resolvedChannel
														? `SSLCommerz channel set to ${resolvedChannel}.`
														: "SSLCommerz channel set to unavailable (provider fallback).",
												),
											onError: (error) => toast.error(getErrorMessage(error)),
										},
									);
								}}
								className="grid gap-2.5 sm:grid-cols-2"
							>
								{CHANNEL_OPTIONS.map((opt) => (
									<div key={opt.value} className="flex items-center gap-2">
										<RadioGroupItem
											id={`dev-channel-${opt.value}`}
											value={opt.value}
										/>
										<Label
											htmlFor={`dev-channel-${opt.value}`}
											className="text-xs font-normal"
										>
											{opt.label}
										</Label>
									</div>
								))}
							</RadioGroup>
						</div>

						<div className="flex flex-col gap-3 p-4">
							<p className="text-sm font-medium text-foreground">
								Pending payment status-check resolution
							</p>
							<RadioGroup
								value={pendingResolution}
								onValueChange={(value) => {
									const next = value as PaymentVerificationOutcome;
									setPendingResolution(next);
									setPaymentSim.mutate(
										{ pendingResolutionOutcome: next },
										{
											onSuccess: () =>
												toast.success(
													`Pending status check will return: ${next}`,
												),
											onError: (error) => toast.error(getErrorMessage(error)),
										},
									);
								}}
								className="grid gap-2.5 sm:grid-cols-2"
							>
								{PENDING_RESOLUTION_OPTIONS.map((opt) => (
									<div key={opt.value} className="flex items-center gap-2">
										<RadioGroupItem
											id={`dev-pending-res-${opt.value}`}
											value={opt.value}
										/>
										<Label
											htmlFor={`dev-pending-res-${opt.value}`}
											className="text-xs font-normal"
										>
											{opt.label}
										</Label>
									</div>
								))}
							</RadioGroup>
						</div>

						<div className="flex items-start gap-3 p-4">
							<Checkbox
								id="dev-fail-status-check"
								checked={failNextStatusCheck}
								onCheckedChange={(checked) => {
									const value = checked === true;
									setFailNextStatusCheckState(value);
									setPaymentSim.mutate(
										{ failNextStatusCheck: value },
										{
											onSuccess: () =>
												toast.success(
													value
														? "Next Check Payment Status request will fail once."
														: "Status check failure simulation off.",
												),
										},
									);
								}}
								className="mt-0.5"
							/>
							<Label
								htmlFor="dev-fail-status-check"
								className="block text-sm/relaxed font-normal"
							>
								Fail the next Check Payment Status request once, to verify safe
								network-timeout recovery while preserving the pending
								transaction.
							</Label>
						</div>
					</div>
				</section>

				<section
					aria-labelledby="scoring-config-title"
					className="flex flex-col gap-3"
				>
					<h2 id="scoring-config-title" className="text-base font-semibold">
						Active Scoring Configuration
					</h2>
					<div className="border bg-background p-4">
						<RadioGroup
							value={activeScoringMode}
							onValueChange={(value) => {
								const mode = value as ScoringWeightMode;
								setScoringMode.mutate(mode, {
									onSuccess: () =>
										toast.success(
											`Scoring config switched to ${SCORING_WEIGHT_PRESETS[mode].label}`,
										),
									onError: (error) => toast.error(getErrorMessage(error)),
								});
							}}
							className="flex flex-col gap-3"
						>
							{(
								Object.entries(SCORING_WEIGHT_PRESETS) as [
									ScoringWeightMode,
									(typeof SCORING_WEIGHT_PRESETS)[ScoringWeightMode],
								][]
							).map(([modeKey, preset]) => (
								<div key={modeKey} className="flex items-start gap-2.5">
									<RadioGroupItem
										id={`dev-scoring-${modeKey}`}
										value={modeKey}
										disabled={setScoringMode.isPending}
										className="mt-0.5"
									/>
									<Label
										htmlFor={`dev-scoring-${modeKey}`}
										className="flex flex-col gap-0.5 font-normal"
									>
										<span className="text-sm font-medium text-foreground">
											{preset.label}
										</span>
										<span className="font-mono text-xs text-muted-foreground">
											Practice {preset.practiceWeight} (Mastery{" "}
											{Math.round(scoringConfig.practiceInternal.mastery * 100)}
											% / Consistency{" "}
											{Math.round(
												scoringConfig.practiceInternal.consistency * 100,
											)}
											%) · Peer {preset.peerWeight} · Mentor{" "}
											{preset.mentorWeight} · v{preset.configVersion}
										</span>
									</Label>
								</div>
							))}
						</RadioGroup>
					</div>
				</section>

				<section
					aria-labelledby="phase4-scenario-title"
					className="flex flex-col gap-3"
				>
					<h2 id="phase4-scenario-title" className="text-base font-semibold">
						Phase 04 · Career Quest, Skill Map, Readiness &amp; Achievements
					</h2>
					<ul className="divide-y border bg-background">
						{phase4Scenarios.map((scenario) => (
							<li
								key={scenario}
								className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div>
									<p className="text-sm font-medium text-foreground">
										{scenarioDescriptions[scenario].label}
									</p>
									<p className="text-[13px] text-muted-foreground">
										{scenarioDescriptions[scenario].description}
									</p>
								</div>
								<div className="flex shrink-0 gap-2">
									<Button
										variant="outline"
										size="lg"
										className="h-9 text-[13px]"
										disabled={apply.isPending}
										onClick={() => onApply(scenario, LEARNER_ROUTES.home)}
									>
										Apply
									</Button>
									{DESTINATION_BY_SCENARIO[scenario] ? (
										<Button
											variant="ghost"
											size="lg"
											className="h-9 text-[13px]"
											disabled={apply.isPending}
											onClick={() => onApply(scenario)}
										>
											Open Screen
										</Button>
									) : null}
								</div>
							</li>
						))}
					</ul>
				</section>

				<section
					aria-labelledby="foundation-scenario-title"
					className="flex flex-col gap-3"
				>
					<h2
						id="foundation-scenario-title"
						className="text-base font-semibold"
					>
						Phase 01–02 · Onboarding &amp; Skill Test
					</h2>
					<ul className="divide-y border bg-background">
						{foundationScenarios.map((scenario) => (
							<li
								key={scenario}
								className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
							>
								<div>
									<p className="text-sm font-medium text-foreground">
										{scenarioDescriptions[scenario].label}
									</p>
									<p className="text-[13px] text-muted-foreground">
										{scenarioDescriptions[scenario].description}
									</p>
								</div>
								<Button
									variant="outline"
									size="lg"
									className="h-9 shrink-0 text-[13px]"
									disabled={apply.isPending}
									onClick={() => onApply(scenario, LEARNER_ROUTES.home)}
								>
									Apply
								</Button>
							</li>
						))}
					</ul>
				</section>

				<section aria-labelledby="flags-title" className="flex flex-col gap-3">
					<h2 id="flags-title" className="text-base font-semibold">
						Other failure simulation
					</h2>
					<div className="flex flex-col divide-y border bg-background">
						<div className="flex items-start gap-3 p-4">
							<Checkbox
								id="dev-fail-next"
								checked={failNextSubmission}
								onCheckedChange={(checked) => {
									const value = checked === true;
									setFailNextSubmissionState(value);
									setFailSubmission.mutate(value, {
										onSuccess: () =>
											toast.success(
												value
													? "Next Skill Test submission will fail once."
													: "Skill Test failure simulation off.",
											),
									});
								}}
								className="mt-0.5"
							/>
							<Label
								htmlFor="dev-fail-next"
								className="block text-sm/relaxed font-normal"
							>
								Fail the next Skill Test submission once, to preview the error
								and retry state.
							</Label>
						</div>

						<div className="flex items-start gap-3 p-4">
							<Checkbox
								id="dev-fail-payments"
								checked={failNextPayments}
								onCheckedChange={(checked) => {
									const value = checked === true;
									setFailNextPaymentsState(value);
									setFailPaymentHistory.mutate(value, {
										onSuccess: () =>
											toast.success(
												value
													? "Next payment history load will fail once."
													: "Payment history failure simulation off.",
											),
									});
								}}
								className="mt-0.5"
							/>
							<Label
								htmlFor="dev-fail-payments"
								className="block text-sm/relaxed font-normal"
							>
								Fail the next payment history request once, to preview the
								Payment History error and retry state.
							</Label>
						</div>

						<div className="flex items-start gap-3 p-4">
							<Checkbox
								id="dev-fail-sprint-gen"
								checked={failNextSprintGen}
								onCheckedChange={(checked) => {
									const value = checked === true;
									setFailNextSprintGenState(value);
									setFailSprintGeneration.mutate(value, {
										onSuccess: () =>
											toast.success(
												value
													? "Next Sprint generation request will fail once."
													: "Sprint generation failure simulation off.",
											),
									});
								}}
								className="mt-0.5"
							/>
							<Label
								htmlFor="dev-fail-sprint-gen"
								className="block text-sm/relaxed font-normal"
							>
								Fail the next Sprint generation request once, to verify
								preference preservation and Try Again recovery.
							</Label>
						</div>
					</div>
				</section>
			</main>
		</div>
	);
}

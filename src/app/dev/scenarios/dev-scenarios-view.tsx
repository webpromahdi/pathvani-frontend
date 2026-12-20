"use client";

import { FlaskConicalIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type { ScoringWeightMode } from "@/api/contracts/learner/scoring";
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
	useSetFailNextPaymentHistory,
	useSetFailNextSubmission,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import {
	SCORING_WEIGHT_PRESETS,
	scoringConfig,
} from "@/mocks/config/policy-defaults";
import { careerTracks } from "@/mocks/data/career-tracks";
import { scenarioDescriptions } from "@/mocks/data/learner-scenarios";

const DESTINATION_BY_SCENARIO: Partial<Record<LearnerScenario, string>> = {
	diagnosed_free: LEARNER_ROUTES.careerTrack,
	payment_pending: LEARNER_ROUTES.accountPayments,
	payment_failed: LEARNER_ROUTES.accountPayments,
	payment_cancelled: LEARNER_ROUTES.accountPayments,
	paid_pauses: LEARNER_ROUTES.sprintPauses,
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

/** DEVELOPMENT ONLY. Not linked from product navigation. */
export default function DevScenariosView() {
	const router = useRouter();
	const apply = useApplyScenario();
	const setFailSubmission = useSetFailNextSubmission();
	const setFailPaymentHistory = useSetFailNextPaymentHistory();
	const journey = useLearnerJourney();
	const setScoringMode = useSetScoringConfigMode();
	const readiness = useReadinessSummary(5, Boolean(journey.data?.enrollment));
	const [track, setTrack] = useState(careerTracks[0]?.slug ?? "");
	const [failNextSubmission, setFailNextSubmissionState] = useState(false);
	const [failNextPayments, setFailNextPaymentsState] = useState(false);

	const activeScoringMode: ScoringWeightMode =
		readiness.data?.config.mode ?? "pre_peer_60_0_40";

	const allScenarios = Object.keys(scenarioDescriptions) as LearnerScenario[];
	const foundationScenarios = allScenarios.filter(
		(s) => scenarioDescriptions[s].group === "foundation",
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
						state for testing. Mock eligibility and payment controls are
						prototype behavior only, not production security.
					</p>
				</div>

				<h1 className="text-page font-semibold">Learner scenarios</h1>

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
					aria-labelledby="phase3-scenario-title"
					className="flex flex-col gap-3"
				>
					<h2 id="phase3-scenario-title" className="text-base font-semibold">
						Phase 03 · Subscription, Payments, Batches &amp; Sprint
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
						Failure simulation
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
					</div>
				</section>
			</main>
		</div>
	);
}

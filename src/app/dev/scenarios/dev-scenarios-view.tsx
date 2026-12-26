"use client";

import { FlaskConicalIcon, RotateCcwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { ScoringWeightMode } from "@/api/contracts/learner/scoring";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import { Button } from "@/components/ui/button";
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
} from "@/features/learner/shared/hooks/use-learner-mutations";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import {
	SCORING_WEIGHT_PRESETS,
	scoringConfig,
} from "@/mocks/config/policy-defaults";
import {
	DEFERRED_MOCK_TRACKS,
	type DeferredPhase4Scenario,
	deferredScenarioDescriptions,
} from "@/mocks/data/learner-scenarios";

const DESTINATION_BY_SCENARIO: Record<DeferredPhase4Scenario, string> = {
	paid_new: LEARNER_ROUTES.careerQuest,
	quest_in_progress: LEARNER_ROUTES.careerQuest,
	quest_draft: LEARNER_ROUTES.careerQuest,
	quest_assisted: LEARNER_ROUTES.careerQuest,
	quest_independent: LEARNER_ROUTES.skillMap,
	quest_retry: LEARNER_ROUTES.careerQuest,
	checkpoint_failed: LEARNER_ROUTES.careerQuest,
	checkpoint_passed: LEARNER_ROUTES.skillMap,
	daily_quest_done: LEARNER_ROUTES.careerQuest,
	sprint_all_done_today: LEARNER_ROUTES.careerQuest,
	review_due: LEARNER_ROUTES.careerQuestReview,
	mock_eligible: LEARNER_ROUTES.readiness,
	readiness_finalized: LEARNER_ROUTES.readiness,
};

/**
 * DEVELOPMENT ONLY. Not linked from product navigation.
 * Scoped exclusively to deferred Phase 04 (Career Quest & Scoring) mock modules.
 * Integrated modules (Onboarding, Diagnostics, Subscription/Payments, Batches, Sprint)
 * are always backed by live REST APIs.
 */
export default function DevScenariosView() {
	const router = useRouter();
	const apply = useApplyScenario();
	const reset = useResetScenario();
	const journey = useLearnerJourney();
	const setScoringMode = useSetScoringConfigMode();
	const readiness = useReadinessSummary(5, Boolean(journey.data?.enrollment));

	const [track, setTrack] = useState<string>(DEFERRED_MOCK_TRACKS[0].slug);

	const activeScoringMode: ScoringWeightMode =
		readiness.data?.config.mode ?? "pre_peer_60_0_40";

	const phase4Scenarios = Object.keys(
		deferredScenarioDescriptions,
	) as DeferredPhase4Scenario[];

	const onApply = (scenario: DeferredPhase4Scenario, targetHref?: string) =>
		apply.mutate(
			{ scenario, careerTrackSlug: track },
			{
				onSuccess: () => {
					toast.success(
						`Deferred mock scenario applied: ${deferredScenarioDescriptions[scenario].label}`,
					);
					router.push(
						targetHref ??
							DESTINATION_BY_SCENARIO[scenario] ??
							LEARNER_ROUTES.careerQuest,
					);
				},
				onError: (error) => toast.error(getErrorMessage(error)),
			},
		);

	const onReset = () =>
		reset.mutate(track, {
			onSuccess: () => {
				toast.success("Deferred Career Quest & Scoring mock state reset.");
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
						Controls below apply solely to deferred Career Quest and Scoring
						mock modules (when{" "}
						<code className="font-mono text-xs">NEXT_PUBLIC_API_MODE=mock</code>
						). Auth, Onboarding, Diagnostics, Subscription/SSLCommerz Payments,
						Batches, and Weekly Sprint always run against the live backend API.
					</p>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-4">
					<h1 className="text-page font-semibold">Deferred Module Scenarios</h1>
					<Button
						type="button"
						variant="outline"
						size="lg"
						disabled={reset.isPending || apply.isPending}
						onClick={onReset}
					>
						<RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
						{reset.isPending ? "Resetting..." : "Reset Deferred Mock State"}
					</Button>
				</div>

				<section aria-labelledby="track-title" className="flex flex-col gap-3">
					<h2 id="track-title" className="text-base font-semibold">
						Career Track (Deferred Mock Pack)
					</h2>
					<RadioGroup
						value={track}
						onValueChange={setTrack}
						className="flex flex-wrap gap-4"
					>
						{DEFERRED_MOCK_TRACKS.map((item) => (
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
										{deferredScenarioDescriptions[scenario].label}
									</p>
									<p className="text-[13px] text-muted-foreground">
										{deferredScenarioDescriptions[scenario].description}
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
								</div>
							</li>
						))}
					</ul>
				</section>
			</main>
		</div>
	);
}

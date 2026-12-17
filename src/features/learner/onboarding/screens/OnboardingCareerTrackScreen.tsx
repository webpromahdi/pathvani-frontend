"use client";

import { LockIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { LEARNER_ROUTES } from "@/config/routes";
import { useCareerTracks } from "@/features/career-tracks/hooks/use-career-tracks";
import OnboardingActions from "@/features/learner/onboarding/components/OnboardingActions";
import TrackDetailsSheet from "@/features/learner/onboarding/components/TrackDetailsSheet";
import TrackOptionList from "@/features/learner/onboarding/components/TrackOptionList";
import { useSelectCareerTrack } from "@/features/learner/shared/hooks/use-learner-mutations";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

export default function OnboardingCareerTrackView() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const tracks = useCareerTracks();
	const select = useSelectCareerTrack();
	const [choice, setChoice] = useState<string | null>(null);
	const [detailsSlug, setDetailsSlug] = useState<string | null>(null);

	if (journey.isPending || tracks.isPending) return <LoadingState />;
	if (journey.isError || tracks.isError) {
		return (
			<ErrorState
				onRetry={() => (journey.isError ? journey.refetch() : tracks.refetch())}
			/>
		);
	}

	const saved = journey.data.enrollment?.careerTrackSlug ?? null;
	const selected = choice ?? saved;
	const locked = journey.data.diagnostic.status !== "not_started";

	const onContinue = () => {
		if (!selected) {
			toast.error("Select a Career Track to continue.");
			return;
		}
		if (locked || selected === saved) {
			router.push(LEARNER_ROUTES.onboardingProfile);
			return;
		}
		select.mutate(selected, {
			onSuccess: () => router.push(LEARNER_ROUTES.onboardingProfile),
			onError: (error) => toast.error(getErrorMessage(error)),
		});
	};

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow="Step 1 · Career Track"
				title="Which role are you preparing for?"
				description="Your Career Track shapes your Skill Test, Skill-Gap Report and future preparation plan."
			/>
			{locked ? (
				<p className="flex items-start gap-2.5 border-l-2 border-primary bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground">
					<LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					Your Career Track is locked because your Skill Test has started.
				</p>
			) : null}
			<TrackOptionList
				tracks={tracks.data}
				value={selected}
				onChange={setChoice}
				onViewDetails={setDetailsSlug}
				disabled={locked}
			/>
			<OnboardingActions
				onBack={() => router.push(LEARNER_ROUTES.home)}
				backLabel="Overview"
				onContinue={onContinue}
				pending={select.isPending}
				disabled={!selected}
			/>
			<TrackDetailsSheet
				slug={detailsSlug}
				onOpenChange={(open) => !open && setDetailsSlug(null)}
				onSelect={setChoice}
				selectDisabled={locked}
			/>
		</div>
	);
}

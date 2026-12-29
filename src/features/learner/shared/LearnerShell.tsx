"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronRightIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback } from "react";
import { careerQuestClient } from "@/api/clients/learner/career-quest.client";
import { learnerJourneyClient } from "@/api/clients/learner/journey.client";
import { paymentClient } from "@/api/clients/learner/payment.client";
import { scoringClient } from "@/api/clients/learner/scoring.client";
import { sprintClient } from "@/api/clients/learner/sprint.client";
import AppLink from "@/components/shared/AppLink";
import AppShell from "@/components/shells/AppShell";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import {
	learnerKeys,
	useLearnerJourney,
} from "@/features/learner/shared/hooks/use-learner-queries";
import { learnerNavigation } from "@/features/learner/shared/navigation";
import { getLearnerRouteHandle } from "@/features/learner/shared/route-meta";
import type { WorkspaceNavItem } from "@/types/navigation";

const PREFETCH_STALE_TIME_MS = 2 * 60 * 1000;

/** Learner workspace shell composed from the shared multi-role `AppShell`. */
export default function LearnerShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const queryClient = useQueryClient();
	const { user } = useSession();
	const journey = useLearnerJourney();
	const logout = useLogout();

	const learnerId = user?.id;
	const enrollment = journey.data?.enrollment ?? null;
	const enrollmentId = enrollment?.id ?? journey.data?.enrollmentId ?? null;
	const activePaidPass =
		journey.data?.subscriptionSummary?.hasActivePaidPass ??
		journey.data?.subscription?.hasActivePaidPass ??
		false;
	const expiredPass =
		journey.data?.subscriptionSummary?.isPassExpired ??
		journey.data?.subscription?.isPassExpired ??
		false;

	const handleItemPrefetch = useCallback(
		(item: WorkspaceNavItem) => {
			if (!learnerId || !item.href) return;

			if (item.href === LEARNER_ROUTES.home) {
				void queryClient.prefetchQuery({
					queryKey: learnerKeys.journey(learnerId),
					queryFn: () => learnerJourneyClient.getJourney(),
					staleTime: PREFETCH_STALE_TIME_MS,
				});
				return;
			}

			if (!enrollmentId) return;

			switch (item.href) {
				case LEARNER_ROUTES.careerTrack:
					void queryClient.prefetchQuery({
						queryKey: learnerKeys.careerTrackOverview(learnerId, enrollmentId),
						queryFn: () =>
							learnerJourneyClient.getCareerTrackOverview(enrollmentId),
						staleTime: PREFETCH_STALE_TIME_MS,
					});
					break;
				case LEARNER_ROUTES.sprint:
					if (!activePaidPass) return;
					void queryClient.prefetchQuery({
						queryKey: learnerKeys.sprintCurrent(learnerId, enrollmentId),
						queryFn: () => sprintClient.getCurrentWeekSprint(enrollmentId),
						staleTime: PREFETCH_STALE_TIME_MS,
					});
					break;
				case LEARNER_ROUTES.careerQuest:
					if (!activePaidPass) return;
					void queryClient.prefetchQuery({
						queryKey: learnerKeys.careerQuestOverview(learnerId, enrollmentId),
						queryFn: () => careerQuestClient.getOverview(enrollmentId),
						staleTime: PREFETCH_STALE_TIME_MS,
					});
					break;
				case LEARNER_ROUTES.readiness:
					void queryClient.prefetchQuery({
						queryKey: learnerKeys.readiness(learnerId, enrollmentId, 30),
						queryFn: () => scoringClient.getReadiness(enrollmentId, 30),
						staleTime: PREFETCH_STALE_TIME_MS,
					});
					break;
				case LEARNER_ROUTES.achievements:
					void queryClient.prefetchQuery({
						queryKey: learnerKeys.achievements(learnerId, enrollmentId),
						queryFn: () => scoringClient.getAchievementsAndRoad(enrollmentId),
						staleTime: PREFETCH_STALE_TIME_MS,
					});
					break;
				case LEARNER_ROUTES.subscription:
					void queryClient.prefetchQuery({
						queryKey: learnerKeys.subscription(learnerId, enrollmentId),
						queryFn: () => paymentClient.getSubscriptionStatus(enrollmentId),
						staleTime: PREFETCH_STALE_TIME_MS,
					});
					break;
			}
		},
		[activePaidPass, enrollmentId, learnerId, queryClient],
	);

	if (!user) return null;

	const handle = getLearnerRouteHandle(pathname);
	const title = handle.title ?? "Overview";
	const crumbs = handle.crumbs ?? [];
	const planLabel = activePaidPass
		? "3-Month Pass"
		: expiredPass
			? "Pass Expired"
			: enrollment?.accessTier === "free"
				? "Free Plan"
				: undefined;
	const isLocked = (item: WorkspaceNavItem) =>
		item.access === "eligibility" ||
		(item.access === "paid_pass" && !activePaidPass);
	const trackTitle = journey.data?.careerTrack?.title;

	return (
		<AppShell
			user={user}
			onLogout={logout}
			pathname={pathname}
			homeHref={LEARNER_ROUTES.home}
			homeLabel="Pathvani learner overview"
			navLabel="Learner navigation"
			navGroups={learnerNavigation}
			isLocked={isLocked}
			onItemPrefetch={handleItemPrefetch}
			title={title}
			breadcrumbPage={handle.breadcrumbPage}
			crumbs={crumbs}
			accountSubtitle={planLabel}
			profileHref={LEARNER_ROUTES.profile}
			subscriptionHref={LEARNER_ROUTES.subscription}
			settingsHref={LEARNER_ROUTES.settings}
			headerRight={
				trackTitle ? (
					<AppLink
						href={LEARNER_ROUTES.careerTrack}
						title={trackTitle}
						className="hidden max-w-44 items-center gap-2 border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-sidebar-accent/40 md:inline-flex lg:max-w-72"
					>
						<span
							aria-hidden="true"
							className="size-1.5 shrink-0 bg-highlight"
						/>
						<span className="sr-only">Career Track: </span>
						<span className="truncate">{trackTitle}</span>
					</AppLink>
				) : null
			}
			mobileNavHeader={
				trackTitle
					? (close) => (
							<AppLink
								href={LEARNER_ROUTES.careerTrack}
								onClick={close}
								className="flex w-full items-center gap-2 border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-sidebar-accent/40"
							>
								<span
									aria-hidden="true"
									className="size-1.5 shrink-0 bg-highlight"
								/>
								<span className="min-w-0 flex-1 truncate">{trackTitle}</span>
								<ChevronRightIcon
									className="size-3.5 shrink-0 text-muted-foreground"
									aria-hidden="true"
								/>
							</AppLink>
						)
					: undefined
			}
		>
			{children}
		</AppShell>
	);
}

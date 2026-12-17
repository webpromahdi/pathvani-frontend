"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import AppShell from "@/components/shells/AppShell";
import { env } from "@/config/env";
import { LEARNER_ROUTES, ROUTES } from "@/config/routes";
import { useLogout, useLogoutAll } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import { learnerNavigation } from "@/features/learner/shared/navigation";
import { getLearnerRouteHandle } from "@/features/learner/shared/route-meta";
import type { WorkspaceNavItem } from "@/types/navigation";

/** Learner workspace shell composed from the shared multi-role `AppShell`. */
export default function LearnerShell({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { user } = useSession();
	const journey = useLearnerJourney();
	const logout = useLogout();
	const { logoutAll } = useLogoutAll();

	if (!user) return null;

	const handle = getLearnerRouteHandle(pathname);
	const title = handle.title ?? "Overview";
	const crumbs = handle.crumbs ?? [];
	const enrollment = journey.data?.enrollment ?? null;
	const activePaidPass = journey.data?.subscription?.hasActivePaidPass ?? false;
	const expiredPass = journey.data?.subscription?.isPassExpired ?? false;
	const planLabel = activePaidPass
		? "3-Month Pass"
		: expiredPass
			? "Pass expired"
			: enrollment?.accessTier === "free"
				? "Free plan"
				: undefined;
	const isLocked = (item: WorkspaceNavItem) =>
		item.access === "eligibility" ||
		(item.access === "paid_pass" && !activePaidPass);
	const trackTitle = journey.data?.careerTrack?.title;

	return (
		<AppShell
			user={user}
			onLogout={logout}
			onLogoutAll={logoutAll}
			pathname={pathname}
			homeHref={LEARNER_ROUTES.home}
			homeLabel="Pathvani learner overview"
			navLabel="Learner navigation"
			navGroups={learnerNavigation}
			isLocked={isLocked}
			title={title}
			crumbs={crumbs}
			accountSubtitle={planLabel}
			settingsHref={LEARNER_ROUTES.settings}
			headerRight={
				trackTitle ? (
					<AppLink
						href={LEARNER_ROUTES.careerTrack}
						className="hidden items-center gap-2 border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 md:inline-flex"
					>
						<span aria-hidden="true" className="size-1.5 bg-highlight" />
						<span className="sr-only">Career Track: </span>
						{trackTitle}
					</AppLink>
				) : null
			}
			footer={
				<>
					<span>Pathvani prototype · Illustrative data only</span>
					<AppLink href={ROUTES.home} className="hover:text-foreground">
						Public website
					</AppLink>
					{env.enableDevTools ? (
						<AppLink
							href={ROUTES.devScenarios}
							className="font-mono hover:text-foreground"
						>
							Dev: learner scenarios
						</AppLink>
					) : null}
				</>
			}
		>
			{children}
		</AppShell>
	);
}

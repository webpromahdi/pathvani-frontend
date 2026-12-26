"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import AppShell from "@/components/shells/AppShell";
import { ROLE_LABELS } from "@/config/roles";
import { ROUTES } from "@/config/routes";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import {
	type NonLearnerRole,
	ROLE_WORKSPACE_NAV,
} from "@/features/workspace/navigation";

/** Composable role workspace shell for Mentor, Platform Admin, and Recruiter portals. */
export default function RoleWorkspaceShell({
	role,
	children,
}: {
	role: NonLearnerRole;
	children: ReactNode;
}) {
	const pathname = usePathname();
	const { user } = useSession();
	const logout = useLogout();

	if (!user) return null;

	const roleLabel = ROLE_LABELS[role];
	const homeHref = ROUTES.workspace(role);
	const settingsHref = ROUTES.settings(role);
	const profileHref = ROUTES.profile(role);
	const isSettingsRoute =
		pathname === settingsHref || pathname.startsWith(`${settingsHref}/`);

	return (
		<AppShell
			user={user}
			onLogout={logout}
			pathname={pathname}
			homeHref={homeHref}
			homeLabel={`Pathvani ${roleLabel.toLowerCase()} workspace`}
			navLabel={`${roleLabel} navigation`}
			navGroups={ROLE_WORKSPACE_NAV[role]}
			title={isSettingsRoute ? "Settings" : `${roleLabel} Workspace`}
			crumbs={isSettingsRoute ? [{ label: "Account" }] : []}
			accountSubtitle={roleLabel}
			profileHref={profileHref}
			settingsHref={settingsHref}
			headerRight={
				<span className="hidden border px-3 py-1 font-mono text-xs tracking-[0.12em] text-highlight-strong uppercase md:inline-flex">
					{roleLabel}
				</span>
			}
			footer={
				<>
					<span>Pathvani prototype · {roleLabel} workspace</span>
					<AppLink href={ROUTES.home} className="hover:text-foreground">
						Public website
					</AppLink>
				</>
			}
		>
			{children}
		</AppShell>
	);
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import AppearanceSettings from "@/components/shared/AppearanceSettings";
import ProfileSettings from "@/components/shared/ProfileSettings";
import SecuritySettings from "@/components/shared/SecuritySettings";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROUTES } from "@/config/routes";
import {
	useCurrentDeviceLogout,
	useLogoutAll,
} from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import type { NonLearnerRole } from "@/features/workspace/navigation";

const tabs = [
	{ value: "profile", label: "Profile" },
	{ value: "appearance", label: "Appearance" },
	{ value: "security", label: "Security" },
] as const;

export default function RoleSettingsScreen({ role }: { role: NonLearnerRole }) {
	const router = useRouter();
	const params = useSearchParams();
	const { user } = useSession();
	const { logout, isPending: logoutPending } = useCurrentDeviceLogout();
	const { logoutAll, isPending: logoutAllPending } = useLogoutAll();

	if (!user) return null;

	const settingsPath = ROUTES.settings(role);
	const requestedTab = params.get("tab");
	const active = tabs.some((tab) => tab.value === requestedTab)
		? (requestedTab as (typeof tabs)[number]["value"])
		: "profile";

	return (
		<div className="flex flex-col gap-8">
			<WorkspacePageHeader
				eyebrow="Account"
				title="Settings"
				description="Manage your profile, appearance, and account security."
			/>
			<Tabs
				value={active}
				onValueChange={(value) =>
					router.replace(`${settingsPath}?tab=${value}`)
				}
				className="gap-8"
			>
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 border-b p-0"
				>
					{tabs.map((tab) => (
						<TabsTrigger
							key={tab.value}
							value={tab.value}
							className="h-11 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
						>
							{tab.label}
						</TabsTrigger>
					))}
				</TabsList>
				<TabsContent value="profile">
					<ProfileSettings user={user} />
				</TabsContent>
				<TabsContent value="appearance">
					<AppearanceSettings />
				</TabsContent>
				<TabsContent value="security">
					<SecuritySettings
						account={{
							email: user.email,
							emailVerified: Boolean(user.emailVerifiedAt),
							provider: user.provider,
							hasPassword: user.hasPassword,
						}}
						onLogout={logout}
						logoutPending={logoutPending}
						onLogoutAll={logoutAll}
						logoutAllPending={logoutAllPending}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}

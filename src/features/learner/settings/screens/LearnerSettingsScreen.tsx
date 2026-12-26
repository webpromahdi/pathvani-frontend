"use client";

import { useRouter, useSearchParams } from "next/navigation";
import AppLink from "@/components/shared/AppLink";
import { ErrorState } from "@/components/shared/QueryState";
import WorkspaceSkeleton from "@/components/shared/WorkspaceSkeleton";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLogout, useLogoutAll } from "@/features/auth/hooks/use-logout";
import AppearanceSettings from "@/features/learner/settings/components/AppearanceSettings";
import PreferencesSettingsForm from "@/features/learner/settings/components/PreferencesSettingsForm";
import ProfileSettingsForm from "@/features/learner/settings/components/ProfileSettingsForm";
import SecuritySettings from "@/features/learner/settings/components/SecuritySettings";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";

const tabs = [
	{ value: "profile", label: "Profile" },
	{ value: "preferences", label: "Preparation" },
	{ value: "appearance", label: "Appearance" },
	{ value: "security", label: "Security" },
];

export default function LearnerSettingsView() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const logout = useLogout();
	const { logoutAll, isPending: logoutAllPending } = useLogoutAll();
	const params = useSearchParams();
	const active = tabs.some((tab) => tab.value === params.get("tab"))
		? (params.get("tab") as string)
		: "profile";

	if (journey.isPending) return <WorkspaceSkeleton />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	const profile = journey.data.enrollment?.intakeProfile;

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow="Account"
				title="Settings"
				description="Manage your profile, preparation preferences, appearance and account security."
			/>
			<Tabs
				value={active}
				onValueChange={(value) =>
					router.replace(`${LEARNER_ROUTES.settings}?tab=${value}`)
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
					<ProfileSettingsForm learner={journey.data.learner} />
				</TabsContent>
				<TabsContent value="preferences">
					{profile && journey.data.enrollment ? (
						<PreferencesSettingsForm
							enrollmentId={journey.data.enrollment.id}
							profile={profile}
						/>
					) : (
						<div className="flex max-w-xl flex-col gap-4">
							<p className="text-sm/relaxed text-muted-foreground">
								Complete your candidate profile during setup to manage
								preparation preferences here.
							</p>
							<Button asChild variant="outline" size="xl" className="w-fit">
								<AppLink
									href={
										journey.data.enrollment
											? LEARNER_ROUTES.onboardingProfile
											: LEARNER_ROUTES.onboardingTrack
									}
								>
									Continue Setup
								</AppLink>
							</Button>
						</div>
					)}
				</TabsContent>
				<TabsContent value="appearance">
					<AppearanceSettings />
				</TabsContent>
				<TabsContent value="security">
					<SecuritySettings
						account={journey.data.learner}
						onLogout={logout}
						onLogoutAll={logoutAll}
						logoutAllPending={logoutAllPending}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}

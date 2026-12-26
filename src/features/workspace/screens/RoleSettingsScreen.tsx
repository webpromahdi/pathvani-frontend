"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { httpSessionStore } from "@/api/auth-session-store";
import {
	learnerJourneyClient,
	type ProfileUpdateInput,
} from "@/api/clients/learner/journey.client";
import {
	createSessionFromBackendUser,
	type UserAccount,
} from "@/api/contracts/auth";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import SubmitButton from "@/components/shared/SubmitButton";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROUTES } from "@/config/routes";
import { useLogout, useLogoutAll } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import { setAuthenticatedSessionCache } from "@/features/auth/lib/session-cache";
import OptionalLabel from "@/features/learner/onboarding/components/OptionalLabel";
import AppearanceSettings from "@/features/learner/settings/components/AppearanceSettings";
import SecuritySettings from "@/features/learner/settings/components/SecuritySettings";
import type { NonLearnerRole } from "@/features/workspace/navigation";
import { fullNameSchema, optionalPhoneSchema } from "@/lib/validation";

const tabs = [
	{ value: "profile", label: "Profile" },
	{ value: "appearance", label: "Appearance" },
	{ value: "security", label: "Security" },
] as const;

const profileSchema = z.object({
	fullName: fullNameSchema,
	phone: optionalPhoneSchema,
});

function AccountProfileForm({ user }: { user: UserAccount }) {
	const queryClient = useQueryClient();
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
	const initialPhone = user.phone ?? "";

	const updateProfile = useMutation({
		mutationFn: (input: ProfileUpdateInput) =>
			learnerJourneyClient.updateProfile(input),
		onSuccess: (result) => {
			const nextSession = createSessionFromBackendUser(result.rawUser);
			httpSessionStore.setSession(nextSession, { broadcast: true });
			setAuthenticatedSessionCache(queryClient, nextSession);
		},
	});

	const form = useForm({
		defaultValues: {
			fullName: user.fullName,
			phone: initialPhone,
		},
		validators: {
			onSubmit: profileSchema,
		},
		onSubmit: ({ value }) => {
			setServerErrors({});
			const trimmedPhone = value.phone.trim();
			const payload: ProfileUpdateInput = {
				fullName: value.fullName.trim(),
			};

			if (trimmedPhone.length > 0) {
				payload.phone = trimmedPhone;
			} else if (initialPhone.length > 0) {
				payload.phone = null;
			}

			updateProfile.mutate(payload, {
				onSuccess: (result) => {
					form.reset({
						fullName: result.user.fullName,
						phone: result.user.phone ?? "",
					});
					toast.success("Profile updated.");
				},
				onError: (error) => {
					const fieldErrors = getFieldErrors(error);
					if (Object.keys(fieldErrors).length > 0) {
						setServerErrors(fieldErrors);
					}
					toast.error(getErrorMessage(error));
				},
			});
		},
	});

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				void form.handleSubmit();
			}}
			className="flex max-w-xl flex-col gap-8"
		>
			<form.Subscribe selector={(state) => state.values.fullName}>
				{(fullName) => (
					<div className="flex items-center gap-4">
						<InitialsAvatar name={fullName || user.fullName} size="lg" />
						<p className="text-sm/relaxed text-muted-foreground">
							Your initials are shown in place of a profile photo.
						</p>
					</div>
				)}
			</form.Subscribe>
			<FieldGroup className="gap-5">
				<form.Field name="fullName">
					{(field) => {
						const error = getFieldDisplayError(
							field.state.meta,
							form.state.submissionAttempts,
							serverErrors.fullName,
						);
						return (
							<Field data-invalid={error ? true : undefined} className="gap-2">
								<FieldLabel
									htmlFor="workspace-settings-name"
									className="text-sm font-medium text-foreground"
								>
									Full name
								</FieldLabel>
								<Input
									id="workspace-settings-name"
									autoComplete="name"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => {
										field.handleChange(event.target.value);
										if (serverErrors.fullName) {
											setServerErrors((prev) => ({ ...prev, fullName: "" }));
										}
									}}
									aria-invalid={error ? true : undefined}
								/>
								{error ? (
									<FieldError className="text-[13px]">{error}</FieldError>
								) : null}
							</Field>
						);
					}}
				</form.Field>
				<Field className="gap-2">
					<FieldLabel
						htmlFor="workspace-settings-email"
						className="text-sm font-medium text-foreground"
					>
						Email address
					</FieldLabel>
					<Input
						id="workspace-settings-email"
						value={user.email}
						readOnly
						disabled
					/>
					<FieldDescription className="text-[13px]">
						Your sign-in email cannot be changed here.
					</FieldDescription>
				</Field>
				<form.Field name="phone">
					{(field) => {
						const error = getFieldDisplayError(
							field.state.meta,
							form.state.submissionAttempts,
							serverErrors.phone,
						);
						return (
							<Field data-invalid={error ? true : undefined} className="gap-2">
								<FieldLabel
									htmlFor="workspace-settings-phone"
									className="text-sm font-medium text-foreground"
								>
									Phone
									<OptionalLabel />
								</FieldLabel>
								<Input
									id="workspace-settings-phone"
									type="tel"
									autoComplete="tel"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => {
										field.handleChange(event.target.value);
										if (serverErrors.phone) {
											setServerErrors((prev) => ({ ...prev, phone: "" }));
										}
									}}
									aria-invalid={error ? true : undefined}
								/>
								{error ? (
									<FieldError className="text-[13px]">{error}</FieldError>
								) : null}
							</Field>
						);
					}}
				</form.Field>
			</FieldGroup>
			<form.Subscribe selector={(state) => state.isDirty}>
				{(isDirty) => (
					<SubmitButton
						pending={updateProfile.isPending}
						pendingLabel="Saving…"
						disabled={!isDirty}
						className="w-full sm:w-fit sm:px-6"
					>
						Save Changes
					</SubmitButton>
				)}
			</form.Subscribe>
		</form>
	);
}

export default function RoleSettingsScreen({ role }: { role: NonLearnerRole }) {
	const router = useRouter();
	const params = useSearchParams();
	const { user } = useSession();
	const logout = useLogout();
	const { logoutAll, isPending: logoutAllPending } = useLogoutAll();

	if (!user) return null;

	const settingsPath = ROUTES.settings(role);
	const requestedTab = params.get("tab");
	const active = tabs.some((tab) => tab.value === requestedTab)
		? (requestedTab as (typeof tabs)[number]["value"])
		: "profile";

	return (
		<div className="flex flex-col gap-10">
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
					<AccountProfileForm user={user} />
				</TabsContent>
				<TabsContent value="appearance">
					<AppearanceSettings />
				</TabsContent>
				<TabsContent value="security">
					<SecuritySettings
						account={{
							emailVerified: Boolean(user.emailVerifiedAt),
							provider: user.provider,
						}}
						onLogout={logout}
						onLogoutAll={logoutAll}
						logoutAllPending={logoutAllPending}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}

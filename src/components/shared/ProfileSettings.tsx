"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	AlertCircleIcon,
	Loader2Icon,
	LockIcon,
	Trash2Icon,
	UploadIcon,
} from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import {
	type UpdateMyProfileInput,
	userClient,
} from "@/api/clients/user.client";
import type { UserAccount } from "@/api/contracts/auth";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
import AdjustPhotoDialog, {
	type SelectedAvatarFile,
} from "@/components/shared/AdjustPhotoDialog";
import OptionalLabel from "@/components/shared/OptionalLabel";
import SubmitButton from "@/components/shared/SubmitButton";
import UserAvatar from "@/components/shared/UserAvatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import { syncAuthenticatedUserCaches } from "@/features/auth/lib/session-cache";
import {
	AVATAR_ACCEPT_ATTRIBUTE,
	AVATAR_MAX_SIZE_LABEL,
	validateAvatarFile,
} from "@/lib/avatar-validation";
import { fullNameSchema, optionalPhoneSchema } from "@/lib/validation";

const profileSchema = z.object({
	fullName: fullNameSchema,
	phone: optionalPhoneSchema,
});

function ProfilePhotoPanel({ user }: { user: UserAccount }) {
	const queryClient = useQueryClient();
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const [selectedFile, setSelectedFile] = useState<SelectedAvatarFile | null>(
		null,
	);
	const [cropDialogOpen, setCropDialogOpen] = useState(false);
	const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
	const [inlineError, setInlineError] = useState<string | null>(null);
	const [uploadError, setUploadError] = useState<string | null>(null);
	const [removeError, setRemoveError] = useState<string | null>(null);

	// Clean up object URLs on replacement or unmount.
	useEffect(() => {
		const url = selectedFile?.objectUrl;
		return () => {
			if (url) {
				URL.revokeObjectURL(url);
			}
		};
	}, [selectedFile?.objectUrl]);

	const uploadAvatarMutation = useMutation({
		mutationFn: (payload: { blob: Blob; fileName: string }) =>
			userClient.uploadAvatar(payload.blob, payload.fileName),
		onSuccess: (result) => {
			syncAuthenticatedUserCaches(queryClient, result.rawUser);
			setUploadError(null);
			setInlineError(null);
			setCropDialogOpen(false);
			setSelectedFile(null);
			toast.success("Profile photo updated.");
		},
		onError: (error) => {
			const message = getErrorMessage(error);
			setUploadError(message);
			toast.error(message);
		},
	});

	const deleteAvatarMutation = useMutation({
		mutationFn: () => userClient.deleteAvatar(),
		onSuccess: (result) => {
			syncAuthenticatedUserCaches(queryClient, result.rawUser);
			setRemoveError(null);
			setInlineError(null);
			setRemoveDialogOpen(false);
			toast.success("Profile photo removed.");
		},
		onError: (error) => {
			const message = getErrorMessage(error);
			setRemoveError(message);
			toast.error(message);
		},
	});

	const openFilePicker = () => {
		setInlineError(null);
		setRemoveError(null);
		fileInputRef.current?.click();
	};

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		const validation = validateAvatarFile(file);
		if (!validation.valid) {
			setInlineError(validation.message);
			return;
		}

		setInlineError(null);
		setUploadError(null);
		setSelectedFile({
			file,
			mimeType: validation.mimeType,
			objectUrl: URL.createObjectURL(file),
		});
		setCropDialogOpen(true);
	};

	const hasPhoto = Boolean(user.avatarUrl?.trim());
	const isBusy =
		uploadAvatarMutation.isPending || deleteAvatarMutation.isPending;

	return (
		<section
			aria-labelledby="profile-photo-heading"
			className="flex flex-col items-center justify-between border border-border bg-card p-6"
		>
			<div className="flex w-full flex-col items-center gap-6">
				<h2
					id="profile-photo-heading"
					className="w-full text-left text-lg font-semibold tracking-tight text-foreground"
				>
					Profile photo
				</h2>

				<div className="relative my-1">
					<UserAvatar
						name={user.fullName}
						avatarUrl={user.avatarUrl}
						size="xl"
						decorative={false}
						className={
							hasPhoto
								? "border border-border"
								: "bg-brand-purple font-sans text-brand-white dark:bg-primary dark:text-primary-foreground"
						}
					/>
					{deleteAvatarMutation.isPending ? (
						<div
							role="status"
							aria-live="polite"
							className="absolute inset-0 flex items-center justify-center bg-background/70"
						>
							<Loader2Icon
								className="size-6 animate-spin text-primary"
								aria-hidden="true"
							/>
							<span className="sr-only">Removing profile photo…</span>
						</div>
					) : null}
				</div>

				<input
					ref={fileInputRef}
					type="file"
					accept={AVATAR_ACCEPT_ATTRIBUTE}
					onChange={handleFileChange}
					aria-label="Choose a profile photo"
					className="sr-only"
				/>

				<div className="flex w-full flex-col items-center gap-3">
					<div className="flex flex-wrap items-center justify-center gap-2.5">
						<Button
							type="button"
							variant="outline"
							size="lg"
							disabled={isBusy}
							onClick={openFilePicker}
							className="gap-2 px-4 text-sm font-medium"
						>
							<UploadIcon className="size-4" aria-hidden="true" />
							{hasPhoto ? "Change photo" : "Upload photo"}
						</Button>

						{hasPhoto ? (
							<Button
								type="button"
								variant="ghost"
								size="lg"
								disabled={isBusy}
								onClick={() => {
									setRemoveError(null);
									setRemoveDialogOpen(true);
								}}
								className="gap-1.5 px-3 text-sm font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
							>
								<Trash2Icon className="size-4" aria-hidden="true" />
								Remove
							</Button>
						) : null}
					</div>

					<p className="text-center text-xs text-muted-foreground">
						JPG, PNG or WebP · Up to {AVATAR_MAX_SIZE_LABEL}
					</p>
				</div>

				{inlineError ? (
					<Alert variant="destructive" role="alert" className="w-full py-2.5">
						<AlertCircleIcon className="size-4" aria-hidden="true" />
						<AlertDescription className="text-xs">
							{inlineError}
						</AlertDescription>
					</Alert>
				) : null}

				{removeError && !removeDialogOpen ? (
					<Alert variant="destructive" role="alert" className="w-full py-2.5">
						<AlertCircleIcon className="size-4" aria-hidden="true" />
						<AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
							<span>{removeError}</span>
							<Button
								type="button"
								variant="outline"
								size="xs"
								disabled={deleteAvatarMutation.isPending}
								onClick={() => deleteAvatarMutation.mutate()}
							>
								Retry
							</Button>
						</AlertDescription>
					</Alert>
				) : null}
			</div>

			<AdjustPhotoDialog
				open={cropDialogOpen}
				selectedFile={selectedFile}
				isSaving={uploadAvatarMutation.isPending}
				saveError={uploadError}
				onOpenChange={(nextOpen) => {
					setCropDialogOpen(nextOpen);
					if (!nextOpen) {
						setUploadError(null);
						setSelectedFile(null);
					}
				}}
				onConfirmSave={(payload) => {
					setUploadError(null);
					uploadAvatarMutation.mutate(payload);
				}}
				onChooseAnotherFile={() => {
					setCropDialogOpen(false);
					setSelectedFile(null);
					openFilePicker();
				}}
			/>

			<AlertDialog
				open={removeDialogOpen}
				onOpenChange={(nextOpen) => {
					if (deleteAvatarMutation.isPending && !nextOpen) return;
					setRemoveDialogOpen(nextOpen);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove profile photo?</AlertDialogTitle>
						<AlertDialogDescription>
							Your photo will be deleted and your initials will be shown across
							your workspace instead.
						</AlertDialogDescription>
					</AlertDialogHeader>

					{removeError ? (
						<Alert variant="destructive" role="alert" className="py-2.5">
							<AlertCircleIcon className="size-4" aria-hidden="true" />
							<AlertDescription className="text-xs">
								{removeError}
							</AlertDescription>
						</Alert>
					) : null}

					<AlertDialogFooter>
						<AlertDialogCancel disabled={deleteAvatarMutation.isPending}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							disabled={deleteAvatarMutation.isPending}
							onClick={(event) => {
								event.preventDefault();
								setRemoveError(null);
								deleteAvatarMutation.mutate();
							}}
						>
							{deleteAvatarMutation.isPending ? (
								<>
									<Loader2Icon
										className="size-3.5 animate-spin"
										aria-hidden="true"
									/>
									Removing…
								</>
							) : (
								"Remove photo"
							)}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</section>
	);
}

function PersonalInformationForm({ user }: { user: UserAccount }) {
	const queryClient = useQueryClient();
	const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
	const [savedBaseline, setSavedBaseline] = useState({
		fullName: user.fullName,
		phone: user.phone ?? "",
	});

	const updateProfile = useMutation({
		mutationFn: (input: UpdateMyProfileInput) =>
			userClient.updateProfile(input),
		onSuccess: (result) => {
			syncAuthenticatedUserCaches(queryClient, result.rawUser);
		},
	});

	const form = useForm({
		defaultValues: {
			fullName: savedBaseline.fullName,
			phone: savedBaseline.phone,
		},
		validators: {
			onChange: profileSchema,
			onSubmit: profileSchema,
		},
		onSubmit: ({ value }) => {
			setServerErrors({});
			const trimmedName = value.fullName.trim();
			const trimmedPhone = value.phone.trim();
			const payload: UpdateMyProfileInput = {
				fullName: trimmedName,
			};

			if (trimmedPhone.length > 0) {
				payload.phone = trimmedPhone;
			} else if (savedBaseline.phone.trim().length > 0) {
				payload.phone = null;
			}

			updateProfile.mutate(payload, {
				onSuccess: (result) => {
					const nextBaseline = {
						fullName: result.user.fullName,
						phone: result.user.phone ?? "",
					};
					setSavedBaseline(nextBaseline);
					form.reset(nextBaseline);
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

	const handleCancel = () => {
		setServerErrors({});
		form.reset(savedBaseline);
	};

	return (
		<section
			aria-labelledby="personal-info-heading"
			className="flex flex-col border border-border bg-card p-6"
		>
			<h2
				id="personal-info-heading"
				className="text-lg font-semibold tracking-tight text-foreground"
			>
				Personal information
			</h2>

			<form
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					void form.handleSubmit();
				}}
				className="mt-6 flex flex-1 flex-col justify-between gap-6"
			>
				<FieldGroup className="gap-5">
					<form.Field name="fullName">
						{(field) => {
							const error = getFieldDisplayError(
								field.state.meta,
								form.state.submissionAttempts,
								serverErrors.fullName,
							);
							return (
								<Field
									data-invalid={error ? true : undefined}
									className="gap-2"
								>
									<FieldLabel
										htmlFor="settings-full-name"
										className="text-sm font-medium text-foreground"
									>
										Full name
									</FieldLabel>
									<Input
										id="settings-full-name"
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
										className="h-10 text-sm"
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
							htmlFor="settings-email"
							className="text-sm font-medium text-foreground"
						>
							Email address
						</FieldLabel>
						<div className="relative">
							<Input
								id="settings-email"
								value={user.email}
								readOnly
								disabled
								className="h-10 bg-muted/60 pr-10 text-sm text-muted-foreground opacity-100"
							/>
							<LockIcon
								aria-hidden="true"
								className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
							/>
						</div>
						<FieldDescription className="text-[13px]">
							Your sign-in email can&apos;t be changed here.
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
								<Field
									data-invalid={error ? true : undefined}
									className="gap-2"
								>
									<FieldLabel
										htmlFor="settings-phone"
										className="text-sm font-medium text-foreground"
									>
										Phone
										<OptionalLabel />
									</FieldLabel>
									<Input
										id="settings-phone"
										type="tel"
										autoComplete="tel"
										placeholder="+880 1712 345678"
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => {
											field.handleChange(event.target.value);
											if (serverErrors.phone) {
												setServerErrors((prev) => ({ ...prev, phone: "" }));
											}
										}}
										aria-invalid={error ? true : undefined}
										className="h-10 text-sm"
									/>
									{error ? (
										<FieldError className="text-[13px]">{error}</FieldError>
									) : null}
								</Field>
							);
						}}
					</form.Field>
				</FieldGroup>

				<form.Subscribe selector={(state) => state.values}>
					{(values) => {
						const isModified =
							values.fullName.trim() !== savedBaseline.fullName.trim() ||
							values.phone.trim() !== savedBaseline.phone.trim();
						const isValid = profileSchema.safeParse(values).success;
						const canSave = isModified && isValid && !updateProfile.isPending;

						return (
							<div className="flex flex-col-reverse gap-2.5 border-t border-border pt-5 sm:flex-row sm:justify-end">
								<Button
									type="button"
									variant="outline"
									size="lg"
									disabled={!isModified || updateProfile.isPending}
									onClick={handleCancel}
									className="px-5 text-sm font-medium"
								>
									Cancel
								</Button>
								<SubmitButton
									size="lg"
									pending={updateProfile.isPending}
									pendingLabel="Saving…"
									disabled={!canSave}
									className="px-5 text-sm font-semibold"
								>
									Save changes
								</SubmitButton>
							</div>
						);
					}}
				</form.Subscribe>
			</form>
		</section>
	);
}

/**
 * Shared personal Profile Settings section:
 * - Left: Profile photo card (upload / adjust crop / replace / confirmed remove)
 * - Right: Personal information card (full name, read-only email, optional phone)
 * - Stacks cleanly on mobile while preserving unsaved personal info edits across photo actions.
 */
export default function ProfileSettings({ user }: { user: UserAccount }) {
	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(280px,340px)_1fr] lg:items-stretch">
			<ProfilePhotoPanel user={user} />
			<PersonalInformationForm user={user} />
		</div>
	);
}

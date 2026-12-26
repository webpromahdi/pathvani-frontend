"use client";

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import type { Session } from "@/api/contracts/auth";
import { getErrorCode, getErrorMessage, getFieldErrors } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { FieldGroup } from "@/components/ui/field";
import { useAcceptInviteMutation } from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import {
	type AcceptInviteValues,
	acceptInviteSchema,
} from "@/features/auth/schemas";
import NewPasswordFields from "./NewPasswordFields";
import TextField from "./TextField";

export type AcceptInviteFormProps = {
	defaultEmail: string;
	inviteToken: string;
	onActivated: (session: Session) => void;
};

export default function AcceptInviteForm({
	defaultEmail,
	inviteToken,
	onActivated,
}: AcceptInviteFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const mutation = useAcceptInviteMutation();
	const emailProvidedInUrl = defaultEmail.trim().length > 0;

	const form = useForm({
		defaultValues: {
			email: defaultEmail.trim(),
			inviteToken: inviteToken.trim(),
			password: "",
			confirmPassword: "",
		} satisfies AcceptInviteValues,
		validators: {
			onSubmit: acceptInviteSchema,
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			setServerFieldErrors({});
			mutation.mutate(
				{
					email: value.email.trim().toLowerCase(),
					inviteToken: value.inviteToken.trim(),
					password: value.password,
				},
				{
					onSuccess: onActivated,
					onError: (error) => {
						const code = getErrorCode(error);
						const fieldMap = getFieldErrors(error);
						setServerFieldErrors(fieldMap);
						const knownFields = new Set(["email", "password"]);
						const mappedKeys = Object.keys(fieldMap).filter((key) =>
							knownFields.has(key),
						);
						const hasUnmappedError =
							mappedKeys.length === 0 ||
							Object.keys(fieldMap).some((key) => !knownFields.has(key));
						setFormError(
							code === "VALIDATION_ERROR" && !hasUnmappedError
								? null
								: getErrorMessage(error),
						);
					},
				},
			);
		},
	});

	const clearServerField = (key: string) => {
		if (formError) setFormError(null);
		if (serverFieldErrors[key]) {
			setServerFieldErrors((prev) => ({ ...prev, [key]: "" }));
		}
	};

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				void form.handleSubmit();
			}}
			className="flex flex-col gap-6"
		>
			<FormErrorAlert message={formError} />
			<FieldGroup className="gap-5">
				<form.Field name="email">
					{(field) => (
						<TextField
							id="invite-email"
							name={field.name}
							label="Email address"
							type="email"
							autoComplete="email"
							placeholder="name@example.com"
							value={field.state.value}
							readOnly={emailProvidedInUrl}
							disabled={emailProvidedInUrl}
							onBlur={field.handleBlur}
							onChange={(e) => {
								clearServerField("email");
								field.handleChange(e.target.value);
							}}
							error={getFieldDisplayError(
								field.state.meta,
								form.state.submissionAttempts,
								serverFieldErrors.email,
							)}
						/>
					)}
				</form.Field>
				<form.Field name="password">
					{(passwordField) => (
						<form.Field name="confirmPassword">
							{(confirmField) => (
								<NewPasswordFields
									idPrefix="invite"
									passwordLabel="Password"
									confirmLabel="Confirm password"
									passwordField={{
										name: passwordField.name,
										value: passwordField.state.value,
										onChange: (val) => {
											clearServerField("password");
											passwordField.handleChange(val);
										},
										onBlur: passwordField.handleBlur,
										error: getFieldDisplayError(
											passwordField.state.meta,
											form.state.submissionAttempts,
											serverFieldErrors.password,
										),
									}}
									confirmField={{
										name: confirmField.name,
										value: confirmField.state.value,
										onChange: confirmField.handleChange,
										onBlur: confirmField.handleBlur,
										error: getFieldDisplayError(
											confirmField.state.meta,
											form.state.submissionAttempts,
										),
									}}
								/>
							)}
						</form.Field>
					)}
				</form.Field>
			</FieldGroup>
			<SubmitButton
				pending={mutation.isPending}
				pendingLabel="Activating account…"
			>
				Activate Account
			</SubmitButton>
		</form>
	);
}

"use client";

import { useForm } from "@tanstack/react-form";
import { useMemo, useState } from "react";
import type { ChangePasswordResult } from "@/api/contracts/auth";
import { getErrorCode, getErrorMessage, getFieldErrors } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useChangePasswordMutation } from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import {
	type ChangePasswordValues,
	createChangePasswordSchema,
} from "@/features/auth/schemas";
import NewPasswordFields from "./NewPasswordFields";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

type ChangePasswordFormProps = {
	mandatory: boolean;
	onChanged: (result: ChangePasswordResult) => void;
	onCancel?: () => void;
};

export default function ChangePasswordForm({
	mandatory,
	onChanged,
	onCancel,
}: ChangePasswordFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const mutation = useChangePasswordMutation();

	// Backend allows omitting currentPassword when `mustChangePassword === true`.
	const requireCurrentPassword = !mandatory;
	const schema = useMemo(
		() => createChangePasswordSchema(requireCurrentPassword),
		[requireCurrentPassword],
	);

	const form = useForm({
		defaultValues: {
			currentPassword: "",
			password: "",
			confirmPassword: "",
		} satisfies ChangePasswordValues,
		validators: {
			onSubmit: schema,
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			setServerFieldErrors({});
			mutation.mutate(
				{
					currentPassword: value.currentPassword || undefined,
					newPassword: value.password,
				},
				{
					onSuccess: onChanged,
					onError: (error) => {
						const code = getErrorCode(error);
						const fieldMap = { ...getFieldErrors(error) };
						if (
							(code === "INVALID_CURRENT_PASSWORD" ||
								code === "CURRENT_PASSWORD_REQUIRED") &&
							!fieldMap.currentPassword
						) {
							fieldMap.currentPassword = getErrorMessage(error);
						}
						if (code === "SAME_PASSWORD" && !fieldMap.newPassword) {
							fieldMap.newPassword = getErrorMessage(error);
						}
						setServerFieldErrors(fieldMap);
						const knownFields = new Set(["currentPassword", "newPassword"]);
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
				<form.Field name="currentPassword">
					{(field) => {
						const error = getFieldDisplayError(
							field.state.meta,
							form.state.submissionAttempts,
							serverFieldErrors.currentPassword,
						);
						const label = mandatory
							? "Temporary password (optional)"
							: "Current password";
						return (
							<TextField
								id="change-current"
								label={label}
								error={error}
								control={
									<PasswordInput
										id="change-current"
										name={field.name}
										autoComplete="current-password"
										placeholder={
											mandatory ? "Temporary password" : "Current password"
										}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(e) => {
											clearServerField("currentPassword");
											field.handleChange(e.target.value);
										}}
										aria-invalid={error ? true : undefined}
										aria-describedby={
											error ? "change-current-error" : undefined
										}
									/>
								}
							/>
						);
					}}
				</form.Field>
				<form.Field name="password">
					{(passwordField) => (
						<form.Field name="confirmPassword">
							{(confirmField) => (
								<NewPasswordFields
									idPrefix="change"
									passwordField={{
										name: passwordField.name,
										value: passwordField.state.value,
										onChange: (val) => {
											clearServerField("newPassword");
											passwordField.handleChange(val);
										},
										onBlur: passwordField.handleBlur,
										error: getFieldDisplayError(
											passwordField.state.meta,
											form.state.submissionAttempts,
											serverFieldErrors.newPassword,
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
			<div className="flex flex-col gap-3">
				<SubmitButton
					pending={mutation.isPending}
					pendingLabel="Updating password…"
				>
					{mandatory ? "Set Password and Continue" : "Update Password"}
				</SubmitButton>
				{!mandatory && onCancel ? (
					<Button
						type="button"
						variant="ghost"
						size="xl"
						className="w-full font-medium"
						onClick={onCancel}
					>
						Cancel
					</Button>
				) : null}
			</div>
		</form>
	);
}

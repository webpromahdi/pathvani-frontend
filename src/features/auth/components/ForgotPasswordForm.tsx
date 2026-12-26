"use client";

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import type { ForgotPasswordResult } from "@/api/contracts/auth";
import { getErrorCode, getErrorMessage, getFieldErrors } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { useForgotPasswordMutation } from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import {
	type ForgotPasswordValues,
	forgotPasswordSchema,
} from "@/features/auth/schemas";
import TextField from "./TextField";

export default function ForgotPasswordForm({
	onSubmitted,
}: {
	onSubmitted: (result: ForgotPasswordResult) => void;
}) {
	const [formError, setFormError] = useState<string | null>(null);
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const mutation = useForgotPasswordMutation();

	const form = useForm({
		defaultValues: { email: "" } satisfies ForgotPasswordValues,
		validators: {
			onSubmit: forgotPasswordSchema,
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			setServerFieldErrors({});
			mutation.mutate(value.email, {
				onSuccess: (result) => onSubmitted(result),
				onError: (error) => {
					const code = getErrorCode(error);
					const fieldMap = getFieldErrors(error);
					setServerFieldErrors(fieldMap);
					setFormError(
						code === "VALIDATION_ERROR" && fieldMap.email
							? null
							: getErrorMessage(error),
					);
				},
			});
		},
	});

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
			<form.Field name="email">
				{(field) => (
					<TextField
						id="forgot-email"
						name={field.name}
						label="Email address"
						type="email"
						autoComplete="email"
						placeholder="name@example.com"
						value={field.state.value}
						onBlur={field.handleBlur}
						onChange={(e) => {
							if (formError) setFormError(null);
							if (serverFieldErrors.email) {
								setServerFieldErrors((prev) => ({ ...prev, email: "" }));
							}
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
			<SubmitButton pending={mutation.isPending} pendingLabel="Sending code…">
				Send Reset Code
			</SubmitButton>
		</form>
	);
}

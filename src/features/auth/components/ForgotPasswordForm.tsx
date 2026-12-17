"use client";

import { useForm } from "@tanstack/react-form";
import type { ForgotPasswordResult } from "@/api/contracts/auth";
import { getErrorMessage } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { isAuthMockMode } from "@/config/env";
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
	const mutation = useForgotPasswordMutation();

	const form = useForm({
		defaultValues: { email: "" } satisfies ForgotPasswordValues,
		validators: {
			onSubmit: forgotPasswordSchema,
		},
		onSubmit: async ({ value }) => {
			mutation.mutate(value.email, {
				onSuccess: (result) => onSubmitted(result),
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
			<FormErrorAlert
				message={mutation.isError ? getErrorMessage(mutation.error) : null}
			/>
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
						onChange={(e) => field.handleChange(e.target.value)}
						error={getFieldDisplayError(
							field.state.meta,
							form.state.submissionAttempts,
						)}
					/>
				)}
			</form.Field>
			<SubmitButton
				pending={mutation.isPending}
				pendingLabel={isAuthMockMode ? "Sending link…" : "Sending code…"}
			>
				{isAuthMockMode ? "Send Reset Link" : "Send Reset Code"}
			</SubmitButton>
		</form>
	);
}

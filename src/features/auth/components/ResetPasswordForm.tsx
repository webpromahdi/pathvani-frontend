"use client";

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot,
} from "@/components/ui/input-otp";
import { HTTP_OTP_RESEND_SECONDS } from "@/config/auth";
import { isAuthMockMode } from "@/config/env";
import {
	useForgotPasswordMutation,
	useResetPasswordMutation,
} from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import {
	type ResetPasswordMockValues,
	type ResetPasswordValues,
	resetPasswordMockSchema,
	resetPasswordSchema,
} from "@/features/auth/schemas";
import { useCountdown } from "@/hooks/use-countdown";
import NewPasswordFields from "./NewPasswordFields";
import TextField from "./TextField";

const OTP_SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const;

type ResetPasswordFormProps = {
	token?: string;
	defaultEmail?: string;
	onReset: (email?: string) => void;
};

function MockResetPasswordForm({
	token,
	onReset,
}: {
	token: string;
	onReset: (email?: string) => void;
}) {
	const mutation = useResetPasswordMutation();

	const form = useForm({
		defaultValues: {
			password: "",
			confirmPassword: "",
		} satisfies ResetPasswordMockValues,
		validators: {
			onSubmit: resetPasswordMockSchema,
		},
		onSubmit: async ({ value }) => {
			mutation.mutate(
				{ token, newPassword: value.password },
				{ onSuccess: (res) => onReset(res.email) },
			);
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
			<FieldGroup className="gap-5">
				<form.Field name="password">
					{(passwordField) => (
						<form.Field name="confirmPassword">
							{(confirmField) => (
								<NewPasswordFields
									idPrefix="reset"
									passwordField={{
										name: passwordField.name,
										value: passwordField.state.value,
										onChange: passwordField.handleChange,
										onBlur: passwordField.handleBlur,
										error: getFieldDisplayError(
											passwordField.state.meta,
											form.state.submissionAttempts,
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
				pendingLabel="Updating password…"
			>
				Reset Password
			</SubmitButton>
		</form>
	);
}

function HttpResetPasswordForm({
	defaultEmail = "",
	onReset,
}: {
	defaultEmail?: string;
	onReset: (email?: string) => void;
}) {
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const mutation = useResetPasswordMutation();
	const resend = useForgotPasswordMutation();
	const countdown = useCountdown(defaultEmail ? HTTP_OTP_RESEND_SECONDS : 0);

	const form = useForm({
		defaultValues: {
			email: defaultEmail,
			otp: "",
			password: "",
			confirmPassword: "",
		} satisfies ResetPasswordValues,
		validators: {
			onSubmit: resetPasswordSchema,
		},
		onSubmit: async ({ value }) => {
			setServerFieldErrors({});
			mutation.mutate(
				{
					email: value.email.trim().toLowerCase(),
					otp: value.otp.trim(),
					newPassword: value.password,
				},
				{
					onSuccess: (res) => onReset(res.email),
					onError: (error) => {
						setServerFieldErrors(getFieldErrors(error));
					},
				},
			);
		},
	});

	const clearServerField = (key: string) => {
		if (serverFieldErrors[key]) {
			setServerFieldErrors((prev) => ({ ...prev, [key]: "" }));
		}
	};

	const minutes = Math.floor(countdown.seconds / 60);
	const remainingSeconds = countdown.seconds % 60;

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
			<FieldGroup className="gap-5">
				<form.Field name="email">
					{(field) => (
						<TextField
							id="reset-email"
							name={field.name}
							label="Email address"
							type="email"
							autoComplete="email"
							placeholder="name@example.com"
							value={field.state.value}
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
				<form.Field name="otp">
					{(field) => {
						const fieldError = getFieldDisplayError(
							field.state.meta,
							form.state.submissionAttempts,
							serverFieldErrors.otp,
						);
						return (
							<Field
								data-invalid={fieldError ? true : undefined}
								className="gap-2.5"
							>
								<div className="flex items-center justify-between gap-3">
									<FieldLabel
										htmlFor="reset-otp"
										className="text-sm font-semibold text-foreground"
									>
										Reset code
									</FieldLabel>
									{countdown.isRunning ? (
										<span
											aria-live="polite"
											className="font-mono text-xs text-muted-foreground"
										>
											Resend in {minutes}:
											{String(remainingSeconds).padStart(2, "0")}
										</span>
									) : (
										<Button
											type="button"
											variant="link"
											className="h-auto p-0 text-[13px] font-semibold"
											disabled={resend.isPending}
											onClick={() => {
												const email = form.state.values.email.trim();
												if (!email) {
													toast.error("Enter your email address first.");
													return;
												}
												resend.mutate(email, {
													onSuccess: () => {
														countdown.restart(HTTP_OTP_RESEND_SECONDS);
														toast.success(
															"If an eligible account exists, a new reset code has been sent.",
														);
													},
													onError: (err) => toast.error(getErrorMessage(err)),
												});
											}}
										>
											{resend.isPending ? "Sending…" : "Resend code"}
										</Button>
									)}
								</div>
								<InputOTP
									id="reset-otp"
									name={field.name}
									maxLength={6}
									inputMode="numeric"
									pattern="^[0-9]*$"
									autoComplete="one-time-code"
									value={field.state.value}
									onChange={(val) => {
										clearServerField("otp");
										field.handleChange(val);
									}}
									onBlur={field.handleBlur}
									aria-invalid={fieldError ? true : undefined}
									containerClassName="w-full"
								>
									<InputOTPGroup className="w-full">
										{OTP_SLOT_INDICES.map((slotIndex) => (
											<InputOTPSlot
												key={`reset-otp-slot-${slotIndex}`}
												index={slotIndex}
												aria-invalid={fieldError ? true : undefined}
												className="h-12 flex-1 font-mono text-lg sm:h-13"
											/>
										))}
									</InputOTPGroup>
								</InputOTP>
								{fieldError ? (
									<FieldError className="text-[13px]">{fieldError}</FieldError>
								) : null}
							</Field>
						);
					}}
				</form.Field>
				<form.Field name="password">
					{(passwordField) => (
						<form.Field name="confirmPassword">
							{(confirmField) => (
								<NewPasswordFields
									idPrefix="reset"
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
			<SubmitButton
				pending={mutation.isPending}
				pendingLabel="Updating password…"
			>
				Reset Password
			</SubmitButton>
		</form>
	);
}

export default function ResetPasswordForm({
	token = "",
	defaultEmail = "",
	onReset,
}: ResetPasswordFormProps) {
	if (isAuthMockMode) {
		return <MockResetPasswordForm token={token} onReset={onReset} />;
	}
	return (
		<HttpResetPasswordForm defaultEmail={defaultEmail} onReset={onReset} />
	);
}

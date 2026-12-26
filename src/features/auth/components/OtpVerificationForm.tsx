"use client";

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { toast } from "sonner";
import type { PendingVerification, Session } from "@/api/contracts/auth";
import { getErrorCode, getErrorMessage, getFieldErrors } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot,
} from "@/components/ui/input-otp";
import { OTP_RESEND_SECONDS } from "@/config/auth";
import {
	useResendCodeMutation,
	useVerifyEmailMutation,
} from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import { type OtpValues, otpSchema } from "@/features/auth/schemas";
import { useCountdown } from "@/hooks/use-countdown";

const OTP_SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const;

type OtpVerificationFormProps = {
	email: string;
	initialCooldownSeconds?: number;
	onVerified: (session: Session) => void;
	onResent?: (pending: PendingVerification) => void;
};

function getOtpErrorTitle(code: string | null): string {
	switch (code) {
		case "OTP_EXPIRED_OR_INVALID":
			return "Code expired or invalid";
		case "OTP_MAX_ATTEMPTS_EXCEEDED":
			return "Too many attempts";
		case "REGISTRATION_SESSION_EXPIRED":
			return "Registration session expired";
		default:
			return "Verification failed";
	}
}

export default function OtpVerificationForm({
	email,
	initialCooldownSeconds = OTP_RESEND_SECONDS,
	onVerified,
	onResent,
}: OtpVerificationFormProps) {
	const [error, setError] = useState<{ title: string; message: string } | null>(
		null,
	);
	const [serverFieldError, setServerFieldError] = useState<string | undefined>(
		undefined,
	);
	const verify = useVerifyEmailMutation();
	const resend = useResendCodeMutation();
	const countdown = useCountdown(initialCooldownSeconds);

	const form = useForm({
		defaultValues: { code: "" } satisfies OtpValues,
		validators: {
			onSubmit: otpSchema,
		},
		onSubmit: async ({ value }) => {
			setError(null);
			setServerFieldError(undefined);
			verify.mutate(
				{ email, otp: value.code },
				{
					onSuccess: onVerified,
					onError: (err) => {
						const fieldMap = getFieldErrors(err);
						setServerFieldError(fieldMap.otp);
						setError({
							title: getOtpErrorTitle(getErrorCode(err)),
							message: getErrorMessage(err),
						});
						form.reset({ code: "" });
					},
				},
			);
		},
	});

	const onResend = () => {
		resend.mutate(
			{ email },
			{
				onSuccess: (pending) => {
					setError(null);
					form.reset({ code: "" });
					countdown.restart(
						pending.resendAvailableInSeconds ?? OTP_RESEND_SECONDS,
					);
					onResent?.(pending);
					toast.success("A new verification code has been sent.");
				},
				onError: (err) =>
					setError({
						title: "Could not resend code",
						message: getErrorMessage(err),
					}),
			},
		);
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
			<FormErrorAlert title={error?.title} message={error?.message ?? null} />
			<form.Field name="code">
				{(field) => {
					const fieldError = getFieldDisplayError(
						field.state.meta,
						form.state.submissionAttempts,
						serverFieldError,
					);
					return (
						<Field
							data-invalid={fieldError ? true : undefined}
							className="gap-3"
						>
							<FieldLabel
								htmlFor="otp-code"
								className="text-sm font-medium text-foreground"
							>
								Verification code
							</FieldLabel>
							<InputOTP
								id="otp-code"
								name={field.name}
								maxLength={6}
								inputMode="numeric"
								pattern="^[0-9]*$"
								autoComplete="one-time-code"
								value={field.state.value}
								onChange={(val) => {
									if (serverFieldError) setServerFieldError(undefined);
									field.handleChange(val);
								}}
								onBlur={field.handleBlur}
								aria-invalid={fieldError ? true : undefined}
								containerClassName="w-full"
							>
								<InputOTPGroup className="w-full">
									{OTP_SLOT_INDICES.map((slotIndex) => (
										<InputOTPSlot
											key={`otp-slot-${slotIndex}`}
											index={slotIndex}
											aria-invalid={fieldError ? true : undefined}
											className="h-12 flex-1 font-mono text-lg sm:h-14"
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
			<SubmitButton pending={verify.isPending} pendingLabel="Verifying…">
				Verify Email
			</SubmitButton>
			<div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
				<span>Didn&apos;t receive a code?</span>
				{countdown.isRunning ? (
					<span aria-live="polite" className="font-mono text-[13px]">
						Resend in {minutes}:{String(remainingSeconds).padStart(2, "0")}
					</span>
				) : (
					<Button
						type="button"
						variant="link"
						className="h-auto p-0 text-sm font-medium"
						onClick={onResend}
						disabled={resend.isPending}
					>
						{resend.isPending ? "Sending…" : "Resend code"}
					</Button>
				)}
			</div>
		</form>
	);
}

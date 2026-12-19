"use client";

import { useForm } from "@tanstack/react-form";
import { ArrowRightIcon, ShieldCheckIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import type { DemoAccountOption, Session } from "@/api/contracts/auth";
import {
	getErrorCode,
	getErrorMessage,
	getFieldErrors,
	isServiceError,
} from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { FieldGroup } from "@/components/ui/field";
import { ROUTES } from "@/config/routes";
import {
	useDemoLoginMutation,
	useLoginMutation,
} from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import { type LoginValues, loginSchema } from "@/features/auth/schemas";
import { emailSchema } from "@/lib/validation";
import AuthDivider from "./AuthDivider";
import DemoAccountsPanel from "./DemoAccountsPanel";
import GoogleSignInButton from "./GoogleSignInButton";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

const demoLoginSchema = z.object({
	email: emailSchema,
	password: z.string().max(128, "Password is too long."),
});

type LoginFormProps = {
	onSuccess: (session: Session) => void;
	onUnverified: (email: string) => void;
	defaultEmail?: string;
	redirect?: string | null;
	demoAccounts?: DemoAccountOption[];
};

export default function LoginForm({
	onSuccess,
	onUnverified,
	defaultEmail = "",
	redirect,
	demoAccounts = [],
}: LoginFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const [selectedDemoEmail, setSelectedDemoEmail] = useState<string | null>(
		null,
	);
	const passwordInputRef = useRef<HTMLInputElement>(null);
	const login = useLoginMutation();
	const demoLogin = useDemoLoginMutation();

	const isPending = login.isPending || demoLogin.isPending;

	const validationSchema = useMemo(
		() => (selectedDemoEmail ? demoLoginSchema : loginSchema),
		[selectedDemoEmail],
	);

	const handleAuthError = (error: unknown, emailValue: string) => {
		const code = getErrorCode(error);
		if (code === "EMAIL_NOT_VERIFIED" && isServiceError(error)) {
			onUnverified(error.details?.email ?? emailValue);
			return;
		}
		const fieldMap = getFieldErrors(error);
		if (Object.keys(fieldMap).length > 0) {
			setServerFieldErrors(fieldMap);
		}
		setFormError(getErrorMessage(error));
		if (!selectedDemoEmail) {
			form.setFieldValue("password", "");
			passwordInputRef.current?.focus();
		}
	};

	const form = useForm({
		defaultValues: {
			email: defaultEmail,
			password: "",
		} satisfies LoginValues,
		validators: {
			onSubmit: validationSchema,
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			setServerFieldErrors({});

			const normalizedEmail = value.email.trim().toLowerCase();
			const useServerDemoPassword =
				selectedDemoEmail !== null &&
				normalizedEmail === selectedDemoEmail.toLowerCase() &&
				value.password.length === 0;

			if (useServerDemoPassword) {
				demoLogin.mutate(selectedDemoEmail, {
					onSuccess,
					onError: (error) => handleAuthError(error, normalizedEmail),
				});
				return;
			}

			login.mutate(value, {
				onSuccess,
				onError: (error) => handleAuthError(error, normalizedEmail),
			});
		},
	});

	return (
		<div className="flex flex-col gap-5">
			<GoogleSignInButton
				onError={setFormError}
				redirect={redirect}
				disabled={isPending}
			/>
			<AuthDivider />
			<form
				noValidate
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					void form.handleSubmit();
				}}
				className="flex flex-col gap-5"
			>
				<FormErrorAlert message={formError} />
				<FieldGroup className="gap-4">
					<form.Field name="email">
						{(field) => {
							const error = getFieldDisplayError(
								field.state.meta,
								form.state.submissionAttempts,
								serverFieldErrors.email,
							);
							return (
								<TextField
									id="login-email"
									name={field.name}
									label="Email address"
									type="email"
									autoComplete="email"
									placeholder="name@example.com"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(e) => {
										if (serverFieldErrors.email) {
											setServerFieldErrors((prev) => ({ ...prev, email: "" }));
										}
										if (
											selectedDemoEmail &&
											e.target.value.trim().toLowerCase() !==
												selectedDemoEmail.toLowerCase()
										) {
											setSelectedDemoEmail(null);
										}
										field.handleChange(e.target.value);
									}}
									error={error}
								/>
							);
						}}
					</form.Field>
					<form.Field name="password">
						{(field) => {
							const error = getFieldDisplayError(
								field.state.meta,
								form.state.submissionAttempts,
								serverFieldErrors.password,
							);
							const demoPasswordActive =
								selectedDemoEmail !== null && field.state.value.length === 0;

							return (
								<TextField
									id="login-password"
									label="Password"
									error={error}
									labelAction={
										demoPasswordActive ? (
											<span className="inline-flex items-center gap-1 text-xs font-medium text-success">
												<ShieldCheckIcon
													className="size-3.5 shrink-0"
													aria-hidden="true"
												/>
												Demo password configured
											</span>
										) : (
											<AppLink
												href={ROUTES.forgotPassword}
												className="text-[13px] font-semibold text-primary underline-offset-4 hover:underline"
											>
												Forgot password?
											</AppLink>
										)
									}
									control={
										<PasswordInput
											ref={passwordInputRef}
											id="login-password"
											name={field.name}
											autoComplete="current-password"
											placeholder={
												demoPasswordActive
													? "Demo password configured, click Log In"
													: "Enter your password"
											}
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => {
												if (serverFieldErrors.password) {
													setServerFieldErrors((prev) => ({
														...prev,
														password: "",
													}));
												}
												if (selectedDemoEmail && e.target.value.length > 0) {
													setSelectedDemoEmail(null);
												}
												field.handleChange(e.target.value);
											}}
											aria-invalid={error ? true : undefined}
											aria-describedby={
												error ? "login-password-error" : undefined
											}
										/>
									}
								/>
							);
						}}
					</form.Field>
				</FieldGroup>
				<SubmitButton pending={isPending} pendingLabel="Logging in…">
					Log In
					<ArrowRightIcon className="size-4" aria-hidden="true" />
				</SubmitButton>
			</form>
			<DemoAccountsPanel
				accounts={demoAccounts}
				selectedEmail={selectedDemoEmail}
				onSelect={(account) => {
					setFormError(null);
					setServerFieldErrors({});
					setSelectedDemoEmail(account.email);
					form.reset(
						{ email: account.email, password: "" },
						{ keepDefaultValues: true },
					);
				}}
			/>
		</div>
	);
}

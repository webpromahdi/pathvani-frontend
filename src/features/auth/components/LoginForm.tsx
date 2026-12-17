"use client";

import { useForm } from "@tanstack/react-form";
import { ArrowRightIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { Session } from "@/api/contracts/auth";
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
import { useLoginMutation } from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import { type LoginValues, loginSchema } from "@/features/auth/schemas";
import AuthDivider from "./AuthDivider";
import DemoAccountsPanel from "./DemoAccountsPanel";
import GoogleSignInButton from "./GoogleSignInButton";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

type LoginFormProps = {
	onSuccess: (session: Session) => void;
	onUnverified: (email: string) => void;
	defaultEmail?: string;
	redirect?: string | null;
};

export default function LoginForm({
	onSuccess,
	onUnverified,
	defaultEmail = "",
	redirect,
}: LoginFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const passwordInputRef = useRef<HTMLInputElement>(null);
	const login = useLoginMutation();

	const form = useForm({
		defaultValues: {
			email: defaultEmail,
			password: "",
		} satisfies LoginValues,
		validators: {
			onSubmit: loginSchema,
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			setServerFieldErrors({});
			login.mutate(value, {
				onSuccess,
				onError: (error) => {
					const code = getErrorCode(error);
					if (
						(code === "EMAIL_NOT_VERIFIED" || code === "email_not_verified") &&
						isServiceError(error)
					) {
						onUnverified(error.details?.email ?? value.email);
						return;
					}
					const fieldMap = getFieldErrors(error);
					if (Object.keys(fieldMap).length > 0) {
						setServerFieldErrors(fieldMap);
					}
					setFormError(getErrorMessage(error));
					form.setFieldValue("password", "");
					passwordInputRef.current?.focus();
				},
			});
		},
	});

	return (
		<div className="flex flex-col gap-5">
			<GoogleSignInButton
				onSuccess={onSuccess}
				onError={setFormError}
				redirect={redirect}
				disabled={login.isPending}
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
							return (
								<TextField
									id="login-password"
									label="Password"
									error={error}
									labelAction={
										<AppLink
											href={ROUTES.forgotPassword}
											className="text-[13px] font-semibold text-primary underline-offset-4 hover:underline"
										>
											Forgot password?
										</AppLink>
									}
									control={
										<PasswordInput
											ref={passwordInputRef}
											id="login-password"
											name={field.name}
											autoComplete="current-password"
											placeholder="Enter your password"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => {
												if (serverFieldErrors.password) {
													setServerFieldErrors((prev) => ({
														...prev,
														password: "",
													}));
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
				<SubmitButton pending={login.isPending} pendingLabel="Logging in…">
					Log In
					<ArrowRightIcon className="size-4" aria-hidden="true" />
				</SubmitButton>
			</form>
			<DemoAccountsPanel
				onSelect={(account) => {
					setFormError(null);
					setServerFieldErrors({});
					form.reset({ email: account.email, password: account.password });
				}}
			/>
		</div>
	);
}

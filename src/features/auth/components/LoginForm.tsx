"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { Session } from "@/api/contracts/auth";
import { getErrorCode, getErrorMessage, isServiceError } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { FieldGroup } from "@/components/ui/field";
import { ROUTES } from "@/config/routes";
import { useLoginMutation } from "@/features/auth/hooks/use-auth-mutations";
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
};

export default function LoginForm({
	onSuccess,
	onUnverified,
	defaultEmail = "",
}: LoginFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const login = useLoginMutation();
	const form = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: defaultEmail, password: "" },
	});
	const { errors } = form.formState;

	const onSubmit = form.handleSubmit((values) => {
		setFormError(null);
		login.mutate(values, {
			onSuccess,
			onError: (error) => {
				if (
					getErrorCode(error) === "email_not_verified" &&
					isServiceError(error)
				) {
					onUnverified(error.details?.email ?? values.email);
					return;
				}
				setFormError(getErrorMessage(error));
				form.setValue("password", "");
				form.setFocus("password");
			},
		});
	});

	return (
		<div className="flex flex-col gap-5">
			<GoogleSignInButton
				onSuccess={onSuccess}
				onError={setFormError}
				disabled={login.isPending}
			/>
			<AuthDivider />
			<form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
				<FormErrorAlert message={formError} />
				<FieldGroup className="gap-4">
					<TextField
						id="login-email"
						label="Email address"
						type="email"
						autoComplete="email"
						placeholder="name@example.com"
						error={errors.email?.message}
						{...form.register("email")}
					/>
					<TextField
						id="login-password"
						label="Password"
						error={errors.password?.message}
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
								id="login-password"
								autoComplete="current-password"
								placeholder="Enter your password"
								aria-invalid={errors.password ? true : undefined}
								aria-describedby={
									errors.password ? "login-password-error" : undefined
								}
								{...form.register("password")}
							/>
						}
					/>
				</FieldGroup>
				<SubmitButton pending={login.isPending} pendingLabel="Logging in…">
					Log In
					<ArrowRightIcon className="size-4" aria-hidden="true" />
				</SubmitButton>
			</form>
			<DemoAccountsPanel
				onSelect={(account) => {
					setFormError(null);
					form.reset({ email: account.email, password: account.password });
				}}
			/>
		</div>
	);
}

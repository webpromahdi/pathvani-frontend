"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type { PendingVerification, Session } from "@/api/contracts/auth";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Field,
	FieldContent,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { ROUTES } from "@/config/routes";
import { useRegisterMutation } from "@/features/auth/hooks/use-auth-mutations";
import { type RegisterValues, registerSchema } from "@/features/auth/schemas";
import AuthDivider from "./AuthDivider";
import GoogleSignInButton from "./GoogleSignInButton";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

type RegisterFormProps = {
	onRegistered: (pending: PendingVerification) => void;
	onGoogleSuccess: (session: Session) => void;
};

export default function RegisterForm({
	onRegistered,
	onGoogleSuccess,
}: RegisterFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const register = useRegisterMutation();
	const form = useForm<RegisterValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: {
			fullName: "",
			email: "",
			password: "",
			confirmPassword: "",
			acceptTerms: false,
		},
	});
	const { errors } = form.formState;

	const onSubmit = form.handleSubmit(({ fullName, email, password: value }) => {
		setFormError(null);
		register.mutate(
			{ fullName, email, password: value },
			{
				onSuccess: onRegistered,
				onError: (error) => setFormError(getErrorMessage(error)),
			},
		);
	});

	return (
		<div className="flex flex-col gap-5">
			<GoogleSignInButton
				onSuccess={onGoogleSuccess}
				onError={setFormError}
				disabled={register.isPending}
			/>
			<AuthDivider />
			<form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
				<FormErrorAlert message={formError} />
				<FieldGroup className="gap-4">
					<TextField
						id="register-name"
						label="Full name"
						autoComplete="name"
						placeholder="Your full name"
						error={errors.fullName?.message}
						{...form.register("fullName")}
					/>
					<TextField
						id="register-email"
						label="Email address"
						type="email"
						autoComplete="email"
						placeholder="name@example.com"
						error={errors.email?.message}
						{...form.register("email")}
					/>
					<TextField
						id="register-password"
						label="Password"
						error={errors.password?.message}
						control={
							<PasswordInput
								id="register-password"
								autoComplete="new-password"
								placeholder="Create a password"
								aria-invalid={errors.password ? true : undefined}
								aria-describedby={
									errors.password ? "register-password-error" : undefined
								}
								{...form.register("password")}
							/>
						}
					/>
					<TextField
						id="register-confirm"
						label="Confirm password"
						error={errors.confirmPassword?.message}
						control={
							<PasswordInput
								id="register-confirm"
								autoComplete="new-password"
								placeholder="Repeat your password"
								aria-invalid={errors.confirmPassword ? true : undefined}
								aria-describedby={
									errors.confirmPassword ? "register-confirm-error" : undefined
								}
								{...form.register("confirmPassword")}
							/>
						}
					/>
					<Controller
						control={form.control}
						name="acceptTerms"
						render={({ field }) => (
							<Field
								orientation="horizontal"
								data-invalid={errors.acceptTerms ? true : undefined}
								className="items-start gap-2.5 pt-0.5"
							>
								<Checkbox
									id="register-terms"
									checked={field.value}
									onCheckedChange={(checked) =>
										field.onChange(checked === true)
									}
									onBlur={field.onBlur}
									ref={field.ref}
									aria-invalid={errors.acceptTerms ? true : undefined}
									aria-describedby={
										errors.acceptTerms ? "register-terms-error" : undefined
									}
									className="mt-0.5 bg-background"
								/>
								<FieldContent className="gap-1">
									<FieldLabel
										htmlFor="register-terms"
										className="block cursor-pointer text-[13px]/snug font-normal text-foreground/80"
									>
										I agree to the{" "}
										<AppLink
											href={ROUTES.terms}
											className="font-semibold text-primary underline underline-offset-4 hover:text-primary-strong"
										>
											Terms of Service
										</AppLink>{" "}
										and acknowledge the{" "}
										<AppLink
											href={ROUTES.privacy}
											className="font-semibold text-primary underline underline-offset-4 hover:text-primary-strong"
										>
											Privacy Policy
										</AppLink>
										.
									</FieldLabel>
									{errors.acceptTerms ? (
										<FieldError
											id="register-terms-error"
											className="text-[13px]/snug"
										>
											{errors.acceptTerms.message}
										</FieldError>
									) : null}
								</FieldContent>
							</Field>
						)}
					/>
				</FieldGroup>
				<SubmitButton
					pending={register.isPending}
					pendingLabel="Creating account…"
				>
					Create Account
					<ArrowRightIcon className="size-4" aria-hidden="true" />
				</SubmitButton>
			</form>
		</div>
	);
}

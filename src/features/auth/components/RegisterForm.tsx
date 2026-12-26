"use client";

import { useForm } from "@tanstack/react-form";
import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";
import type { PendingVerification } from "@/api/contracts/auth";
import { getErrorCode, getErrorMessage, getFieldErrors } from "@/api/errors";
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
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import { type RegisterValues, registerSchema } from "@/features/auth/schemas";
import AuthDivider from "./AuthDivider";
import GoogleSignInButton from "./GoogleSignInButton";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

type RegisterFormProps = {
	onRegistered: (pending: PendingVerification) => void;
};

export default function RegisterForm({ onRegistered }: RegisterFormProps) {
	const [formError, setFormError] = useState<string | null>(null);
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const register = useRegisterMutation();

	const defaultValues: RegisterValues = {
		fullName: "",
		email: "",
		phone: "",
		password: "",
		confirmPassword: "",
		acceptTerms: false,
	};

	const form = useForm({
		defaultValues,
		validators: {
			onSubmit: registerSchema,
		},
		onSubmit: async ({ value }) => {
			setFormError(null);
			setServerFieldErrors({});
			const trimmedPhone = value.phone.trim();
			register.mutate(
				{
					fullName: value.fullName.trim(),
					email: value.email.trim().toLowerCase(),
					password: value.password,
					...(trimmedPhone ? { phone: trimmedPhone } : {}),
				},
				{
					onSuccess: (pending) => {
						form.reset();
						onRegistered(pending);
					},
					onError: (error) => {
						const code = getErrorCode(error);
						const fieldMap = { ...getFieldErrors(error) };
						if (code === "EMAIL_ALREADY_REGISTERED" && !fieldMap.email) {
							fieldMap.email = getErrorMessage(error);
						}
						if (code === "PHONE_ALREADY_REGISTERED" && !fieldMap.phone) {
							fieldMap.phone = getErrorMessage(error);
						}
						setServerFieldErrors(fieldMap);
						const knownFields = new Set([
							"fullName",
							"email",
							"phone",
							"password",
						]);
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
		if (serverFieldErrors[key]) {
			setServerFieldErrors((prev) => ({ ...prev, [key]: "" }));
		}
	};

	return (
		<div className="flex flex-col gap-5">
			<GoogleSignInButton
				onError={setFormError}
				disabled={register.isPending}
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
					<form.Field name="fullName">
						{(field) => (
							<TextField
								id="register-name"
								name={field.name}
								label="Full name"
								autoComplete="name"
								placeholder="Your full name"
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(e) => {
									clearServerField("fullName");
									field.handleChange(e.target.value);
								}}
								error={getFieldDisplayError(
									field.state.meta,
									form.state.submissionAttempts,
									serverFieldErrors.fullName,
								)}
							/>
						)}
					</form.Field>
					<form.Field name="email">
						{(field) => (
							<TextField
								id="register-email"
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
					<form.Field name="phone">
						{(field) => (
							<TextField
								id="register-phone"
								name={field.name}
								label="Phone number (optional)"
								type="tel"
								autoComplete="tel"
								placeholder="+880 1712-345678"
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(e) => {
									clearServerField("phone");
									field.handleChange(e.target.value);
								}}
								error={getFieldDisplayError(
									field.state.meta,
									form.state.submissionAttempts,
									serverFieldErrors.phone,
								)}
							/>
						)}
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
									id="register-password"
									label="Password"
									error={error}
									control={
										<PasswordInput
											id="register-password"
											name={field.name}
											autoComplete="new-password"
											placeholder="Create a password"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => {
												clearServerField("password");
												field.handleChange(e.target.value);
											}}
											aria-invalid={error ? true : undefined}
											aria-describedby={
												error ? "register-password-error" : undefined
											}
										/>
									}
								/>
							);
						}}
					</form.Field>
					<form.Field name="confirmPassword">
						{(field) => {
							const error = getFieldDisplayError(
								field.state.meta,
								form.state.submissionAttempts,
							);
							return (
								<TextField
									id="register-confirm"
									label="Confirm password"
									error={error}
									control={
										<PasswordInput
											id="register-confirm"
											name={field.name}
											autoComplete="new-password"
											placeholder="Repeat your password"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
											aria-invalid={error ? true : undefined}
											aria-describedby={
												error ? "register-confirm-error" : undefined
											}
										/>
									}
								/>
							);
						}}
					</form.Field>
					<form.Field name="acceptTerms">
						{(field) => {
							const error = getFieldDisplayError(
								field.state.meta,
								form.state.submissionAttempts,
							);
							return (
								<Field
									orientation="horizontal"
									data-invalid={error ? true : undefined}
									className="items-start gap-2.5 pt-0.5"
								>
									<Checkbox
										id="register-terms"
										name={field.name}
										checked={field.state.value}
										onCheckedChange={(checked) =>
											field.handleChange(checked === true)
										}
										onBlur={field.handleBlur}
										aria-invalid={error ? true : undefined}
										aria-describedby={
											error ? "register-terms-error" : undefined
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
										{error ? (
											<FieldError
												id="register-terms-error"
												className="text-[13px]/snug"
											>
												{error}
											</FieldError>
										) : null}
									</FieldContent>
								</Field>
							);
						}}
					</form.Field>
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

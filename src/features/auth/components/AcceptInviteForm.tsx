"use client";

import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import type { PublicInvitation, Session } from "@/api/contracts/auth";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { FieldGroup } from "@/components/ui/field";
import { useAcceptInviteMutation } from "@/features/auth/hooks/use-auth-mutations";
import { getFieldDisplayError } from "@/features/auth/lib/form-errors";
import {
	type AcceptInviteHttpValues,
	type AcceptInviteMockValues,
	acceptInviteHttpSchema,
	acceptInviteMockSchema,
} from "@/features/auth/schemas";
import NewPasswordFields from "./NewPasswordFields";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

type MockAcceptInviteFormProps = {
	mode: "mock";
	invitation: PublicInvitation;
	onActivated: (session: Session) => void;
};

type HttpAcceptInviteFormProps = {
	mode: "http";
	defaultEmail: string;
	inviteToken: string;
	onActivated: (session: Session) => void;
};

export type AcceptInviteFormProps =
	| MockAcceptInviteFormProps
	| HttpAcceptInviteFormProps;

function MockAcceptInviteForm({
	invitation,
	onActivated,
}: {
	invitation: PublicInvitation;
	onActivated: (session: Session) => void;
}) {
	const mutation = useAcceptInviteMutation();

	const form = useForm({
		defaultValues: {
			fullName: invitation.fullName,
			temporaryPassword: "",
		} satisfies AcceptInviteMockValues,
		validators: {
			onSubmit: acceptInviteMockSchema,
		},
		onSubmit: async ({ value }) => {
			mutation.mutate(
				{ token: invitation.token, ...value },
				{ onSuccess: onActivated },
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
				<TextField
					id="invite-email"
					label="Email address"
					value={invitation.email}
					readOnly
					disabled
				/>
				<form.Field name="fullName">
					{(field) => (
						<TextField
							id="invite-name"
							name={field.name}
							label="Full name"
							autoComplete="name"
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
				<form.Field name="temporaryPassword">
					{(field) => {
						const error = getFieldDisplayError(
							field.state.meta,
							form.state.submissionAttempts,
						);
						return (
							<TextField
								id="invite-temp"
								label="Temporary password"
								error={error}
								hint={
									<p className="text-[13px] text-muted-foreground">
										Use the temporary password included in your invitation
										email. You&apos;ll set a new password next.
									</p>
								}
								control={
									<PasswordInput
										id="invite-temp"
										name={field.name}
										autoComplete="one-time-code"
										placeholder="Temporary password"
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
										aria-invalid={error ? true : undefined}
										aria-describedby={error ? "invite-temp-error" : undefined}
									/>
								}
							/>
						);
					}}
				</form.Field>
			</FieldGroup>
			<SubmitButton
				pending={mutation.isPending}
				pendingLabel="Activating account…"
			>
				Activate Account
			</SubmitButton>
		</form>
	);
}

function HttpAcceptInviteForm({
	defaultEmail,
	inviteToken,
	onActivated,
}: {
	defaultEmail: string;
	inviteToken: string;
	onActivated: (session: Session) => void;
}) {
	const [serverFieldErrors, setServerFieldErrors] = useState<
		Record<string, string>
	>({});
	const mutation = useAcceptInviteMutation();
	const emailProvidedInUrl = defaultEmail.trim().length > 0;

	const form = useForm({
		defaultValues: {
			email: defaultEmail.trim(),
			inviteToken: inviteToken.trim(),
			password: "",
			confirmPassword: "",
		} satisfies AcceptInviteHttpValues,
		validators: {
			onSubmit: acceptInviteHttpSchema,
		},
		onSubmit: async ({ value }) => {
			setServerFieldErrors({});
			mutation.mutate(
				{
					email: value.email.trim().toLowerCase(),
					inviteToken: value.inviteToken.trim(),
					password: value.password,
				},
				{
					onSuccess: onActivated,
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
							id="invite-email"
							name={field.name}
							label="Email address"
							type="email"
							autoComplete="email"
							placeholder="name@example.com"
							value={field.state.value}
							readOnly={emailProvidedInUrl}
							disabled={emailProvidedInUrl}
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
				<form.Field name="password">
					{(passwordField) => (
						<form.Field name="confirmPassword">
							{(confirmField) => (
								<NewPasswordFields
									idPrefix="invite"
									passwordLabel="Password"
									confirmLabel="Confirm password"
									passwordField={{
										name: passwordField.name,
										value: passwordField.state.value,
										onChange: (val) => {
											clearServerField("password");
											passwordField.handleChange(val);
										},
										onBlur: passwordField.handleBlur,
										error: getFieldDisplayError(
											passwordField.state.meta,
											form.state.submissionAttempts,
											serverFieldErrors.password,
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
				pendingLabel="Activating account…"
			>
				Activate Account
			</SubmitButton>
		</form>
	);
}

export default function AcceptInviteForm(props: AcceptInviteFormProps) {
	if (props.mode === "mock") {
		return (
			<MockAcceptInviteForm
				invitation={props.invitation}
				onActivated={props.onActivated}
			/>
		);
	}
	return (
		<HttpAcceptInviteForm
			defaultEmail={props.defaultEmail}
			inviteToken={props.inviteToken}
			onActivated={props.onActivated}
		/>
	);
}

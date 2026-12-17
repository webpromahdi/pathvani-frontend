"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { PublicInvitation, Session } from "@/api/contracts/auth";
import { getErrorMessage } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { FieldGroup } from "@/components/ui/field";
import { useAcceptInviteMutation } from "@/features/auth/hooks/use-auth-mutations";
import {
	type AcceptInviteValues,
	acceptInviteSchema,
} from "@/features/auth/schemas";
import PasswordInput from "./PasswordInput";
import TextField from "./TextField";

type AcceptInviteFormProps = {
	invitation: PublicInvitation;
	onActivated: (session: Session) => void;
};

export default function AcceptInviteForm({
	invitation,
	onActivated,
}: AcceptInviteFormProps) {
	const mutation = useAcceptInviteMutation();
	const form = useForm<AcceptInviteValues>({
		resolver: zodResolver(acceptInviteSchema),
		defaultValues: { fullName: invitation.fullName, temporaryPassword: "" },
	});
	const { errors } = form.formState;

	const onSubmit = form.handleSubmit((values) =>
		mutation.mutate(
			{ token: invitation.token, ...values },
			{ onSuccess: onActivated },
		),
	);

	return (
		<form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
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
				<TextField
					id="invite-name"
					label="Full name"
					autoComplete="name"
					error={errors.fullName?.message}
					{...form.register("fullName")}
				/>
				<TextField
					id="invite-temp"
					label="Temporary password"
					error={errors.temporaryPassword?.message}
					hint={
						<p className="text-[13px] text-muted-foreground">
							Use the temporary password included in your invitation email.
							You&apos;ll set a new password next.
						</p>
					}
					control={
						<PasswordInput
							id="invite-temp"
							autoComplete="one-time-code"
							placeholder="Temporary password"
							aria-invalid={errors.temporaryPassword ? true : undefined}
							aria-describedby={
								errors.temporaryPassword ? "invite-temp-error" : undefined
							}
							{...form.register("temporaryPassword")}
						/>
					}
				/>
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

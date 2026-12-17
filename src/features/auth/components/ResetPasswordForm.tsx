"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { getErrorMessage } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import SubmitButton from "@/components/shared/SubmitButton";
import { FieldGroup } from "@/components/ui/field";
import { useResetPasswordMutation } from "@/features/auth/hooks/use-auth-mutations";
import {
	type ResetPasswordValues,
	resetPasswordSchema,
} from "@/features/auth/schemas";
import NewPasswordFields from "./NewPasswordFields";

export default function ResetPasswordForm({
	token,
	onReset,
}: {
	token: string;
	onReset: () => void;
}) {
	const mutation = useResetPasswordMutation();
	const form = useForm<ResetPasswordValues>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { password: "", confirmPassword: "" },
	});

	const onSubmit = form.handleSubmit(({ password }) =>
		mutation.mutate({ token, password }, { onSuccess: onReset }),
	);

	return (
		<form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
			<FormErrorAlert
				message={mutation.isError ? getErrorMessage(mutation.error) : null}
			/>
			<FieldGroup className="gap-5">
				<NewPasswordFields
					idPrefix="reset"
					register={form.register}
					errors={form.formState.errors}
					password={form.watch("password")}
				/>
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

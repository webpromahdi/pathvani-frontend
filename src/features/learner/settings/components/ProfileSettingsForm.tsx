"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import type { Learner } from "@/api/contracts/learner/learner";
import { getErrorMessage } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import SubmitButton from "@/components/shared/SubmitButton";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import OptionalLabel from "@/features/learner/onboarding/components/OptionalLabel";
import { useUpdateLearnerProfile } from "@/features/learner/shared/hooks/use-learner-mutations";
import { fullNameSchema } from "@/lib/validation";

const schema = z.object({
	fullName: fullNameSchema,
	phone: z
		.string()
		.trim()
		.regex(/^[+\d\s-]{0,20}$/, "Use digits, spaces, + or - only.")
		.optional(),
	city: z.string().trim().max(60, "Keep this under 60 characters.").optional(),
});

type Values = z.infer<typeof schema>;

export default function ProfileSettingsForm({ learner }: { learner: Learner }) {
	const update = useUpdateLearnerProfile();
	const form = useForm<Values>({
		resolver: zodResolver(schema),
		defaultValues: {
			fullName: learner.fullName,
			phone: learner.personal.phone ?? "",
			city: learner.personal.city ?? "",
		},
	});
	const { errors, isDirty } = form.formState;

	const onSubmit = form.handleSubmit((values) =>
		update.mutate(values, {
			onSuccess: () => {
				form.reset(values);
				toast.success("Profile updated.");
			},
			onError: (error) => toast.error(getErrorMessage(error)),
		}),
	);

	return (
		<form
			noValidate
			onSubmit={onSubmit}
			className="flex max-w-xl flex-col gap-8"
		>
			<div className="flex items-center gap-4">
				<InitialsAvatar
					name={form.watch("fullName") || learner.fullName}
					size="lg"
				/>
				<p className="text-sm/relaxed text-muted-foreground">
					Your initials are shown in place of a profile photo.
				</p>
			</div>
			<FieldGroup className="gap-5">
				<Field
					data-invalid={errors.fullName ? true : undefined}
					className="gap-2"
				>
					<FieldLabel
						htmlFor="settings-name"
						className="text-sm font-medium text-foreground"
					>
						Full name
					</FieldLabel>
					<Input
						id="settings-name"
						autoComplete="name"
						aria-invalid={errors.fullName ? true : undefined}
						{...form.register("fullName")}
					/>
					{errors.fullName ? (
						<FieldError className="text-[13px]">
							{errors.fullName.message}
						</FieldError>
					) : null}
				</Field>
				<Field className="gap-2">
					<FieldLabel
						htmlFor="settings-email"
						className="text-sm font-medium text-foreground"
					>
						Email address
					</FieldLabel>
					<Input id="settings-email" value={learner.email} readOnly disabled />
					<FieldDescription className="text-[13px]">
						Your sign-in email can&apos;t be changed in this prototype.
					</FieldDescription>
				</Field>
				<div className="grid gap-5 sm:grid-cols-2">
					<Field
						data-invalid={errors.phone ? true : undefined}
						className="gap-2"
					>
						<FieldLabel
							htmlFor="settings-phone"
							className="text-sm font-medium text-foreground"
						>
							Phone
							<OptionalLabel />
						</FieldLabel>
						<Input
							id="settings-phone"
							type="tel"
							autoComplete="tel"
							{...form.register("phone")}
						/>
						{errors.phone ? (
							<FieldError className="text-[13px]">
								{errors.phone.message}
							</FieldError>
						) : null}
					</Field>
					<Field
						data-invalid={errors.city ? true : undefined}
						className="gap-2"
					>
						<FieldLabel
							htmlFor="settings-city"
							className="text-sm font-medium text-foreground"
						>
							City
							<OptionalLabel />
						</FieldLabel>
						<Input
							id="settings-city"
							autoComplete="address-level2"
							{...form.register("city")}
						/>
						{errors.city ? (
							<FieldError className="text-[13px]">
								{errors.city.message}
							</FieldError>
						) : null}
					</Field>
				</div>
			</FieldGroup>
			<SubmitButton
				pending={update.isPending}
				pendingLabel="Saving…"
				disabled={!isDirty}
				className="w-full sm:w-fit sm:px-6"
			>
				Save Changes
			</SubmitButton>
		</form>
	);
}

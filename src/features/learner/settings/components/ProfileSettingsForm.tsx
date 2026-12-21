"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import type { Learner } from "@/api/contracts/learner/learner";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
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
		.refine(
			(val) => val.length === 0 || /^\+?[0-9\s\-()]{7,32}$/.test(val),
			"Enter a valid phone number (7–32 digits, spaces, +, -, or parentheses).",
		)
		.optional(),
	city: z
		.string()
		.trim()
		.max(120, "Keep this under 120 characters.")
		.optional(),
});

type Values = z.infer<typeof schema>;

export default function ProfileSettingsForm({ learner }: { learner: Learner }) {
	const update = useUpdateLearnerProfile();
	const initialPhone = learner.personal.phone ?? "";
	const initialCity = learner.personal.city ?? "";

	const form = useForm<Values>({
		resolver: zodResolver(schema),
		defaultValues: {
			fullName: learner.fullName,
			phone: initialPhone,
			city: initialCity,
		},
	});
	const { errors, isDirty } = form.formState;

	const onSubmit = form.handleSubmit((values) => {
		const trimmedPhone = (values.phone ?? "").trim();
		const trimmedCity = (values.city ?? "").trim();
		const payload: {
			fullName: string;
			phone?: string | null;
			city: string;
		} = {
			fullName: values.fullName.trim(),
			city: trimmedCity,
		};

		if (trimmedPhone.length > 0) {
			payload.phone = trimmedPhone;
		} else if (initialPhone.length > 0) {
			payload.phone = null;
		}

		update.mutate(payload, {
			onSuccess: (result) => {
				form.reset({
					fullName: result.user.fullName,
					phone: result.user.phone ?? "",
					city: trimmedCity,
				});
				toast.success("Profile updated.");
			},
			onError: (error) => {
				const fieldErrors = getFieldErrors(error);
				if (fieldErrors.fullName) {
					form.setError("fullName", { message: fieldErrors.fullName });
				}
				if (fieldErrors.phone) {
					form.setError("phone", { message: fieldErrors.phone });
				}
				if (fieldErrors["profile.city"] || fieldErrors.city) {
					form.setError("city", {
						message: fieldErrors["profile.city"] ?? fieldErrors.city,
					});
				}
				toast.error(getErrorMessage(error));
			},
		});
	});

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
						Your sign-in email cannot be changed here.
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
							aria-invalid={errors.phone ? true : undefined}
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
							aria-invalid={errors.city ? true : undefined}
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

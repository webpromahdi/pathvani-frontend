"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClockIcon, InfoIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type {
	RefundEligibilityEvaluation,
	SanitizedPaymentRecord,
} from "@/api/contracts/learner/subscription";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
import SubmitButton from "@/components/shared/SubmitButton";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRequestRefund } from "@/features/learner/subscription/hooks/use-subscription";
import { getRefundStatusLabel } from "@/features/learner/subscription/lib/payment-labels";
import {
	type RefundRequestFormValues,
	refundRequestFormSchema,
} from "@/features/learner/subscription/schemas";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

type RefundRequestSectionProps = {
	payment: SanitizedPaymentRecord;
	eligibility: RefundEligibilityEvaluation;
	onSubmitted?: () => void;
};

/**
 * Displays backend-aligned refund eligibility rules, existing refund request status,
 * and allows submitting a refund request for Platform Admin review.
 */
export default function RefundRequestSection({
	payment,
	eligibility,
	onSubmitted,
}: RefundRequestSectionProps) {
	const requestRefund = useRequestRefund();
	const cutoffReached =
		!eligibility.eligible && eligibility.canRequestServiceFailureReview;

	const form = useForm<RefundRequestFormValues>({
		resolver: zodResolver(refundRequestFormSchema),
		defaultValues: {
			reason: "",
			serviceFailureClaim: cutoffReached,
		},
	});

	const existing = payment.refundRequest;

	if (existing) {
		return (
			<div className="flex flex-col gap-3 border bg-surface p-4 text-sm">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="font-semibold text-foreground">Refund request status</p>
					<span className="inline-flex items-center gap-1.5 border border-warning/40 bg-warning/5 px-2 py-0.5 font-mono text-[11px] font-medium text-warning">
						<ClockIcon className="size-3" aria-hidden="true" />
						{getRefundStatusLabel(existing.status)}
					</span>
				</div>
				<dl className="divide-y border-t text-xs">
					<div className="flex justify-between gap-4 py-2">
						<dt className="text-muted-foreground">Submitted</dt>
						<dd className="font-mono text-foreground">
							{formatIsoTimestampInDhaka(existing.requestedAt)}
						</dd>
					</div>
					<div className="flex justify-between gap-4 py-2">
						<dt className="text-muted-foreground">
							Completed pro interviews at request
						</dt>
						<dd className="font-mono text-foreground">
							{existing.completedProInterviewsAtRequest} /{" "}
							{existing.refundCutoff}
						</dd>
					</div>
					<div className="flex flex-col gap-1 py-2">
						<dt className="text-muted-foreground">Submitted reason</dt>
						<dd className="text-foreground">{existing.reason}</dd>
					</div>
					{existing.resolutionNote ? (
						<div className="flex flex-col gap-1 py-2">
							<dt className="text-muted-foreground">Review note</dt>
							<dd className="text-foreground">{existing.resolutionNote}</dd>
						</div>
					) : null}
				</dl>
				<p className="text-xs/relaxed text-muted-foreground">
					Refund requests are reviewed by Pathvani Platform Admin under the
					3-Month Pass refund policy.
				</p>
			</div>
		);
	}

	if (payment.status !== "completed") {
		return (
			<p className="border bg-surface p-4 text-xs/relaxed text-muted-foreground">
				Only settled (completed) 3-Month Pass payments are eligible for refund
				requests.
			</p>
		);
	}

	if (!eligibility.eligible && !eligibility.canRequestServiceFailureReview) {
		return (
			<div className="flex gap-2.5 border bg-surface p-4 text-xs/relaxed text-muted-foreground">
				<InfoIcon
					className="mt-0.5 size-4 shrink-0 text-primary"
					aria-hidden="true"
				/>
				<p>{eligibility.reason}</p>
			</div>
		);
	}

	const { errors } = form.formState;

	const onSubmit = form.handleSubmit((values) => {
		if (cutoffReached && !values.serviceFailureClaim) {
			form.setError("serviceFailureClaim", {
				message:
					"Standard refund cutoff was reached. Confirm this is a Pathvani service-delivery failure review request.",
			});
			return;
		}

		requestRefund.mutate(
			{
				paymentId: payment.id,
				input: {
					reason: values.reason,
					serviceFailureClaim: values.serviceFailureClaim,
				},
			},
			{
				onSuccess: () => {
					toast.success("Refund request submitted for Platform Admin review.");
					form.reset();
					onSubmitted?.();
				},
				onError: (error) => {
					const fieldErrors = getFieldErrors(error);
					if (fieldErrors.reason) {
						form.setError("reason", { message: fieldErrors.reason });
					}
					if (fieldErrors.serviceFailureClaim) {
						form.setError("serviceFailureClaim", {
							message: fieldErrors.serviceFailureClaim,
						});
					}
					toast.error(getErrorMessage(error));
				},
			},
		);
	});

	return (
		<form
			noValidate
			onSubmit={onSubmit}
			className="flex flex-col gap-4 border bg-surface p-4"
		>
			<div className="flex flex-col gap-1">
				<p className="text-sm font-semibold text-foreground">
					Request a refund review
				</p>
				<p className="text-xs/relaxed text-muted-foreground">
					{eligibility.reason}
				</p>
			</div>

			<Field
				data-invalid={errors.reason ? true : undefined}
				className="gap-1.5"
			>
				<FieldLabel htmlFor={`refund-reason-${payment.id}`} className="text-xs">
					Reason for refund request
				</FieldLabel>
				<Textarea
					id={`refund-reason-${payment.id}`}
					rows={3}
					placeholder="Explain why you are requesting a refund for this 3-Month Pass…"
					aria-invalid={errors.reason ? true : undefined}
					{...form.register("reason")}
				/>
				{errors.reason ? (
					<FieldError className="text-xs">{errors.reason.message}</FieldError>
				) : null}
			</Field>

			<Controller
				control={form.control}
				name="serviceFailureClaim"
				render={({ field }) => (
					<Field
						data-invalid={errors.serviceFailureClaim ? true : undefined}
						className="gap-1.5"
					>
						<div className="flex items-start gap-2.5">
							<Checkbox
								id={`refund-service-claim-${payment.id}`}
								checked={field.value}
								onCheckedChange={(checked) => field.onChange(checked === true)}
								className="mt-0.5"
							/>
							<Label
								htmlFor={`refund-service-claim-${payment.id}`}
								className="block cursor-pointer text-xs/relaxed font-normal text-foreground"
							>
								This request involves a Pathvani service-delivery issue
								{cutoffReached
									? " (required after 3 completed interviews)"
									: " (optional)"}
								.
							</Label>
						</div>
						{errors.serviceFailureClaim ? (
							<FieldError className="text-xs">
								{errors.serviceFailureClaim.message}
							</FieldError>
						) : null}
					</Field>
				)}
			/>

			<p className="text-[11px]/relaxed text-muted-foreground">
				Submitting records a pending refund request for Platform Admin review.
				Your request status will update here once reviewed.
			</p>

			<SubmitButton
				pending={requestRefund.isPending}
				pendingLabel="Submitting request…"
				size="lg"
				className="w-full sm:w-fit"
			>
				Submit Refund Request
			</SubmitButton>
		</form>
	);
}

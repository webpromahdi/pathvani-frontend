"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	ArrowRightIcon,
	CheckCircle2Icon,
	ClockIcon,
	InfoIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import SubmitButton from "@/components/shared/SubmitButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import PaymentMethodIcon from "@/features/learner/subscription/components/PaymentMethodIcon";
import {
	useInitiateCheckout,
	usePassPlan,
} from "@/features/learner/subscription/hooks/use-subscription";
import { PAYMENT_METHOD_OPTIONS } from "@/features/learner/subscription/lib/payment-labels";
import {
	type CheckoutFormValues,
	checkoutFormSchema,
} from "@/features/learner/subscription/schemas";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

function createClientKey(prefix: string) {
	return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function CheckoutView() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const trackSlug = journey.data?.enrollment?.careerTrackSlug;
	const plan = usePassPlan(trackSlug);
	const initiate = useInitiateCheckout();
	const idempotencyKeyRef = useRef<string | null>(null);

	const form = useForm<CheckoutFormValues>({
		resolver: zodResolver(checkoutFormSchema),
		defaultValues: {
			provider: "bkash",
			acknowledgedTerms: false,
		},
	});

	if (journey.isPending || plan.isPending) {
		return <LoadingState label="Loading checkout details" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}
	if (plan.isError) {
		return <ErrorState onRetry={() => plan.refetch()} />;
	}

	const enrollment = journey.data.enrollment;
	const careerTrack = journey.data.careerTrack;
	const subscription = journey.data.subscription;

	if (!enrollment || !careerTrack) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-6 border bg-background p-8">
				<div className="flex flex-col gap-2">
					<p className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
						3-Month Pass
					</p>
					<h1 className="text-2xl font-semibold">
						Select a Career Track first
					</h1>
					<p className="text-sm/relaxed text-muted-foreground">
						The 3-Month Pass is linked to a specific Career Track enrollment so
						we can assign your Batch and generate your weekly Sprint.
					</p>
				</div>
				<Button asChild size="xl" className="w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" />
					</AppLink>
				</Button>
			</div>
		);
	}

	if (subscription?.hasActivePaidPass) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-6 border bg-background p-8">
				<div className="flex items-start gap-3">
					<CheckCircle2Icon
						className="mt-1 size-5 shrink-0 text-success"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<p className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
							Active subscription
						</p>
						<h1 className="text-2xl font-semibold">
							Your 3-Month Pass is already active
						</h1>
						<p className="text-sm/relaxed text-muted-foreground">
							Your enrollment for <strong>{careerTrack.title}</strong> already
							has an active 3-Month Pass
							{enrollment.passExpiresAt
								? ` valid through ${formatIsoTimestampInDhaka(enrollment.passExpiresAt)}`
								: ""}
							. Duplicate pass purchases are disabled while a pass is active.
						</p>
					</div>
				</div>
				<div className="flex flex-col gap-3 sm:flex-row">
					<Button asChild size="xl">
						<AppLink href={LEARNER_ROUTES.account}>Manage Pass</AppLink>
					</Button>
					<Button asChild variant="outline" size="xl">
						<AppLink href={LEARNER_ROUTES.sprint}>Open Weekly Sprint</AppLink>
					</Button>
				</div>
			</div>
		);
	}

	const planData = plan.data;
	const priceBdt = Math.round(planData.pricePoisha / 100);
	const pendingPayment = subscription?.pendingPayment ?? null;
	const renewing = subscription?.isPassExpired ?? false;
	const { errors } = form.formState;

	const handleValidSubmit = (values: CheckoutFormValues) => {
		if (initiate.isPending) return;
		if (!idempotencyKeyRef.current) {
			idempotencyKeyRef.current = createClientKey("chk");
		}
		initiate.mutate(
			{
				enrollmentId: enrollment.id,
				provider: values.provider,
				acknowledgedTerms: true,
				idempotencyKey: `${idempotencyKeyRef.current}_${values.provider}`,
			},
			{
				onSuccess: (result) => {
					const query = new URLSearchParams({
						paymentId: result.payment.id,
						token: result.checkout.sandboxVerificationToken,
					});
					router.push(`${LEARNER_ROUTES.checkoutPayment}?${query.toString()}`);
				},
				onError: (error) => {
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-2">
				<p className="font-mono text-xs tracking-[0.12em] text-highlight-strong uppercase">
					{renewing ? "Renew preparation access" : "3-Month Pass checkout"}
				</p>
				<h1 className="text-page font-semibold text-foreground">
					{renewing
						? `Renew 3-Month Pass for ${careerTrack.title}`
						: `Activate your 3-Month Pass`}
				</h1>
				<p className="max-w-2xl text-sm/relaxed text-muted-foreground">
					Review your Career Track, select a simulated payment method, and
					acknowledge the service and refund terms before continuing to the
					sandbox payment step.
				</p>
			</div>

			{pendingPayment ? (
				<div
					role="status"
					className="flex flex-col gap-3 border border-warning/40 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
				>
					<div className="flex items-start gap-3">
						<ClockIcon
							className="mt-0.5 size-4 shrink-0 text-warning"
							aria-hidden="true"
						/>
						<div className="text-sm/relaxed">
							<p className="font-medium text-foreground">
								You have a pending transaction ({pendingPayment.providerRef})
							</p>
							<p className="text-muted-foreground">
								Resume verification on that payment to avoid creating another
								checkout attempt.
							</p>
						</div>
					</div>
					<Button asChild variant="outline" size="lg" className="shrink-0">
						<AppLink
							href={`${LEARNER_ROUTES.checkoutPayment}?paymentId=${encodeURIComponent(pendingPayment.id)}`}
						>
							Resume Payment
						</AppLink>
					</Button>
				</div>
			) : null}

			<form
				noValidate
				onSubmit={(event) => void form.handleSubmit(handleValidSubmit)(event)}
				className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12"
			>
				{/* Left section: Career Track, Payment Method, Service & Refund Terms */}
				<div className="flex flex-col gap-10 lg:col-span-7">
					<section
						aria-labelledby="checkout-track-title"
						className="flex flex-col gap-3"
					>
						<h2
							id="checkout-track-title"
							className="text-base font-semibold text-foreground"
						>
							1. Selected Career Track
						</h2>
						<div className="flex flex-col gap-2 border bg-surface p-5">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<p className="text-base font-semibold text-foreground">
									{careerTrack.title}
								</p>
								<span className="font-mono text-xs text-muted-foreground">
									{careerTrack.level}
								</span>
							</div>
							<p className="text-sm/relaxed text-muted-foreground">
								{careerTrack.shortDescription}
							</p>
							<p className="pt-1 text-xs text-muted-foreground">
								Subscription access is enrollment-specific. After payment
								verification, you are automatically assigned to an eligible open
								Batch for this track.
							</p>
						</div>
					</section>

					<section
						aria-labelledby="checkout-method-title"
						className="flex flex-col gap-3"
					>
						<div className="flex flex-col gap-1">
							<h2
								id="checkout-method-title"
								className="text-base font-semibold text-foreground"
							>
								2. Payment method
							</h2>
							<p className="text-xs text-muted-foreground">
								Simulated BDT checkout channels. No real card numbers, PINs, or
								OTPs are requested.
							</p>
						</div>

						<Controller
							control={form.control}
							name="provider"
							render={({ field }) => (
								<Field data-invalid={errors.provider ? true : undefined}>
									<RadioGroup
										value={field.value}
										onValueChange={field.onChange}
										aria-label="Payment method"
										className="flex flex-col gap-3"
									>
										{PAYMENT_METHOD_OPTIONS.map((option) => {
											const selected = field.value === option.value;
											return (
												<Label
													key={option.value}
													htmlFor={`pay-method-${option.value}`}
													className={cn(
														"flex cursor-pointer items-center gap-4 border p-4 font-normal transition-colors",
														selected
															? "border-primary bg-surface ring-1 ring-primary"
															: "border-border bg-background hover:border-primary/40",
													)}
												>
													<RadioGroupItem
														id={`pay-method-${option.value}`}
														value={option.value}
														className="shrink-0"
													/>
													<PaymentMethodIcon
														provider={option.value}
														active={selected}
													/>
													<div className="min-w-0 flex-1">
														<div className="flex flex-wrap items-center gap-2">
															<span className="text-sm font-semibold text-foreground">
																{option.label}
															</span>
															<span className="font-mono text-[11px] text-muted-foreground">
																{option.category}
															</span>
														</div>
														<p className="mt-0.5 text-xs text-muted-foreground">
															{option.description}
														</p>
													</div>
												</Label>
											);
										})}
									</RadioGroup>
									{errors.provider ? (
										<FieldError className="text-[13px]">
											{errors.provider.message}
										</FieldError>
									) : null}
								</Field>
							)}
						/>
					</section>

					<section
						aria-labelledby="checkout-terms-title"
						className="flex flex-col gap-4"
					>
						<h2
							id="checkout-terms-title"
							className="text-base font-semibold text-foreground"
						>
							3. Service and refund terms
						</h2>
						<ul className="flex flex-col divide-y border-y text-sm/relaxed text-muted-foreground">
							{planData.serviceConditions.map((condition) => (
								<li key={condition} className="py-3">
									{condition}
								</li>
							))}
						</ul>
						<div className="flex gap-2.5 border-l-2 border-primary bg-surface px-4 py-3 text-xs/relaxed text-foreground">
							<InfoIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<div>
								<p className="font-semibold">Refund policy</p>
								<p className="mt-0.5 text-muted-foreground">
									{planData.refundPolicyDisclosure}
								</p>
							</div>
						</div>

						<Controller
							control={form.control}
							name="acknowledgedTerms"
							render={({ field }) => (
								<Field
									data-invalid={errors.acknowledgedTerms ? true : undefined}
									className="gap-2 pt-1"
								>
									<div className="flex items-start gap-3 border bg-background p-4">
										<Checkbox
											id="checkout-ack-terms"
											checked={field.value}
											onCheckedChange={(checked) =>
												field.onChange(checked === true)
											}
											aria-invalid={errors.acknowledgedTerms ? true : undefined}
											className="mt-0.5"
										/>
										<Label
											htmlFor="checkout-ack-terms"
											className="block cursor-pointer text-sm/relaxed font-normal text-foreground"
										>
											I understand that the 3-Month Pass is a one-time payment
											with no automatic renewal, that Professional Mock
											Interviews and Verified Jobs require separate eligibility,
											and I acknowledge the refund policy above.
										</Label>
									</div>
									{errors.acknowledgedTerms ? (
										<FieldError className="text-[13px]">
											{errors.acknowledgedTerms.message}
										</FieldError>
									) : null}
								</Field>
							)}
						/>
					</section>
				</div>

				{/* Right section: Order Summary */}
				<aside
					aria-labelledby="order-summary-title"
					className="flex flex-col gap-6 border border-primary/25 bg-surface p-6 lg:sticky lg:top-24 lg:col-span-5"
				>
					<div className="flex items-start justify-between gap-3">
						<div>
							<p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
								Order summary
							</p>
							<h2
								id="order-summary-title"
								className="mt-1 text-lg font-semibold text-foreground"
							>
								{planData.planName}
							</h2>
						</div>
						{planData.isIllustrative ? (
							<Badge
								variant="outline"
								className="border-highlight-strong/40 text-[11px] text-highlight-strong"
							>
								Illustrative price
							</Badge>
						) : null}
					</div>

					<dl className="divide-y border-y text-sm">
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Career Track</dt>
							<dd className="text-right font-medium text-foreground">
								{careerTrack.title}
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Access period</dt>
							<dd className="font-mono font-medium text-foreground">
								{planData.durationDays} days
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Billing type</dt>
							<dd className="font-medium text-foreground">One-time payment</dd>
						</div>
						<div className="flex items-center justify-between gap-4 py-3">
							<dt className="text-muted-foreground">Automatic renewal</dt>
							<dd className="font-medium text-foreground">None</dd>
						</div>
						<div className="flex items-baseline justify-between gap-4 py-4">
							<dt className="font-semibold text-foreground">Total payable</dt>
							<dd className="flex items-baseline gap-1.5">
								<span className="font-mono text-2xl font-semibold text-foreground">
									{formatCurrency(priceBdt, planData.currency)}
								</span>
								<span className="font-mono text-xs text-muted-foreground">
									{planData.currency}
								</span>
							</dd>
						</div>
					</dl>

					<SubmitButton
						pending={initiate.isPending}
						pendingLabel="Starting sandbox checkout…"
						className="w-full"
					>
						Continue to Payment
						<ArrowRightIcon data-icon="inline-end" />
					</SubmitButton>

					<div className="flex flex-col gap-2 text-xs/relaxed text-muted-foreground">
						<p className="flex items-start gap-2">
							<ShieldCheckIcon
								className="mt-0.5 size-3.5 shrink-0 text-primary"
								aria-hidden="true"
							/>
							Access activates only after payment verification succeeds.
						</p>
						<p>
							Unapproved commercial price shown for prototype demonstration.
							Purchasing a pass does not unlock Professional Mock Interviews,
							Readiness Passport, or Verified Jobs automatically.
						</p>
					</div>

					<PrototypeNote>
						<p>
							Sandbox flow: the next screen simulates payment outcomes without
							processing real funds or collecting payment credentials.
						</p>
					</PrototypeNote>
				</aside>
			</form>
		</div>
	);
}

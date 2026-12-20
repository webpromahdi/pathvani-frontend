"use client";

import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import PaymentSuccessView from "@/features/learner/subscription/components/PaymentSuccessView";
import SslCommerzCheckoutView from "@/features/learner/subscription/components/SslCommerzCheckoutView";
import SubscriptionSummaryView from "@/features/learner/subscription/components/SubscriptionSummaryView";
import {
	usePassPlan,
	useSslCommerzCheckout,
} from "@/features/learner/subscription/hooks/use-subscription";
import {
	evaluateCheckoutEligibility,
	resolveCheckoutPaymentState,
	resolveSubscriptionDisplayMode,
} from "@/features/learner/subscription/lib/subscription-selectors";

export default function SubscriptionScreen() {
	const journey = useLearnerJourney();
	const enrollment = journey.data?.enrollment ?? null;
	const careerTrack = journey.data?.careerTrack ?? null;
	const subscription = journey.data?.subscription ?? null;
	const hasGeneratedSprint = journey.data?.hasGeneratedSprint ?? false;

	const plan = usePassPlan(enrollment?.careerTrackSlug);
	const checkout = useSslCommerzCheckout();
	const [isRepurchasing, setIsRepurchasing] = useState(false);

	if (journey.isPending || plan.isPending) {
		return <LoadingState label="Loading subscription" />;
	}
	if (journey.isError) {
		return <ErrorState onRetry={() => journey.refetch()} />;
	}
	if (plan.isError) {
		return <ErrorState onRetry={() => plan.refetch()} />;
	}

	const displayMode = resolveSubscriptionDisplayMode({
		enrollment,
		subscription,
		flowState: checkout.flowState,
		verifiedPayment: checkout.verifiedReceipt?.payment ?? null,
		isRepurchasing,
	});

	if (displayMode === "no_track" || !enrollment || !subscription) {
		return (
			<div className="mx-auto flex max-w-xl flex-col gap-5 border border-border bg-card p-6 sm:p-8">
				<div className="flex flex-col gap-1.5">
					<p className="font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
						3-Month Pass
					</p>
					<h1 className="text-2xl font-bold tracking-tight text-foreground">
						Select a Career Track first
					</h1>
					<p className="text-sm/relaxed text-muted-foreground">
						Your 3-Month Pass is linked to your target Career Track. Choose a
						Career Track to view your subscription plan and unlock preparation.
					</p>
				</div>
				<Button asChild size="xl" className="w-full sm:w-fit">
					<AppLink href={LEARNER_ROUTES.onboardingTrack}>
						Select Career Track
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</AppLink>
				</Button>
			</div>
		);
	}

	const trackName =
		careerTrack?.title ?? subscription.careerTrack?.name ?? "Career Track";
	const trackCategory =
		careerTrack?.category ??
		subscription.careerTrack?.category ??
		"Software Engineering";

	if (displayMode === "payment_success") {
		const receiptPayment =
			checkout.verifiedReceipt?.payment ?? subscription.latestCompletedPayment;
		if (receiptPayment) {
			return (
				<PaymentSuccessView
					careerTrackName={trackName}
					payment={receiptPayment}
					activatedAt={
						checkout.verifiedReceipt?.activatedAt ??
						subscription.passStartedAt ??
						receiptPayment.activatedAt ??
						receiptPayment.settledAt
					}
					expiresAt={
						checkout.verifiedReceipt?.expiresAt ??
						subscription.passExpiresAt ??
						receiptPayment.expiresAt
					}
					isTestMode={subscription.activePlanOffer.isTestMode}
					onContinueToSprint={() => {
						void checkout.clearDevHint();
					}}
				/>
			);
		}
	}

	if (
		displayMode === "active_subscription" ||
		displayMode === "expired_subscription"
	) {
		return (
			<SubscriptionSummaryView
				careerTrackName={trackName}
				subscription={subscription}
				hasGeneratedSprint={hasGeneratedSprint}
				receiptPayment={subscription.latestCompletedPayment}
				onPurchaseAgain={() => setIsRepurchasing(true)}
			/>
		);
	}

	const { effectiveState, activePayment } = resolveCheckoutPaymentState({
		localFlowState: checkout.flowState,
		subscription,
		dismissedTerminalPaymentId: checkout.dismissedTerminalPaymentId,
	});

	const eligibility = evaluateCheckoutEligibility({
		enrollment,
		subscription,
		flowState: effectiveState,
	});

	return (
		<SslCommerzCheckoutView
			careerTrackName={trackName}
			careerTrackCategory={trackCategory}
			plan={plan.data}
			paymentState={effectiveState}
			activePayment={checkout.terminalPayment ?? activePayment}
			eligibility={eligibility}
			statusError={checkout.statusError}
			statusNote={checkout.statusNote}
			isCheckingStatus={checkout.isCheckingStatus}
			showBackToExpiredSummary={subscription.isPassExpired && isRepurchasing}
			onBackToExpiredSummary={() => setIsRepurchasing(false)}
			onContinueToSslCommerz={() => {
				void checkout.startCheckout(enrollment.id);
			}}
			onCheckPendingStatus={(paymentId) => {
				void checkout.checkPendingStatus(paymentId);
			}}
			onRetry={(terminalId) => checkout.resetForRetry(terminalId)}
		/>
	);
}

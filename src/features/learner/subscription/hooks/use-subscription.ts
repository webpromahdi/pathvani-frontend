"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { devScenarioClient } from "@/api/clients/dev-scenario.client";
import {
	type ListMyPaymentsFilters,
	paymentClient,
} from "@/api/clients/learner/payment.client";
import type {
	InitiatePassCheckoutInput,
	PaymentFlowState,
	PaymentSettlementResult,
	RequestRefundInput,
	SanitizedPaymentRecord,
	VerifyPaymentInput,
} from "@/api/contracts/learner/subscription";
import { getErrorMessage } from "@/api/errors";
import { isMockMode } from "@/config/env";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function usePassPlan(careerTrackSlug?: string) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.passPlan(learnerId, careerTrackSlug),
		queryFn: () => paymentClient.getPassPlans(careerTrackSlug),
		staleTime: 60_000,
	});
}

export function useSubscriptionStatus(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.subscription(learnerId),
		queryFn: () => paymentClient.getSubscriptionStatus(),
		enabled,
		retry: false,
	});
}

export function useMyPayments(filters?: ListMyPaymentsFilters) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.payments(learnerId, filters),
		queryFn: () => paymentClient.listMyPayments(filters),
		retry: false,
	});
}

export function usePaymentDetail(paymentId: string | null) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.paymentDetail(learnerId, paymentId ?? "none"),
		queryFn: () => {
			if (!paymentId) throw new Error("Missing payment id.");
			return paymentClient.getPaymentById(paymentId);
		},
		enabled: Boolean(paymentId),
		retry: false,
	});
}

export function useMyBatch(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.batch(learnerId),
		queryFn: () => paymentClient.getMyBatch(),
		enabled,
	});
}

export function useInitiateCheckout() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: InitiatePassCheckoutInput) =>
			paymentClient.initiatePassCheckout(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useVerifyPayment() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			paymentId,
			input,
		}: {
			paymentId: string;
			input: VerifyPaymentInput;
		}) => paymentClient.verifyPayment(paymentId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useCheckPaymentStatus() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (paymentId: string) =>
			paymentClient.checkPaymentStatus(paymentId),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

export function useRequestRefund() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: ({
			paymentId,
			input,
		}: {
			paymentId: string;
			input: RequestRefundInput;
		}) => paymentClient.requestRefund(paymentId, input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

function createAttemptKey(): string {
	return `sslc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface VerifiedCheckoutReceipt {
	payment: SanitizedPaymentRecord;
	activatedAt: string | null;
	expiresAt: string | null;
}

/**
 * Orchestrates the complete SSLCommerz hosted checkout state machine on `/learner/subscription`:
 * idle -> initiating -> processing -> verifying -> (pending | successful | failed | cancelled).
 * Enforces single-flight duplicate-submission prevention and verification-gated activation.
 */
export function useSslCommerzCheckout() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();

	const [flowState, setFlowState] = useState<PaymentFlowState>("idle");
	const [statusError, setStatusError] = useState<string | null>(null);
	const [statusNote, setStatusNote] = useState<string | null>(null);
	const [verifiedReceipt, setVerifiedReceipt] =
		useState<VerifiedCheckoutReceipt | null>(null);
	const [terminalPayment, setTerminalPayment] =
		useState<SanitizedPaymentRecord | null>(null);
	const [dismissedTerminalPaymentId, setDismissedTerminalPaymentId] = useState<
		string | null
	>(null);
	const [isCheckingStatus, setIsCheckingStatus] = useState(false);

	const inFlightRef = useRef(false);
	const idempotencyKeyRef = useRef<string | null>(null);

	const invalidateLearner = useCallback(
		() =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
		[queryClient, learnerId],
	);

	const applySettlementOutcome = useCallback(
		async (settlement: PaymentSettlementResult) => {
			await invalidateLearner();

			if (
				settlement.outcome === "completed" &&
				settlement.payment.status === "completed"
			) {
				idempotencyKeyRef.current = null;
				setStatusError(null);
				setStatusNote(null);
				setTerminalPayment(null);
				setVerifiedReceipt({
					payment: settlement.payment,
					activatedAt:
						settlement.enrollment?.passStartedAt ??
						settlement.payment.activatedAt ??
						settlement.payment.settledAt,
					expiresAt:
						settlement.enrollment?.passExpiresAt ??
						settlement.payment.expiresAt,
				});
				setFlowState("successful");
				return;
			}

			if (settlement.outcome === "pending") {
				setStatusError(null);
				setStatusNote(
					"Your payment is still awaiting confirmation from SSLCommerz. We will unlock your 3-Month Pass as soon as it verifies.",
				);
				setFlowState("pending");
				return;
			}

			// Confirmed terminal failure or cancellation: allow deliberate retry with a fresh idempotency key
			idempotencyKeyRef.current = null;
			setStatusNote(null);
			setStatusError(settlement.payment.failureReason);
			setTerminalPayment(settlement.payment);
			setDismissedTerminalPaymentId(null);
			setFlowState(settlement.outcome === "cancelled" ? "cancelled" : "failed");
		},
		[invalidateLearner],
	);

	const startCheckout = useCallback(
		async (enrollmentId: string) => {
			if (inFlightRef.current) return;
			inFlightRef.current = true;
			setStatusError(null);
			setStatusNote(null);
			setTerminalPayment(null);

			if (!idempotencyKeyRef.current) {
				idempotencyKeyRef.current = createAttemptKey();
			}

			try {
				// 1. Initialize payment attempt & create checkout session
				setFlowState("initiating");
				const initiated = await paymentClient.initiatePassCheckout({
					enrollmentId,
					acknowledgedTerms: true,
					idempotencyKey: idempotencyKeyRef.current,
				});

				// Future live HTTP mode: browser redirects to SSLCommerz hosted checkout URL
				if (!isMockMode) {
					if (initiated.checkout.gatewayUrl) {
						window.location.assign(initiated.checkout.gatewayUrl);
						return;
					}
					throw new Error("SSLCommerz checkout URL was not returned.");
				}

				// 2. Simulate SSLCommerz hosted handoff & return (never activates subscription)
				setFlowState("processing");
				let handoff: Awaited<
					ReturnType<typeof paymentClient.simulateGatewayHandoff>
				>;
				try {
					handoff = await paymentClient.simulateGatewayHandoff(
						initiated.payment.id,
					);
				} catch (handoffError) {
					// Network timeout / uncertain gateway outcome preserves pending transaction safely
					await invalidateLearner();
					setStatusError(getErrorMessage(handoffError));
					setStatusNote(null);
					setFlowState("pending");
					return;
				}

				// 3. Verify returned transaction with matching reference & validation token
				setFlowState("verifying");
				const settlement = await paymentClient.verifyPayment(
					handoff.paymentId,
					{
						providerRef: handoff.providerRef,
						validationToken: handoff.validationToken,
						outcome: handoff.outcome,
						paymentChannel: handoff.paymentChannel,
					},
				);

				await applySettlementOutcome(settlement);
			} catch (error) {
				await invalidateLearner();
				setStatusError(getErrorMessage(error));
				setFlowState("failed");
				idempotencyKeyRef.current = null;
			} finally {
				inFlightRef.current = false;
			}
		},
		[applySettlementOutcome, invalidateLearner],
	);

	const checkPendingStatus = useCallback(
		async (paymentId: string) => {
			if (inFlightRef.current || isCheckingStatus) return;
			inFlightRef.current = true;
			setIsCheckingStatus(true);
			setStatusError(null);
			setStatusNote(null);

			try {
				const settlement = await paymentClient.checkPaymentStatus(paymentId);
				await applySettlementOutcome(settlement);
			} catch (error) {
				// Preserve pending transaction safely across timeouts/network errors
				setStatusError(getErrorMessage(error));
				setFlowState("pending");
			} finally {
				setIsCheckingStatus(false);
				inFlightRef.current = false;
			}
		},
		[applySettlementOutcome, isCheckingStatus],
	);

	const resetForRetry = useCallback((terminalPaymentId?: string | null) => {
		if (inFlightRef.current) return;
		idempotencyKeyRef.current = null;
		setStatusError(null);
		setStatusNote(null);
		setTerminalPayment(null);
		if (terminalPaymentId) {
			setDismissedTerminalPaymentId(terminalPaymentId);
		}
		setFlowState("idle");
	}, []);

	const clearDevHint = useCallback(async () => {
		if (!isMockMode) return;
		try {
			await devScenarioClient.clearSubscriptionViewHint();
			await invalidateLearner();
		} catch {
			// Best-effort cleanup of dev scenario preview hint
		}
	}, [invalidateLearner]);

	return {
		flowState,
		statusError,
		statusNote,
		verifiedReceipt,
		terminalPayment,
		dismissedTerminalPaymentId,
		isCheckingStatus,
		startCheckout,
		checkPendingStatus,
		resetForRetry,
		clearDevHint,
	};
}

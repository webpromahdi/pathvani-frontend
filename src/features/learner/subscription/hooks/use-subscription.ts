"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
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
import { getErrorCode, getErrorMessage } from "@/api/errors";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/shared/hooks/use-learner-queries";

export function usePassPlan(careerTrackSlug?: string, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.passPlan(learnerId, careerTrackSlug),
		queryFn: () => paymentClient.getPassPlans(careerTrackSlug),
		enabled,
		staleTime: 60_000,
	});
}

export function useSubscriptionStatus(
	enrollmentId: string | null | undefined,
	enabled = true,
) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.subscription(learnerId, enrollmentId),
		queryFn: () => {
			if (!enrollmentId) {
				throw new Error("Missing enrollment ID.");
			}
			return paymentClient.getSubscriptionStatus(enrollmentId);
		},
		enabled:
			enabled && learnerId !== "anonymous" && Boolean(enrollmentId?.trim()),
		retry: false,
	});
}

export function useMyPayments(filters?: ListMyPaymentsFilters) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.payments(learnerId, filters),
		queryFn: () => paymentClient.listMyPayments(filters),
		enabled: learnerId !== "anonymous",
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
		enabled: learnerId !== "anonymous" && Boolean(paymentId),
		retry: false,
	});
}

export function useMyBatch(enrollmentId?: string | null, enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.batch(learnerId, enrollmentId),
		queryFn: () => paymentClient.getMyBatch(enrollmentId ?? undefined),
		enabled: enabled && learnerId !== "anonymous",
		retry: false,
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

function isNavigableGatewayUrl(url: string | null | undefined): url is string {
	if (!url) return false;
	return url.startsWith("https://") || url.startsWith("http://");
}

export interface VerifiedCheckoutReceipt {
	payment: SanitizedPaymentRecord;
	activatedAt: string | null;
	expiresAt: string | null;
}

export interface ReconcileCallbackInput {
	paymentId?: string | null;
	providerRef?: string | null;
	callbackStatus?: string | null;
}

/**
 * Orchestrates the live SSLCommerz hosted checkout state machine on `/learner/subscription`:
 * idle -> initiating -> processing (redirect) -> callback return -> verifying ->
 * (pending | under_review | successful | failed | cancelled).
 * Enforces single-flight duplicate-submission prevention and server-verified pass activation.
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

			if (
				settlement.outcome === "under_review" ||
				settlement.payment.riskReviewRequired
			) {
				setStatusError(null);
				setTerminalPayment(null);
				setStatusNote(
					settlement.payment.riskTitle
						? `SSLCommerz flagged this transaction for manual risk review (${settlement.payment.riskTitle}). Your 3-Month Pass will activate once Pathvani completes the review.`
						: "This payment is held for manual risk review by Pathvani before pass activation.",
				);
				setFlowState("under_review");
				return;
			}

			if (settlement.outcome === "pending") {
				setStatusError(null);
				setTerminalPayment(null);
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
			setFlowState(
				settlement.outcome === "cancelled" || settlement.payment.cancelledByUser
					? "cancelled"
					: "failed",
			);
		},
		[invalidateLearner],
	);

	const startCheckout = useCallback(
		async (enrollmentId: string) => {
			if (inFlightRef.current) return;
			inFlightRef.current = true;
			let redirected = false;
			setStatusError(null);
			setStatusNote(null);
			setTerminalPayment(null);

			if (!idempotencyKeyRef.current) {
				idempotencyKeyRef.current = createAttemptKey();
			}

			try {
				setFlowState("initiating");
				const initiated = await paymentClient.initiatePassCheckout({
					enrollmentId,
					acknowledgedTerms: true,
					idempotencyKey: idempotencyKeyRef.current,
				});

				if (!isNavigableGatewayUrl(initiated.checkout.gatewayUrl)) {
					throw new Error("SSLCommerz checkout URL was not returned.");
				}

				setFlowState("processing");
				redirected = true;
				window.location.assign(initiated.checkout.gatewayUrl);
			} catch (error) {
				await invalidateLearner();
				const code = getErrorCode(error);
				if (code === "PENDING_PAYMENT_EXISTS") {
					setStatusError(null);
					setStatusNote(
						"A pending payment already exists for this enrollment. Check its status or complete the existing checkout before starting a new attempt.",
					);
					setFlowState("pending");
				} else if (code === "PAYMENT_UNDER_RISK_REVIEW") {
					setStatusError(null);
					setStatusNote(
						"A payment for this enrollment is currently held for manual risk review by Pathvani.",
					);
					setFlowState("under_review");
				} else if (code === "ACTIVE_PASS_ALREADY_EXISTS") {
					idempotencyKeyRef.current = null;
					setStatusError(null);
					setStatusNote(null);
					setFlowState("idle");
				} else {
					idempotencyKeyRef.current = null;
					setStatusError(getErrorMessage(error));
					setFlowState("failed");
				}
			} finally {
				if (!redirected) {
					inFlightRef.current = false;
				}
			}
		},
		[invalidateLearner],
	);

	const reconcileCallback = useCallback(
		async ({
			paymentId,
			providerRef,
			callbackStatus,
		}: ReconcileCallbackInput) => {
			if (inFlightRef.current) return;
			inFlightRef.current = true;
			setIsCheckingStatus(true);
			setStatusError(null);
			setStatusNote(null);

			try {
				if (!paymentId?.trim()) {
					await invalidateLearner();
					setStatusError(
						"We could not identify the returned SSLCommerz payment transaction. Please check your payment status below.",
					);
					setFlowState("failed");
					return;
				}

				setFlowState("verifying");
				const settlement = await paymentClient.verifyPayment(
					paymentId.trim(),
					providerRef?.trim() ? { providerRef: providerRef.trim() } : {},
				);
				await applySettlementOutcome(settlement);
			} catch (error) {
				// Reconcile against authoritative server payment detail when verify rejects
				// (e.g., callback already settled a failed/cancelled payment or temporary gateway error).
				const trimmedId = paymentId?.trim();
				if (trimmedId) {
					try {
						const detail = await paymentClient.getPaymentById(trimmedId);
						await invalidateLearner();
						const payment = detail.payment;
						if (payment.status === "completed") {
							setVerifiedReceipt({
								payment,
								activatedAt: payment.activatedAt ?? payment.settledAt,
								expiresAt: payment.expiresAt,
							});
							setFlowState("successful");
							return;
						}
						if (payment.status === "pending" && payment.riskReviewRequired) {
							setStatusNote(
								payment.riskTitle
									? `SSLCommerz flagged this transaction for manual risk review (${payment.riskTitle}).`
									: "This payment is held for manual risk review by Pathvani before pass activation.",
							);
							setFlowState("under_review");
							return;
						}
						if (payment.status === "pending") {
							setStatusError(getErrorMessage(error));
							setFlowState("pending");
							return;
						}
						if (payment.status === "failed") {
							setTerminalPayment(payment);
							setDismissedTerminalPaymentId(null);
							setStatusError(payment.failureReason ?? getErrorMessage(error));
							setFlowState(payment.cancelledByUser ? "cancelled" : "failed");
							return;
						}
					} catch {
						// Fall through to best-effort error state below.
					}
				}

				await invalidateLearner();
				setStatusError(getErrorMessage(error));
				if (callbackStatus === "cancelled") {
					setFlowState("cancelled");
				} else if (callbackStatus === "under_review") {
					setFlowState("under_review");
				} else if (callbackStatus === "pending") {
					setFlowState("pending");
				} else {
					setFlowState("failed");
				}
			} finally {
				setIsCheckingStatus(false);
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
				// Preserve pending/under_review transaction safely across timeouts/network errors
				await invalidateLearner();
				setStatusError(getErrorMessage(error));
				setFlowState((prev) =>
					prev === "under_review" ? "under_review" : "pending",
				);
			} finally {
				setIsCheckingStatus(false);
				inFlightRef.current = false;
			}
		},
		[applySettlementOutcome, invalidateLearner, isCheckingStatus],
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

	return {
		flowState,
		statusError,
		statusNote,
		verifiedReceipt,
		terminalPayment,
		dismissedTerminalPaymentId,
		isCheckingStatus,
		startCheckout,
		reconcileCallback,
		checkPendingStatus,
		resetForRetry,
	};
}

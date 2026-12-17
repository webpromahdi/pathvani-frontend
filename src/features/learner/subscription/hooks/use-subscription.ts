"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	type ListMyPaymentsFilters,
	paymentClient,
} from "@/api/clients/learner/payment.client";
import type {
	InitiatePassCheckoutInput,
	RequestRefundInput,
	VerifyPaymentInput,
} from "@/api/contracts/learner/subscription";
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

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	learnerKeys,
	useLearnerId,
} from "@/features/learner/hooks/use-learner-queries";
import { unwrap } from "@/services/api-client";
import {
	type ListMyPaymentsFilters,
	paymentService,
} from "@/services/learner/payment-service";
import type {
	InitiatePassCheckoutInput,
	RequestRefundInput,
	VerifyPaymentInput,
} from "@/types/subscription";

export function usePassPlan(careerTrackSlug?: string) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.passPlan(learnerId, careerTrackSlug),
		queryFn: () => unwrap(paymentService.getPassPlans(careerTrackSlug)),
		staleTime: 60_000,
	});
}

export function useSubscriptionStatus(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.subscription(learnerId),
		queryFn: () => unwrap(paymentService.getSubscriptionStatus()),
		enabled,
		retry: false,
	});
}

export function useMyPayments(filters?: ListMyPaymentsFilters) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.payments(learnerId, filters),
		queryFn: () => unwrap(paymentService.listMyPayments(filters)),
		retry: false,
	});
}

export function usePaymentDetail(paymentId: string | null) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.paymentDetail(learnerId, paymentId ?? "none"),
		queryFn: () => unwrap(paymentService.getPaymentById(paymentId!)),
		enabled: Boolean(paymentId),
		retry: false,
	});
}

export function useMyBatch(enabled = true) {
	const learnerId = useLearnerId();
	return useQuery({
		queryKey: learnerKeys.batch(learnerId),
		queryFn: () => unwrap(paymentService.getMyBatch()),
		enabled,
	});
}

export function useInitiateCheckout() {
	const queryClient = useQueryClient();
	const learnerId = useLearnerId();
	return useMutation({
		mutationFn: (input: InitiatePassCheckoutInput) =>
			unwrap(paymentService.initiatePassCheckout(input)),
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
		}) => unwrap(paymentService.verifyPayment(paymentId, input)),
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
		}) => unwrap(paymentService.requestRefund(paymentId, input)),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: learnerKeys.all(learnerId) }),
	});
}

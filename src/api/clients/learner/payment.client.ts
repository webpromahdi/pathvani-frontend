import type { ApiResponse } from "@/api/contracts/api";
import type {
	CheckoutInitiationResult,
	EnrollmentSubscriptionStatus,
	InitiatePassCheckoutInput,
	LearnerBatchView,
	PassPlanDisclosure,
	PaymentSettlementResult,
	RefundEligibilityEvaluation,
	RequestRefundInput,
	SanitizedPaymentRecord,
	VerifyPaymentInput,
} from "@/api/contracts/learner/subscription";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import {
	type ListMyPaymentsFilters,
	paymentService,
} from "@/mocks/handlers/learner/payment.handler";

export type { ListMyPaymentsFilters };

type Unwrapped<T> = T extends Promise<ApiResponse<infer D>> ? D : never;
export type PaymentHistoryPayload = Unwrapped<
	ReturnType<typeof paymentService.listMyPayments>
>;
export type PaymentDetailPayload = {
	payment: SanitizedPaymentRecord;
	refundEligibility: RefundEligibilityEvaluation;
};
export type RefundRequestPayload = Unwrapped<
	ReturnType<typeof paymentService.requestRefund>
>;

export const paymentClient = {
	getPassPlans: (careerTrackSlug?: string): Promise<PassPlanDisclosure> =>
		isMockMode
			? unwrapEnvelope(paymentService.getPassPlans(careerTrackSlug))
			: httpRequest<PassPlanDisclosure>("/api/v1/payments/plans", {
					query: { careerTrackSlug },
				}),

	getSubscriptionStatus: (): Promise<EnrollmentSubscriptionStatus | null> =>
		isMockMode
			? unwrapEnvelope(paymentService.getSubscriptionStatus())
			: httpRequest<EnrollmentSubscriptionStatus | null>(
					"/api/v1/subscriptions/me",
				),

	initiatePassCheckout: (
		input: InitiatePassCheckoutInput,
	): Promise<CheckoutInitiationResult> =>
		isMockMode
			? unwrapEnvelope(paymentService.initiatePassCheckout(input))
			: httpRequest<CheckoutInitiationResult>(
					"/api/v1/payments/pass-checkout",
					{ method: "POST", body: input },
				),

	verifyPayment: (
		paymentId: string,
		input: VerifyPaymentInput,
	): Promise<PaymentSettlementResult> =>
		isMockMode
			? unwrapEnvelope(paymentService.verifyPayment(paymentId, input))
			: httpRequest<PaymentSettlementResult>(
					`/api/v1/payments/${encodeURIComponent(paymentId)}/verify`,
					{ method: "POST", body: input },
				),

	listMyPayments: (
		filters: ListMyPaymentsFilters = {},
	): Promise<PaymentHistoryPayload> =>
		isMockMode
			? unwrapEnvelope(paymentService.listMyPayments(filters))
			: httpRequest<PaymentHistoryPayload>("/api/v1/payments/me", {
					query: {
						status: filters.status,
						provider: filters.provider,
					},
				}),

	getPaymentById: (paymentId: string): Promise<PaymentDetailPayload> =>
		isMockMode
			? unwrapEnvelope(paymentService.getPaymentById(paymentId))
			: httpRequest<PaymentDetailPayload>(
					`/api/v1/payments/${encodeURIComponent(paymentId)}`,
				),

	requestRefund: (
		paymentId: string,
		input: RequestRefundInput,
	): Promise<RefundRequestPayload> =>
		isMockMode
			? unwrapEnvelope(paymentService.requestRefund(paymentId, input))
			: httpRequest<RefundRequestPayload>(
					`/api/v1/payments/${encodeURIComponent(paymentId)}/refund-requests`,
					{ method: "POST", body: input },
				),

	getMyBatch: (): Promise<LearnerBatchView | null> =>
		isMockMode
			? unwrapEnvelope(paymentService.getMyBatch())
			: httpRequest<LearnerBatchView | null>("/api/v1/batches/me"),
};

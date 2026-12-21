import {
	type BackendBatchWrapper,
	type BackendCheckoutInitiationResult,
	type BackendEnrollmentSubscriptionStatus,
	type BackendPaymentDetailResult,
	type BackendPaymentSettlementResult,
	type BackendRefundRequestResult,
	type BackendSanitizedPaymentRecord,
	buildInitiatePassCheckoutPayload,
	buildRequestRefundPayload,
	buildVerifyPaymentPayload,
	type CheckoutInitiationResult,
	type EnrollmentSubscriptionStatus,
	type InitiatePassCheckoutInput,
	type LearnerBatchView,
	type ListMyPaymentsFilters,
	mapBackendBatchSummary,
	mapBackendCheckoutInitiationResult,
	mapBackendPaymentDetail,
	mapBackendPaymentRecord,
	mapBackendPaymentSettlementResult,
	mapBackendRefundRequestResult,
	mapBackendSubscriptionStatus,
	type PassPlanDisclosure,
	type PaymentDetailPayload,
	type PaymentHistoryPayload,
	type PaymentSettlementResult,
	type RefundRequestPayload,
	type RequestRefundInput,
	type SanitizedPaymentRecord,
	type VerifyPaymentInput,
} from "@/api/contracts/learner/subscription";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";

export type {
	ListMyPaymentsFilters,
	PaymentDetailPayload,
	PaymentHistoryPayload,
	RefundRequestPayload,
};

export interface PaymentRequestOptions {
	baseUrl?: string;
}

export const paymentClient = {
	getPassPlans: (
		careerTrackSlug?: string,
		options?: PaymentRequestOptions,
	): Promise<PassPlanDisclosure> =>
		httpRequest<PassPlanDisclosure>("/api/v1/payments/plans", {
			method: "GET",
			baseUrl: options?.baseUrl,
			query: {
				careerTrackSlug: careerTrackSlug?.trim() || undefined,
			},
		}),

	getSubscriptionStatus: async (
		enrollmentId: string,
		options?: PaymentRequestOptions,
	): Promise<EnrollmentSubscriptionStatus> => {
		const data = await httpRequest<BackendEnrollmentSubscriptionStatus>(
			`/api/v1/payments/enrollments/${encodeURIComponent(enrollmentId)}/subscription`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendSubscriptionStatus(data);
	},

	/**
	 * Initializes a hosted SSLCommerz checkout session.
	 * Returns `checkout.gatewayUrl` for full browser redirect.
	 */
	initiatePassCheckout: async (
		input: InitiatePassCheckoutInput,
		options?: PaymentRequestOptions,
	): Promise<CheckoutInitiationResult> => {
		const data = await httpRequest<BackendCheckoutInitiationResult>(
			"/api/v1/payments/checkout",
			{
				method: "POST",
				body: buildInitiatePassCheckoutPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendCheckoutInitiationResult(data);
	},

	/**
	 * Server-authoritative payment verification & settlement (`POST /api/v1/payments/:id/verify`).
	 * Strips any non-schema fields so strict backend Zod validation never rejects requests.
	 */
	verifyPayment: async (
		paymentId: string,
		input: VerifyPaymentInput = {},
		options?: PaymentRequestOptions,
	): Promise<PaymentSettlementResult> => {
		const data = await httpRequest<BackendPaymentSettlementResult>(
			`/api/v1/payments/${encodeURIComponent(paymentId)}/verify`,
			{
				method: "POST",
				body: buildVerifyPaymentPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendPaymentSettlementResult(data);
	},

	/**
	 * Reconciles status of an existing pending or risk-held transaction without initiating a duplicate payment.
	 */
	checkPaymentStatus: async (
		paymentId: string,
		options?: PaymentRequestOptions,
	): Promise<PaymentSettlementResult> => {
		const data = await httpRequest<BackendPaymentSettlementResult>(
			`/api/v1/payments/${encodeURIComponent(paymentId)}/verify`,
			{
				method: "POST",
				body: {},
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendPaymentSettlementResult(data);
	},

	listMyPayments: async (
		filters: ListMyPaymentsFilters = {},
		options?: PaymentRequestOptions,
	): Promise<PaymentHistoryPayload> => {
		const result = await httpRequestPaginated<BackendSanitizedPaymentRecord>(
			"/api/v1/payments/me",
			{
				method: "GET",
				baseUrl: options?.baseUrl,
				query: {
					page: filters.page,
					limit: filters.limit,
					enrollmentId: filters.enrollmentId,
					status: filters.status,
					paymentType: filters.paymentType,
					provider: filters.provider,
				},
			},
		);
		const items = result.items
			.map((row) => mapBackendPaymentRecord(row))
			.filter((row): row is SanitizedPaymentRecord => row !== null);
		return {
			items,
			meta: result.meta,
		};
	},

	getPaymentById: async (
		paymentId: string,
		options?: PaymentRequestOptions,
	): Promise<PaymentDetailPayload> => {
		const data = await httpRequest<BackendPaymentDetailResult>(
			`/api/v1/payments/${encodeURIComponent(paymentId)}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendPaymentDetail(data);
	},

	requestRefund: async (
		paymentId: string,
		input: RequestRefundInput,
		options?: PaymentRequestOptions,
	): Promise<RefundRequestPayload> => {
		const data = await httpRequest<BackendRefundRequestResult>(
			`/api/v1/payments/${encodeURIComponent(paymentId)}/refund-request`,
			{
				method: "POST",
				body: buildRequestRefundPayload(input),
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendRefundRequestResult(data);
	},

	/**
	 * Fetches the learner's automatically assigned Batch.
	 * Uses enrollment-scoped `/api/v1/batches/enrollments/:enrollmentId` when enrollmentId is known,
	 * falling back to `/api/v1/batches/me`, and unwraps the `{ batch }` response wrapper.
	 */
	getMyBatch: async (
		enrollmentId?: string | null,
		options?: PaymentRequestOptions,
	): Promise<LearnerBatchView | null> => {
		const path = enrollmentId?.trim()
			? `/api/v1/batches/enrollments/${encodeURIComponent(enrollmentId.trim())}`
			: "/api/v1/batches/me";
		const data = await httpRequest<BackendBatchWrapper>(path, {
			method: "GET",
			baseUrl: options?.baseUrl,
		});
		return mapBackendBatchSummary(data?.batch);
	},
};

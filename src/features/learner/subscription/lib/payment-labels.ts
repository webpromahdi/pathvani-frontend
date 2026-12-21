import type {
	BatchStatus,
	PaymentProviderName,
	PaymentStatus,
	RefundRequestStatus,
	SanitizedPaymentRecord,
	SubscriptionState,
} from "@/api/contracts/learner/subscription";

/**
 * Formats the verified payment method from the transaction result.
 * Displays "<Channel> via SSLCommerz" when the gateway returned a specific channel,
 * or falls back to "SSLCommerz" when the channel is unavailable. Never hardcodes bKash.
 */
export function formatPaymentMethodDisplay(
	payment: Pick<
		SanitizedPaymentRecord,
		"paymentMethod" | "paymentGateway" | "provider"
	>,
): string {
	const gateway = payment.paymentGateway || "SSLCommerz";
	const channel = payment.paymentMethod?.trim();
	if (channel) {
		return `${channel} via ${gateway}`;
	}
	return gateway;
}

export function getPaymentProviderLabel(provider: PaymentProviderName): string {
	switch (provider) {
		case "sslcommerz":
			return "SSLCommerz";
		case "bkash":
			return "bKash via SSLCommerz";
		case "nagad":
			return "Nagad via SSLCommerz";
		case "card":
			return "Card via SSLCommerz";
		case "manual_sandbox":
			return "SSLCommerz";
	}
}

export function getPaymentStatusLabel(
	status: PaymentStatus,
	cancelledByUser?: boolean,
	riskReviewRequired?: boolean,
): string {
	if (status === "pending" && riskReviewRequired) return "Under review";
	if (status === "failed" && cancelledByUser) return "Cancelled";
	switch (status) {
		case "completed":
			return "Completed";
		case "pending":
			return "Pending";
		case "failed":
			return "Failed";
		case "refunded":
			return "Refunded";
	}
}

export function getSubscriptionStateLabel(state: SubscriptionState): string {
	switch (state) {
		case "free":
			return "Free plan";
		case "active_paid_pass":
			return "Active";
		case "expired_paid_pass":
			return "Expired";
	}
}

export function getRefundStatusLabel(status: RefundRequestStatus): string {
	switch (status) {
		case "pending":
			return "Pending review";
		case "approved":
			return "Approved";
		case "rejected":
			return "Rejected";
	}
}

export function getBatchStatusLabel(status: BatchStatus): string {
	switch (status) {
		case "open":
			return "Open";
		case "full":
			return "Full";
		case "active":
			return "Active";
		case "completed":
			return "Completed";
		case "archived":
			return "Archived";
	}
}

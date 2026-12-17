import type {
	BatchStatus,
	CheckoutPaymentMethod,
	PaymentProviderName,
	PaymentStatus,
	RefundRequestStatus,
	SubscriptionState,
} from "@/api/contracts/learner/subscription";

export const PAYMENT_METHOD_OPTIONS: Array<{
	value: CheckoutPaymentMethod;
	label: string;
	category: string;
	description: string;
	monogram: string;
}> = [
	{
		value: "bkash",
		label: "bKash",
		category: "Mobile wallet",
		description: "Simulated mobile wallet checkout in BDT (sandbox only).",
		monogram: "BK",
	},
	{
		value: "nagad",
		label: "Nagad",
		category: "Mobile wallet",
		description: "Simulated mobile wallet checkout in BDT (sandbox only).",
		monogram: "NG",
	},
	{
		value: "card",
		label: "Debit or credit card",
		category: "Bank card",
		description:
			"Simulated local or international bank card checkout (sandbox only).",
		monogram: "CD",
	},
];

export function getPaymentProviderLabel(provider: PaymentProviderName): string {
	switch (provider) {
		case "bkash":
			return "bKash";
		case "nagad":
			return "Nagad";
		case "card":
			return "Debit or credit card";
		case "manual_sandbox":
			return "Sandbox";
	}
}

export function getPaymentStatusLabel(
	status: PaymentStatus,
	cancelledByUser?: boolean,
): string {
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
			return "Free · Skill Check";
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

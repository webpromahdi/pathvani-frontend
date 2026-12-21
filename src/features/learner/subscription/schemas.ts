import { z } from "zod";

export const checkoutTermsSchema = z.object({
	acknowledgedTerms: z.boolean().refine((val) => val === true, {
		message:
			"Please accept the Terms & Conditions before continuing to SSLCommerz.",
	}),
});

export type CheckoutTermsValues = z.infer<typeof checkoutTermsSchema>;

export const refundRequestFormSchema = z.object({
	reason: z
		.string()
		.trim()
		.min(10, "Please provide a clear refund reason (at least 10 characters).")
		.max(1000, "Refund reason cannot exceed 1000 characters."),
	serviceFailureClaim: z.boolean(),
});

export type RefundRequestFormValues = z.infer<typeof refundRequestFormSchema>;

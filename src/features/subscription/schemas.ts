import { z } from "zod";

export const checkoutFormSchema = z.object({
	provider: z.enum(["bkash", "nagad", "card"], {
		message: "Select a payment method to continue.",
	}),
	acknowledgedTerms: z.boolean().refine((val) => val === true, {
		message:
			"You must acknowledge the 3-Month Pass service conditions and refund policy before continuing.",
	}),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export const refundRequestFormSchema = z.object({
	reason: z
		.string()
		.trim()
		.min(10, "Please provide a clear refund reason (at least 10 characters).")
		.max(1000, "Refund reason cannot exceed 1000 characters."),
	serviceFailureClaim: z.boolean(),
});

export type RefundRequestFormValues = z.infer<typeof refundRequestFormSchema>;

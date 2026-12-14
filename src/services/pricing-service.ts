import {
	pricingFaqs,
	pricingPlans,
	pricingPolicies,
} from "@/data/mocks/pricing";
import { clone, mockRequest } from "@/services/mock-client";

export const pricingService = {
	getPricing() {
		return mockRequest(
			() =>
				clone({
					plans: pricingPlans,
					policies: pricingPolicies,
					faqs: pricingFaqs,
				}),
			300,
		);
	},
};

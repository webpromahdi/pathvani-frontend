import {
	pricingComparisonFootnote,
	pricingComparisonGroups,
	pricingFaqs,
	pricingPlans,
	pricingPolicies,
} from "@/mocks/data/pricing";
import { clone, mockRequest } from "@/mocks/runtime";

export const pricingService = {
	getPricing() {
		return mockRequest(
			() =>
				clone({
					plans: pricingPlans,
					comparisonGroups: pricingComparisonGroups,
					comparisonFootnote: pricingComparisonFootnote,
					policies: pricingPolicies,
					faqs: pricingFaqs,
				}),
			300,
		);
	},
};

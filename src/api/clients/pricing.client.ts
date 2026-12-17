import type { PricingPlan, PricingPolicy } from "@/api/contracts/pricing";
import { httpRequest } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import { pricingService } from "@/mocks/handlers/pricing.handler";
import type { FaqItem } from "@/types/content";

export interface PricingCatalog {
	plans: PricingPlan[];
	policies: PricingPolicy[];
	faqs: FaqItem[];
}

export const pricingClient = {
	getPricing: (): Promise<PricingCatalog> =>
		isMockMode
			? pricingService.getPricing()
			: httpRequest<PricingCatalog>("/api/v1/pricing"),
};

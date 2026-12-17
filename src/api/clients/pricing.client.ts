import type { PricingCatalog } from "@/api/contracts/pricing";
import { httpRequest } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import { pricingService } from "@/mocks/handlers/pricing.handler";

export type { PricingCatalog };

export const pricingClient = {
	getPricing: (): Promise<PricingCatalog> =>
		isMockMode
			? pricingService.getPricing()
			: httpRequest<PricingCatalog>("/api/v1/pricing"),
};

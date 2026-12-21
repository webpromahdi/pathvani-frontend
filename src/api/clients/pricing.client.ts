import type {
	BackendPassPlanDisclosure,
	PricingCatalog,
} from "@/api/contracts/pricing";
import { httpRequest } from "@/api/http-client";
import { buildPricingCatalogFromPassPlan } from "@/config/pricing";

export type { BackendPassPlanDisclosure, PricingCatalog };

export interface GetPricingOptions {
	careerTrackSlug?: string;
	baseUrl?: string;
}

export const pricingClient = {
	getPassPlan: async (
		options: GetPricingOptions = {},
	): Promise<BackendPassPlanDisclosure> =>
		httpRequest<BackendPassPlanDisclosure>("/api/v1/payments/plans", {
			method: "GET",
			baseUrl: options.baseUrl,
			query: {
				careerTrackSlug: options.careerTrackSlug?.trim() || undefined,
			},
		}),

	getPricing: async (
		options: GetPricingOptions = {},
	): Promise<PricingCatalog> => {
		const passPlan = await pricingClient.getPassPlan(options);
		return buildPricingCatalogFromPassPlan(passPlan);
	},
};

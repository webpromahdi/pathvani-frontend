"use client";

import { useQuery } from "@tanstack/react-query";
import { pricingService } from "@/services/pricing-service";

export const usePricing = () =>
	useQuery({
		queryKey: ["pricing"],
		queryFn: () => pricingService.getPricing(),
	});

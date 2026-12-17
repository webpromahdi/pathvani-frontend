"use client";

import { useQuery } from "@tanstack/react-query";
import { pricingClient } from "@/api/clients/pricing.client";

export const usePricing = () =>
	useQuery({
		queryKey: ["pricing"],
		queryFn: () => pricingClient.getPricing(),
	});

import type { Metadata } from "next";
import PricingView from "@/features/pricing/screens/PricingScreen";

export const metadata: Metadata = {
	title: "Pricing",
};

export default function PricingPage() {
	return <PricingView />;
}

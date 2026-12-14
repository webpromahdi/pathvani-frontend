import type { Metadata } from "next";
import CheckoutView from "./checkout-view";

export const metadata: Metadata = {
	title: "3-Month Pass Checkout",
};

export default function LearnerCheckoutPage() {
	return <CheckoutView />;
}

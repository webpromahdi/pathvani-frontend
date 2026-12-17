import type { Metadata } from "next";
import PaymentHistoryView from "@/features/learner/subscription/screens/PaymentHistoryScreen";

export const metadata: Metadata = {
	title: "Payment History",
};

export default function LearnerPaymentHistoryPage() {
	return <PaymentHistoryView />;
}

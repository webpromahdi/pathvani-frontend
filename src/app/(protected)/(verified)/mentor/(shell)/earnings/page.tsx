import type { Metadata } from "next";
import MentorEarningsScreen from "@/features/mentor/earnings/screens/MentorEarningsScreen";

export const metadata: Metadata = {
	title: "My Earnings",
};

export default function MentorEarningsPage() {
	return <MentorEarningsScreen />;
}

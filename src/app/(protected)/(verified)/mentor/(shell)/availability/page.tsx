import type { Metadata } from "next";
import MentorAvailabilityScreen from "@/features/mentor/availability/screens/MentorAvailabilityScreen";

export const metadata: Metadata = {
	title: "My Availability",
};

export default function MentorAvailabilityPage() {
	return <MentorAvailabilityScreen />;
}

import type { Metadata } from "next";
import MentorInterviewsScreen from "@/features/mentor/interviews/screens/MentorInterviewsScreen";

export const metadata: Metadata = {
	title: "My Interviews",
};

export default function MentorInterviewsPage() {
	return <MentorInterviewsScreen />;
}

import type { Metadata } from "next";
import ProfessionalMockInterviewsScreen from "@/features/learner/interviews/screens/ProfessionalMockInterviewsScreen";

export const metadata: Metadata = {
	title: "Professional Mock Interviews",
};

export default function ProfessionalMockInterviewsPage() {
	return <ProfessionalMockInterviewsScreen />;
}

import type { Metadata } from "next";
import PeerMockInterviewsScreen from "@/features/learner/interviews/screens/PeerMockInterviewsScreen";

export const metadata: Metadata = {
	title: "Peer Mock Interviews",
};

export default function PeerMockInterviewsPage() {
	return <PeerMockInterviewsScreen />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import SkillMapScreen from "@/features/learner/scoring/screens/SkillMapScreen";

export const metadata: Metadata = {
	title: "Skill Map",
};

export default function SkillMapPage() {
	return (
		<Suspense fallback={<LoadingState label="Loading Skill Map" />}>
			<SkillMapScreen />
		</Suspense>
	);
}

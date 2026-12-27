import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import SkillProgressScreen from "@/features/learner/skill-progress/screens/SkillProgressScreen";

export const metadata: Metadata = {
	title: "My Skill Progress",
};

export default function SkillMapPage() {
	return (
		<Suspense fallback={<LoadingState label="Loading My Skill Progress" />}>
			<SkillProgressScreen />
		</Suspense>
	);
}

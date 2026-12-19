import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import SkillGapReportView from "@/features/learner/diagnose/screens/SkillGapReportScreen";

export const metadata: Metadata = {
	title: "Skill Test results",
};

export default function SkillGapReportPage() {
	return (
		<Suspense
			fallback={<LoadingState label="Loading your Skill Test results" />}
		>
			<SkillGapReportView />
		</Suspense>
	);
}

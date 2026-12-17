import type { Metadata } from "next";
import SkillGapReportView from "@/features/learner/diagnose/screens/SkillGapReportScreen";

export const metadata: Metadata = {
	title: "Skill-Gap Report",
};

export default function SkillGapReportPage() {
	return <SkillGapReportView />;
}

import type { Metadata } from "next";
import SkillGapReportView from "./skill-gap-report-view";

export const metadata: Metadata = {
	title: "Skill-Gap Report",
};

export default function SkillGapReportPage() {
	return <SkillGapReportView />;
}

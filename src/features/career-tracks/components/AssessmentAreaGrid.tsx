import { CodeXmlIcon } from "lucide-react";
import type { CareerTrackAssessmentArea } from "@/api/contracts/career-track";
import { ASSESSMENT_AREA_ICONS } from "@/features/career-tracks/lib/icons";

type AssessmentAreaGridProps = {
	areas: CareerTrackAssessmentArea[];
};

/**
 * Bordered 3×2 desktop grid displaying role-specific Skill Test coverage areas
 * with crisp 1px inner dividers and semantic tokens for light/dark themes.
 */
export default function AssessmentAreaGrid({ areas }: AssessmentAreaGridProps) {
	if (areas.length === 0) return null;

	return (
		<ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
			{areas.map((area) => {
				const Icon = ASSESSMENT_AREA_ICONS[area.icon] ?? CodeXmlIcon;
				return (
					<li
						key={area.id}
						className="flex items-start gap-4 bg-background p-5 sm:px-6 sm:py-5"
					>
						<Icon
							className="mt-0.5 size-5 shrink-0 stroke-[1.7] text-primary"
							aria-hidden="true"
						/>
						<div className="min-w-0">
							<p className="text-[15px] font-bold text-foreground">
								{area.title}
							</p>
							<p className="mt-0.5 text-xs/relaxed text-muted-foreground sm:text-[13px]">
								{area.description}
							</p>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

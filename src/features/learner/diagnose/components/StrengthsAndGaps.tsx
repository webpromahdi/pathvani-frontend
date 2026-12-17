import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";

export default function StrengthsAndGaps({
	report,
}: {
	report: SkillGapReport;
}) {
	const columns = [
		{
			title: "Existing strengths",
			items: report.strengths,
			empty: "No clear strengths were identified in this Skill Test yet.",
		},
		{
			title: "Weak concepts",
			items: report.weakConcepts,
			empty: "No concepts fell into the needs-improvement range.",
		},
		{
			title: "Missing knowledge",
			items: report.missingKnowledge,
			empty: "Your written answers covered the expected key ideas.",
		},
		{
			title: "Written communication",
			items: report.communication,
			empty: "No observations.",
		},
	];
	return (
		<div className="grid gap-px border bg-border md:grid-cols-2">
			{columns.map((column) => (
				<section
					key={column.title}
					className="flex flex-col gap-3 bg-background p-6"
				>
					<h3 className="text-base font-semibold text-foreground">
						{column.title}
					</h3>
					{column.items.length > 0 ? (
						<ul className="flex flex-col gap-2 text-[15px]/relaxed text-foreground">
							{column.items.map((item) => (
								<li key={item} className="flex gap-2.5">
									<span
										aria-hidden="true"
										className="mt-2.5 size-1 shrink-0 bg-primary"
									/>
									{item}
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-muted-foreground">{column.empty}</p>
					)}
				</section>
			))}
		</div>
	);
}

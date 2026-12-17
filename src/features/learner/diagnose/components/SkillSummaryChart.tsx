"use client";

import {
	Bar,
	BarChart,
	CartesianGrid,
	LabelList,
	XAxis,
	YAxis,
} from "recharts";
import type { SkillAssessment } from "@/api/contracts/learner/diagnostic";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";

const config = {
	estimate: { label: "Skill Test estimate", color: "var(--primary)" },
} satisfies ChartConfig;

/** One horizontal bar per assessed skill. Unassessed skills are listed, never charted as zero. */
export default function SkillSummaryChart({
	skills,
}: {
	skills: SkillAssessment[];
}) {
	const assessed = skills.filter((skill) => skill.estimate !== null);
	const unassessed = skills.filter((skill) => skill.estimate === null);
	const data = assessed.map((skill) => ({
		skill: skill.skillName,
		estimate: skill.estimate ?? 0,
	}));

	return (
		<figure className="flex flex-col gap-4">
			<ChartContainer
				config={config}
				className="aspect-auto w-full"
				style={{ height: Math.max(160, data.length * 64) }}
			>
				<BarChart
					data={data}
					layout="vertical"
					margin={{ left: 0, right: 40, top: 4, bottom: 4 }}
					accessibilityLayer
				>
					<CartesianGrid horizontal={false} strokeDasharray="2 4" />
					<XAxis
						type="number"
						domain={[0, 100]}
						ticks={[0, 25, 50, 75, 100]}
						tickLine={false}
						axisLine={false}
						fontSize={11}
					/>
					<YAxis
						type="category"
						dataKey="skill"
						width={124}
						tickLine={false}
						axisLine={false}
						fontSize={12}
					/>
					<ChartTooltip
						cursor={false}
						content={<ChartTooltipContent hideIndicator />}
					/>
					<Bar
						dataKey="estimate"
						fill="var(--color-estimate)"
						barSize={22}
						radius={0}
					>
						<LabelList
							dataKey="estimate"
							position="right"
							className="fill-foreground font-mono"
							fontSize={12}
						/>
					</Bar>
				</BarChart>
			</ChartContainer>
			<table className="sr-only">
				<caption>Skill Test estimate by skill, out of 100</caption>
				<thead>
					<tr>
						<th scope="col">Skill</th>
						<th scope="col">Estimate</th>
					</tr>
				</thead>
				<tbody>
					{skills.map((skill) => (
						<tr key={skill.skillId}>
							<th scope="row">{skill.skillName}</th>
							<td>{skill.estimate ?? "Not assessed"}</td>
						</tr>
					))}
				</tbody>
			</table>
			<figcaption className="flex flex-col gap-1 text-xs/relaxed text-muted-foreground">
				<span>
					Skill Test estimate out of 100, based on your submitted answers. This
					is not a Readiness Score.
				</span>
				{unassessed.length > 0 ? (
					<span>
						Not assessed in this Skill Test:{" "}
						{unassessed.map((skill) => skill.skillName).join(", ")}.
					</span>
				) : null}
			</figcaption>
		</figure>
	);
}

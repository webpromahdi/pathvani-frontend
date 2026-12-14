import { cn } from "@/lib/utils";

export default function SkillTags({
	skills,
	className,
}: {
	skills: string[];
	className?: string;
}) {
	return (
		<ul
			aria-label="Relevant skills"
			className={cn("flex flex-wrap gap-1.5", className)}
		>
			{skills.map((skill) => (
				<li
					key={skill}
					className="border bg-background px-2 py-1 font-mono text-xs text-muted-foreground"
				>
					{skill}
				</li>
			))}
		</ul>
	);
}

import type { ReactNode } from "react";

export default function AuthFormHeader({
	title,
	description,
}: {
	title: string;
	description?: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-2">
			<h1 className="text-page font-semibold text-foreground">{title}</h1>
			{description ? (
				<p className="text-[15px]/relaxed text-muted-foreground">
					{description}
				</p>
			) : null}
		</div>
	);
}

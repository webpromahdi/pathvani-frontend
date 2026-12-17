import type { ReactNode } from "react";

export default function AuthFormHeader({
	title,
	description,
}: {
	title: string;
	description?: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<h1 className="text-page font-semibold text-foreground">{title}</h1>
			{description ? (
				<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]/relaxed">
					{description}
				</p>
			) : null}
		</div>
	);
}

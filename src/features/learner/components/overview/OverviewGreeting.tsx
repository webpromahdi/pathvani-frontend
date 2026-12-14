import type { ReactNode } from "react";

export default function OverviewGreeting({
	name,
	description,
	meta,
}: {
	name: string;
	description: ReactNode;
	meta?: ReactNode;
}) {
	const firstName = name.split(" ")[0];
	return (
		<header className="flex flex-col gap-3">
			<h1 className="text-page font-semibold text-foreground">
				Welcome, {firstName}
			</h1>
			<p className="max-w-2xl text-base/relaxed text-muted-foreground">
				{description}
			</p>
			{meta ? (
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
					{meta}
				</div>
			) : null}
		</header>
	);
}

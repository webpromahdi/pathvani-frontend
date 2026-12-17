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
		<header className="flex flex-col gap-2">
			<h1 className="text-page font-bold tracking-[-0.025em] text-foreground">
				Welcome back, {firstName}
			</h1>
			<p className="max-w-2xl text-sm/relaxed text-muted-foreground sm:text-[15px]/relaxed">
				{description}
			</p>
			{meta ? (
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-sm">
					{meta}
				</div>
			) : null}
		</header>
	);
}

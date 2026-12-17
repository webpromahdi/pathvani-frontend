import type { ReactNode } from "react";

export default function FormSection({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children: ReactNode;
}) {
	return (
		<fieldset className="grid gap-6 border-t pt-8 first:border-t-0 first:pt-0 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
			<div className="flex flex-col gap-1">
				<legend className="text-base font-semibold text-foreground">
					{title}
				</legend>
				{description ? (
					<p className="text-[13px]/relaxed text-muted-foreground">
						{description}
					</p>
				) : null}
			</div>
			<div className="flex min-w-0 flex-col gap-5">{children}</div>
		</fieldset>
	);
}

import type { ReactNode } from "react";
import Eyebrow from "@/components/shared/Eyebrow";
import { cn } from "@/lib/utils";

type WorkspacePageHeaderProps = {
	eyebrow?: string;
	title: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
	className?: string;
};

export default function WorkspacePageHeader({
	eyebrow,
	title,
	description,
	actions,
	className,
}: WorkspacePageHeaderProps) {
	return (
		<header
			className={cn(
				"flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between",
				className,
			)}
		>
			<div className="flex max-w-3xl flex-col gap-3">
				{eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
				<h1 className="text-page font-semibold text-balance text-foreground">
					{title}
				</h1>
				{description ? (
					<p className="text-base/relaxed text-pretty text-muted-foreground">
						{description}
					</p>
				) : null}
			</div>
			{actions ? (
				<div className="flex shrink-0 flex-col gap-3 sm:flex-row">
					{actions}
				</div>
			) : null}
		</header>
	);
}

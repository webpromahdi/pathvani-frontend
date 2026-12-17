import { FlaskConicalIcon } from "lucide-react";
import type { ReactNode } from "react";
import { isAuthMockMode, isMockMode } from "@/config/env";

/** Visibly marks helper content that exists only while running in mock prototype mode. */
export default function PrototypeNote({
	children,
	scope = "api",
}: {
	children: ReactNode;
	scope?: "api" | "auth";
}) {
	const visible = scope === "auth" ? isAuthMockMode : isMockMode;
	if (!visible) return null;
	return (
		<div className="flex gap-3 border border-dashed border-input bg-surface px-4 py-3 text-[13px]/relaxed text-muted-foreground">
			<FlaskConicalIcon
				className="mt-0.5 size-4 shrink-0 text-primary"
				aria-hidden="true"
			/>
			<div className="flex flex-col gap-1 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_code]:font-mono [&_code]:text-foreground">
				{children}
			</div>
		</div>
	);
}

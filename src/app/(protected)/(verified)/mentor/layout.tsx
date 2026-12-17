import type { ReactNode } from "react";
import { RequireRole } from "@/app/guards";
import RoleWorkspaceShell from "@/features/workspace/components/RoleWorkspaceShell";

export default function MentorLayout({ children }: { children: ReactNode }) {
	return (
		<RequireRole role="mentor">
			<RoleWorkspaceShell role="mentor">{children}</RoleWorkspaceShell>
		</RequireRole>
	);
}

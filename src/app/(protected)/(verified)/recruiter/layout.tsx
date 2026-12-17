import type { ReactNode } from "react";
import { RequireRole } from "@/app/guards";
import RoleWorkspaceShell from "@/features/workspace/components/RoleWorkspaceShell";

export default function RecruiterLayout({ children }: { children: ReactNode }) {
	return (
		<RequireRole role="recruiter">
			<RoleWorkspaceShell role="recruiter">{children}</RoleWorkspaceShell>
		</RequireRole>
	);
}

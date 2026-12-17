import type { ReactNode } from "react";
import { RequireRole } from "@/app/guards";
import RoleWorkspaceShell from "@/features/workspace/components/RoleWorkspaceShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
	return (
		<RequireRole role="platform_admin">
			<RoleWorkspaceShell role="platform_admin">{children}</RoleWorkspaceShell>
		</RequireRole>
	);
}

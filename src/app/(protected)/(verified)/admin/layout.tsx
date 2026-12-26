import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import RoleWorkspaceShell from "@/features/workspace/components/RoleWorkspaceShell";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function AdminLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["platform_admin"]} hydrateClient={false}>
				<RequireRole role="platform_admin">
					<RoleWorkspaceShell role="platform_admin">
						{children}
					</RoleWorkspaceShell>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

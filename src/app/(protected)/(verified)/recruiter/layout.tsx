import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import RoleWorkspaceShell from "@/features/workspace/components/RoleWorkspaceShell";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function RecruiterLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["recruiter"]} hydrateClient={false}>
				<RequireRole role="recruiter">
					<RoleWorkspaceShell role="recruiter">{children}</RoleWorkspaceShell>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

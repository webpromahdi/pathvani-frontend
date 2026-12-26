import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import RoleWorkspaceShell from "@/features/workspace/components/RoleWorkspaceShell";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function MentorLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["mentor"]} hydrateClient={false}>
				<RequireRole role="mentor">
					<RoleWorkspaceShell role="mentor">{children}</RoleWorkspaceShell>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function LearnerRoleLayout({
	children,
}: {
	children: ReactNode;
}) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["learner"]} hydrateClient={false}>
				<RequireRole role="learner">{children}</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

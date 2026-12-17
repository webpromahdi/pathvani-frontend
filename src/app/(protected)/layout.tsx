import { type ReactNode, Suspense } from "react";
import { RequireAuth } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate allowMustChangePassword>
				<RequireAuth>{children}</RequireAuth>
			</ServerProtectedGate>
		</Suspense>
	);
}

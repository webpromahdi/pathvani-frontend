import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { RequireAuth, RequirePasswordCurrent, RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { env } from "@/config/env";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function DevLayout({ children }: { children: ReactNode }) {
	if (!env.enableDevTools) {
		notFound();
	}

	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["learner"]}>
				<RequireAuth>
					<RequirePasswordCurrent>
						<RequireRole role="learner">{children}</RequireRole>
					</RequirePasswordCurrent>
				</RequireAuth>
			</ServerProtectedGate>
		</Suspense>
	);
}

import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { MentorStoreProvider } from "@/features/mentor/store/MentorStoreContext";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function MentorLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["mentor"]} hydrateClient={false}>
				<RequireRole role="mentor">
					<MentorStoreProvider>{children}</MentorStoreProvider>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

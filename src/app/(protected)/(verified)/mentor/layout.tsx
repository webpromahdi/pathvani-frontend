import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { MentorUiProvider } from "@/features/mentor/shared/MentorUiContext";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function MentorLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["mentor"]} hydrateClient={false}>
				<RequireRole role="mentor">
					<MentorUiProvider>{children}</MentorUiProvider>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

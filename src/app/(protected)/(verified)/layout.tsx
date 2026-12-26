import { type ReactNode, Suspense } from "react";
import { RequirePasswordCurrent } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function VerifiedPasswordLayout({
	children,
}: {
	children: ReactNode;
}) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate hydrateClient={false}>
				<RequirePasswordCurrent>{children}</RequirePasswordCurrent>
			</ServerProtectedGate>
		</Suspense>
	);
}

import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import { AdminFilterProvider } from "@/features/admin/shared/AdminFilterContext";
import AdminShell from "@/features/admin/shared/AdminShell";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function AdminLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["platform_admin"]} hydrateClient={false}>
				<RequireRole role="platform_admin">
					<AdminFilterProvider>
						<AdminShell>{children}</AdminShell>
					</AdminFilterProvider>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

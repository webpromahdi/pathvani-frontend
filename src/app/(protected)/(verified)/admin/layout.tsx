import { type ReactNode, Suspense } from "react";
import { RequireRole } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import AdminShell from "@/features/admin/shared/AdminShell";
import { AdminStoreProvider } from "@/features/admin/store/admin-store";
import { ServerProtectedGate } from "@/server/auth-gate";

export default function AdminLayout({ children }: { children: ReactNode }) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<ServerProtectedGate roles={["platform_admin"]} hydrateClient={false}>
				<RequireRole role="platform_admin">
					<AdminStoreProvider>
						<AdminShell>{children}</AdminShell>
					</AdminStoreProvider>
				</RequireRole>
			</ServerProtectedGate>
		</Suspense>
	);
}

import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import type { UserRole } from "@/api/contracts/auth";
import { getPostAuthDestination, ROUTES } from "@/config/routes";
import { AuthSessionHydrator } from "@/features/auth/components/AuthSessionContext";
import { verifyServerAuth } from "@/server/dal";

export interface ServerProtectedGateProps {
	children: ReactNode;
	roles?: readonly UserRole[];
	allowMustChangePassword?: boolean;
	/**
	 * Set `false` on nested gates whose ancestor already mounted
	 * `AuthSessionHydrator` (e.g., `(protected)/layout.tsx`), avoiding
	 * redundant client hydration providers and effects.
	 */
	hydrateClient?: boolean;
}

/**
 * Authoritative Server Component protection boundary compatible with Next.js 16
 * `cacheComponents: true` (always mount inside `<Suspense>`).
 *
 * Verifies the cookie-backed backend session via `verifyServerAuth()` (memoized per request),
 * enforces `mustChangePassword` and optional RBAC roles on the server, and hydrates
 * the verified session to client hooks without exposing protected UI to unauthenticated users.
 */
export async function ServerProtectedGate({
	children,
	roles,
	allowMustChangePassword = false,
	hydrateClient = true,
}: ServerProtectedGateProps) {
	const auth = await verifyServerAuth();

	if (auth.status === "unauthenticated") {
		redirect(ROUTES.login);
	}

	if (auth.status === "needs_refresh") {
		if (!hydrateClient) return <>{children}</>;
		return (
			<AuthSessionHydrator session={null} needsRefresh>
				{children}
			</AuthSessionHydrator>
		);
	}

	const { session } = auth;

	if (session.user.mustChangePassword && !allowMustChangePassword) {
		redirect(ROUTES.changePassword);
	}

	if (roles && roles.length > 0 && !roles.includes(session.user.role)) {
		redirect(getPostAuthDestination(session.user));
	}

	if (!hydrateClient) return <>{children}</>;

	return (
		<AuthSessionHydrator session={session}>{children}</AuthSessionHydrator>
	);
}

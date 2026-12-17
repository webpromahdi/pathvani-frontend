import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import { ROLE_SEGMENTS, ROUTES, roleFromSegment } from "@/config/routes";

export function generateStaticParams() {
	return Object.values(ROLE_SEGMENTS).map((role) => ({ role }));
}

async function LegacyWorkspaceRedirect({
	params,
}: {
	params: Promise<{ role: string }>;
}) {
	const { role: segment } = await params;
	const role = roleFromSegment(segment);
	redirect(role ? ROUTES.workspace(role) : ROUTES.home);
	return null;
}

/** Backwards-compatible redirect from legacy `/workspace/:role` URLs to dedicated role routes. */
export default function LegacyWorkspaceRolePage({
	params,
}: {
	params: Promise<{ role: string }>;
}) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<LegacyWorkspaceRedirect params={params} />
		</Suspense>
	);
}

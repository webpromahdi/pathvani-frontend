import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import { ROLE_LABELS } from "@/lib/roles";
import { ROLE_SEGMENTS, roleFromSegment } from "@/lib/routes";
import WorkspacePlaceholderView from "./workspace-placeholder-view";

export function generateStaticParams() {
	return Object.values(ROLE_SEGMENTS).map((role) => ({ role }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ role: string }>;
}): Promise<Metadata> {
	const { role: segment } = await params;
	const role = roleFromSegment(segment);
	return { title: role ? `${ROLE_LABELS[role]} Workspace` : "Workspace" };
}

async function WorkspaceResolver({
	params,
}: {
	params: Promise<{ role: string }>;
}) {
	const { role } = await params;
	return <WorkspacePlaceholderView segment={role} />;
}

export default function WorkspacePlaceholderPage({
	params,
}: {
	params: Promise<{ role: string }>;
}) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<WorkspaceResolver params={params} />
		</Suspense>
	);
}

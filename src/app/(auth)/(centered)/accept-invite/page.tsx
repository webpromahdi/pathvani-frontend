import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AcceptInviteView from "@/features/auth/screens/AcceptInviteScreen";

export const metadata: Metadata = {
	title: "Activate Invitation",
};

export default function AcceptInvitePage() {
	return (
		<Suspense
			fallback={<LoadingState label="Checking invitation" className="py-16" />}
		>
			<AcceptInviteView />
		</Suspense>
	);
}

import { type ReactNode, Suspense } from "react";
import { GuestOnly } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import AuthSplitLayout from "@/components/shells/AuthSplitShell";

export default function AuthSplitGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<GuestOnly>
				<AuthSplitLayout>{children}</AuthSplitLayout>
			</GuestOnly>
		</Suspense>
	);
}

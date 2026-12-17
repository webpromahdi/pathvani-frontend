import { type ReactNode, Suspense } from "react";
import { GuestOnly } from "@/app/guards";
import { LoadingState } from "@/components/shared/QueryState";
import AuthCenteredLayout from "@/components/shells/AuthCenteredShell";

export default function AuthCenteredGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return (
		<Suspense fallback={<LoadingState className="min-h-svh" />}>
			<GuestOnly>
				<AuthCenteredLayout>{children}</AuthCenteredLayout>
			</GuestOnly>
		</Suspense>
	);
}

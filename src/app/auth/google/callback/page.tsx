import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AuthCenteredLayout from "@/components/shells/AuthCenteredShell";
import GoogleCallbackScreen from "@/features/auth/screens/GoogleCallbackScreen";

export const metadata: Metadata = {
	title: "Signing in with Google",
};

export default function GoogleCallbackPage() {
	return (
		<AuthCenteredLayout>
			<Suspense
				fallback={
					<LoadingState label="Completing Google sign-in" className="py-16" />
				}
			>
				<GoogleCallbackScreen />
			</Suspense>
		</AuthCenteredLayout>
	);
}

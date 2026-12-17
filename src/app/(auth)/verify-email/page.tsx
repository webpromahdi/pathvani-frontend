import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import VerifyEmailView from "@/features/auth/screens/VerifyEmailScreen";

export const metadata: Metadata = {
	title: "Verify Email",
};

export default function VerifyEmailPage() {
	return (
		<Suspense fallback={<LoadingState className="py-16" />}>
			<VerifyEmailView />
		</Suspense>
	);
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import ResetPasswordView from "@/features/auth/screens/ResetPasswordScreen";

export const metadata: Metadata = {
	title: "Reset Password",
};

export default function ResetPasswordPage() {
	return (
		<Suspense
			fallback={<LoadingState label="Checking reset link" className="py-16" />}
		>
			<ResetPasswordView />
		</Suspense>
	);
}

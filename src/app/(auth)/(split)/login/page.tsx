import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import LoginView from "@/features/auth/screens/LoginScreen";
import { getPublicDemoAccounts } from "@/server/demo-accounts";

export const metadata: Metadata = {
	title: "Log In",
};

export default function LoginPage() {
	const demoAccounts = getPublicDemoAccounts();

	return (
		<Suspense fallback={<LoadingState className="py-16" />}>
			<LoginView demoAccounts={demoAccounts} />
		</Suspense>
	);
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import RegisterView from "@/features/auth/screens/RegisterScreen";

export const metadata: Metadata = {
	title: "Create Account",
};

export default function RegisterPage() {
	return (
		<Suspense fallback={<LoadingState className="py-16" />}>
			<RegisterView />
		</Suspense>
	);
}

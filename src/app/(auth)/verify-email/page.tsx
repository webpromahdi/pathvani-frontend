import type { Metadata } from "next";
import VerifyEmailView from "@/features/auth/screens/VerifyEmailScreen";

export const metadata: Metadata = {
	title: "Verify Email",
};

export default function VerifyEmailPage() {
	return <VerifyEmailView />;
}

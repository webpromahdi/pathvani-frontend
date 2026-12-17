import type { Metadata } from "next";
import ForgotPasswordView from "@/features/auth/screens/ForgotPasswordScreen";

export const metadata: Metadata = {
	title: "Forgot Password",
};

export default function ForgotPasswordPage() {
	return <ForgotPasswordView />;
}

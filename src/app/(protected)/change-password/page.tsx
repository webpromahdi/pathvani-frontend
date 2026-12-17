import type { Metadata } from "next";
import ChangePasswordView from "@/features/auth/screens/ChangePasswordScreen";

export const metadata: Metadata = {
	title: "Change Password",
};

export default function ChangePasswordPage() {
	return <ChangePasswordView />;
}

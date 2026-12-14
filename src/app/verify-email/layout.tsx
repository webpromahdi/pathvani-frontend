import type { ReactNode } from "react";
import AuthCenteredLayout from "@/layouts/AuthCenteredLayout";

export default function VerifyEmailLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <AuthCenteredLayout>{children}</AuthCenteredLayout>;
}

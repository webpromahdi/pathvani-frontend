import type { ReactNode } from "react";
import AuthCenteredLayout from "@/components/shells/AuthCenteredShell";

export default function VerifyEmailLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <AuthCenteredLayout>{children}</AuthCenteredLayout>;
}

import type { ReactNode } from "react";
import AuthCenteredLayout from "@/layouts/AuthCenteredLayout";

export default function ChangePasswordLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <AuthCenteredLayout>{children}</AuthCenteredLayout>;
}

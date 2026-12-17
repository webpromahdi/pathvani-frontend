import type { ReactNode } from "react";
import PublicLayout from "@/components/shells/PublicShell";

export default function PublicGroupLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <PublicLayout>{children}</PublicLayout>;
}

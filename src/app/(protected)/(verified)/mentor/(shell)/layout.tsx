import type { ReactNode } from "react";
import MentorShell from "@/features/mentor/shared/components/MentorShell";

export default function MentorShellLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <MentorShell>{children}</MentorShell>;
}

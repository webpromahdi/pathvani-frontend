import type { ReactNode } from "react";
import { RequirePasswordCurrent } from "@/app/guards";

export default function VerifiedPasswordLayout({
	children,
}: {
	children: ReactNode;
}) {
	return <RequirePasswordCurrent>{children}</RequirePasswordCurrent>;
}

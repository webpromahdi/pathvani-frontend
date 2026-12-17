import type { Metadata } from "next";
import NotFoundView from "@/components/shared/NotFoundView";
import PublicLayout from "@/components/shells/PublicShell";

export const metadata: Metadata = {
	title: "Page not found",
};

export default function NotFound() {
	return (
		<PublicLayout>
			<NotFoundView />
		</PublicLayout>
	);
}

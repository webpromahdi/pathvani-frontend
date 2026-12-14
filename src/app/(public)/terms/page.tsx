import type { Metadata } from "next";
import ContentPendingView, {
	PENDING_PAGES,
} from "@/components/shared/ContentPendingView";

export const metadata: Metadata = {
	title: PENDING_PAGES.terms.title,
};

export default function TermsPage() {
	return <ContentPendingView page="terms" />;
}

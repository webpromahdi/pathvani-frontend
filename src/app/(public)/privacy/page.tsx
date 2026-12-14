import type { Metadata } from "next";
import ContentPendingView, {
	PENDING_PAGES,
} from "@/components/shared/ContentPendingView";

export const metadata: Metadata = {
	title: PENDING_PAGES.privacy.title,
};

export default function PrivacyPage() {
	return <ContentPendingView page="privacy" />;
}

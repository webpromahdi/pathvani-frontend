import type { Metadata } from "next";
import ContentPendingView, {
	PENDING_PAGES,
} from "@/components/shared/ContentPendingView";

export const metadata: Metadata = {
	title: PENDING_PAGES.contact.title,
};

export default function ContactPage() {
	return <ContentPendingView page="contact" />;
}

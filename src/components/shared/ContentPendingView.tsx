import SectionHeading from "@/components/shared/SectionHeading";

export const PENDING_PAGES = {
	terms: {
		title: "Terms of Service",
		description:
			"Pathvani's Terms of Service are being finalized and will be published here before launch.",
	},
	privacy: {
		title: "Privacy Policy",
		description:
			"Pathvani's Privacy Policy is being finalized and will be published here before launch.",
	},
	contact: {
		title: "Contact",
		description:
			"Official contact channels will be published here before launch.",
	},
} as const;

export default function ContentPendingView({
	page,
}: {
	page: keyof typeof PENDING_PAGES;
}) {
	const content = PENDING_PAGES[page];
	return (
		<section className="container-site py-20 sm:py-28">
			<SectionHeading
				as="h1"
				eyebrow="Coming soon"
				title={content.title}
				description={content.description}
			/>
		</section>
	);
}

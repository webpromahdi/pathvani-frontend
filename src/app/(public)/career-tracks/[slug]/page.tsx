import type { Metadata } from "next";
import { Suspense } from "react";
import { careerTrackClient } from "@/api/clients/career-track.client";
import { LoadingState } from "@/components/shared/QueryState";
import CareerTrackDetailView from "@/features/career-tracks/screens/CareerTrackDetailScreen";

export function generateStaticParams() {
	return careerTrackClient.getStaticSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	return { title: careerTrackClient.getMetaTitle(slug) ?? "Career Track" };
}

async function CareerTrackDetailResolver({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	return <CareerTrackDetailView slug={slug} />;
}

export default function CareerTrackDetailPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	return (
		<Suspense
			fallback={<LoadingState label="Loading Career Track" className="py-40" />}
		>
			<CareerTrackDetailResolver params={params} />
		</Suspense>
	);
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import { careerTracks } from "@/data/mocks/career-tracks";
import CareerTrackDetailView from "./career-track-detail-view";

export function generateStaticParams() {
	return careerTracks.map((track) => ({ slug: track.slug }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const track = careerTracks.find((item) => item.slug === slug);
	return { title: track?.title ?? "Career Track" };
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

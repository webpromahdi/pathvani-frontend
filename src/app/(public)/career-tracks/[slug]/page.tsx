import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { careerTrackClient } from "@/api/clients/career-track.client";
import { LoadingState } from "@/components/shared/QueryState";
import { getServerApiBaseUrl } from "@/config/env";
import CareerTrackDetailView from "@/features/career-tracks/screens/CareerTrackDetailScreen";

const PLACEHOLDER_SLUG = "__placeholder__";

function formatSlugTitle(slug: string): string {
	if (!slug || slug === PLACEHOLDER_SLUG) return "Career Track";
	return slug
		.split("-")
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}

export async function generateStaticParams() {
	const baseUrl = getServerApiBaseUrl();
	if (baseUrl) {
		try {
			const tracks = await careerTrackClient.list({ baseUrl, limit: 50 });
			if (tracks.length > 0) {
				return tracks.map((track) => ({ slug: track.slug }));
			}
		} catch {
			// Fall back to placeholder param when backend is unreachable during static build.
		}
	}
	return [{ slug: PLACEHOLDER_SLUG }];
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	return { title: formatSlugTitle(slug) };
}

async function CareerTrackDetailResolver({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	if (slug === PLACEHOLDER_SLUG) {
		notFound();
	}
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

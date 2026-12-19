import type {
	CareerTrack,
	CareerTrackSearchItem,
	CareerTrackSummary,
} from "@/api/contracts/career-track";
import { httpRequest } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import { careerTracks } from "@/mocks/data/career-tracks";
import { careerTrackService } from "@/mocks/handlers/career-track.handler";

export const careerTrackClient = {
	list: (): Promise<CareerTrackSummary[]> =>
		isMockMode
			? careerTrackService.list()
			: httpRequest<CareerTrackSummary[]>("/api/v1/career-tracks"),

	search: (query: string): Promise<CareerTrackSearchItem[]> =>
		isMockMode
			? careerTrackService.search(query)
			: httpRequest<CareerTrackSearchItem[]>(
					`/api/v1/career-tracks?q=${encodeURIComponent(query.trim())}`,
				),

	getBySlug: (slug: string): Promise<CareerTrack> =>
		isMockMode
			? careerTrackService.getBySlug(slug)
			: httpRequest<CareerTrack>(
					`/api/v1/career-tracks/${encodeURIComponent(slug)}`,
				),

	getStaticSlugs: (): string[] =>
		isMockMode ? careerTracks.map((track) => track.slug) : [],

	getMetaTitle: (slug: string): string | null => {
		if (!isMockMode) return null;
		return careerTracks.find((item) => item.slug === slug)?.title ?? null;
	},
};

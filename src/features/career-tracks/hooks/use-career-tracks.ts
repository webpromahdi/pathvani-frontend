"use client";

import { useQuery } from "@tanstack/react-query";
import { careerTrackClient } from "@/api/clients/career-track.client";

export const careerTrackKeys = {
	all: ["career-tracks"] as const,
	search: (query: string) => ["career-tracks", "search", query] as const,
	detail: (slug: string) => ["career-tracks", slug] as const,
};

export const useCareerTracks = () =>
	useQuery({
		queryKey: careerTrackKeys.all,
		queryFn: () => careerTrackClient.list(),
	});

export const useCareerTrackSearch = (query: string) => {
	const normalized = query.trim();
	return useQuery({
		queryKey: careerTrackKeys.search(normalized.toLowerCase()),
		queryFn: () => careerTrackClient.search(normalized),
		enabled: normalized.length > 0,
	});
};

export const useCareerTrack = (slug: string) =>
	useQuery({
		queryKey: careerTrackKeys.detail(slug),
		queryFn: () => careerTrackClient.getBySlug(slug),
		enabled: slug.length > 0,
		retry: false,
	});

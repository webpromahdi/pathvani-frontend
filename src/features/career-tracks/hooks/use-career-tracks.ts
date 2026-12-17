"use client";

import { useQuery } from "@tanstack/react-query";
import { careerTrackClient } from "@/api/clients/career-track.client";

export const careerTrackKeys = {
	all: ["career-tracks"] as const,
	detail: (slug: string) => ["career-tracks", slug] as const,
};

export const useCareerTracks = () =>
	useQuery({
		queryKey: careerTrackKeys.all,
		queryFn: () => careerTrackClient.list(),
	});

export const useCareerTrack = (slug: string) =>
	useQuery({
		queryKey: careerTrackKeys.detail(slug),
		queryFn: () => careerTrackClient.getBySlug(slug),
		retry: false,
	});

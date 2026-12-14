"use client";

import { useQuery } from "@tanstack/react-query";
import { careerTrackService } from "@/services/career-track-service";

export const careerTrackKeys = {
	all: ["career-tracks"] as const,
	detail: (slug: string) => ["career-tracks", slug] as const,
};

export const useCareerTracks = () =>
	useQuery({
		queryKey: careerTrackKeys.all,
		queryFn: () => careerTrackService.list(),
	});

export const useCareerTrack = (slug: string) =>
	useQuery({
		queryKey: careerTrackKeys.detail(slug),
		queryFn: () => careerTrackService.getBySlug(slug),
		retry: false,
	});

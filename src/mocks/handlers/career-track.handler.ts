import type {
	CareerTrack,
	CareerTrackSearchItem,
	CareerTrackSummary,
} from "@/api/contracts/career-track";
import { getTrackAssessmentOverview } from "@/mocks/data/career-track-assessments";
import { careerTrackSelectionOptions } from "@/mocks/data/career-track-selection";
import { careerTracks } from "@/mocks/data/career-tracks";
import { clone, mockRequest, ServiceError } from "@/mocks/runtime";

function toSummary(track: CareerTrack): CareerTrackSummary {
	return {
		slug: track.slug,
		title: track.title,
		category: track.category,
		shortDescription: track.shortDescription,
		icon: track.icon,
		skills: [...track.skills],
		level: track.level,
	};
}

function buildMinimalTrack(item: CareerTrackSearchItem): CareerTrack {
	return {
		...item,
		level: "Entry level",
		shortDescription: "",
		skills: [],
		overview: "",
		responsibilities: [],
		technicalSkills: [],
		curriculum: [],
		...getTrackAssessmentOverview(item.slug),
	};
}

export const careerTrackService = {
	list() {
		return mockRequest<CareerTrackSummary[]>(
			() => careerTracks.map(toSummary),
			300,
		);
	},

	search(query: string) {
		return mockRequest<CareerTrackSearchItem[]>(() => {
			const normalized = query.trim().toLowerCase();
			if (!normalized) return [];
			return careerTrackSelectionOptions
				.filter(
					(track) =>
						track.title.toLowerCase().includes(normalized) ||
						track.category.toLowerCase().includes(normalized),
				)
				.map((track) => ({ ...track }));
		}, 200);
	},

	getBySlug(slug: string) {
		return mockRequest<CareerTrack>(() => {
			const track = careerTracks.find((item) => item.slug === slug);
			if (track) return clone(track);
			const selectable = careerTrackSelectionOptions.find(
				(item) => item.slug === slug,
			);
			if (selectable) return buildMinimalTrack(selectable);
			throw new ServiceError("not_found", "Career Track not found.");
		}, 250);
	},
};

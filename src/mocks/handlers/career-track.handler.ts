import type {
	CareerTrack,
	CareerTrackSummary,
} from "@/api/contracts/career-track";
import { careerTracks } from "@/mocks/data/career-tracks";
import { clone, mockRequest, ServiceError } from "@/mocks/runtime";

export const careerTrackService = {
	list() {
		return mockRequest<CareerTrackSummary[]>(
			() =>
				careerTracks.map(
					({ slug, title, shortDescription, icon, skills, level }) => ({
						slug,
						title,
						shortDescription,
						icon,
						skills: [...skills],
						level,
					}),
				),
			350,
		);
	},

	getBySlug(slug: string) {
		return mockRequest<CareerTrack>(() => {
			const track = careerTracks.find((item) => item.slug === slug);
			if (!track)
				throw new ServiceError("not_found", "Career Track not found.");
			return clone(track);
		}, 350);
	},
};

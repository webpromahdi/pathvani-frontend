import { careerTracks } from "@/mocks/data/career-tracks";
import { diagnosticAssessments } from "@/mocks/data/diagnostics/assessments";
import { apiFail } from "@/mocks/runtime";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

export function findTrack(slug: string) {
	const track = careerTracks.find((item) => item.slug === slug);
	if (!track) apiFail("CAREER_TRACK_NOT_FOUND", "Career Track not found.");
	return track;
}

export function findAssessment(slug: string) {
	const assessment = diagnosticAssessments.find(
		(item) => item.careerTrackSlug === slug,
	);
	if (!assessment)
		apiFail(
			"ASSESSMENT_NOT_FOUND",
			"No Skill Test is available for this Career Track.",
		);
	return assessment;
}

export function requireEnrollment(record: LearnerRecord) {
	if (!record.enrollment)
		apiFail("ENROLLMENT_NOT_FOUND", "Select a Career Track to continue.");
	return record.enrollment;
}

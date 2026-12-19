import type { CareerTrack } from "@/api/contracts/career-track";
import { getTrackAssessmentOverview } from "@/mocks/data/career-track-assessments";
import { careerTrackSelectionOptions } from "@/mocks/data/career-track-selection";
import { careerTracks } from "@/mocks/data/career-tracks";
import { diagnosticAssessments } from "@/mocks/data/diagnostics/assessments";
import { apiFail } from "@/mocks/runtime";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

export function findTrack(slug: string): CareerTrack {
	const track = careerTracks.find((item) => item.slug === slug);
	if (track) return track;

	const selectable = careerTrackSelectionOptions.find(
		(item) => item.slug === slug,
	);
	if (selectable) {
		return {
			...selectable,
			level: "Entry level",
			shortDescription: "",
			skills: [],
			overview: "",
			responsibilities: [],
			technicalSkills: [],
			curriculum: [],
			...getTrackAssessmentOverview(selectable.slug),
		};
	}

	apiFail("CAREER_TRACK_NOT_FOUND", "Career Track not found.");
}

export function findAssessment(slug: string) {
	const exact = diagnosticAssessments.find(
		(item) => item.careerTrackSlug === slug,
	);
	if (exact) return exact;

	const selectable = careerTrackSelectionOptions.find(
		(item) => item.slug === slug,
	);
	const fallback = diagnosticAssessments[0];
	if (selectable && fallback) {
		return {
			...fallback,
			id: `diag_${selectable.slug}_v1`,
			careerTrackSlug: selectable.slug,
			title: `${selectable.title} Skill Test`,
		};
	}

	apiFail(
		"ASSESSMENT_NOT_FOUND",
		"No Skill Test is available for this Career Track.",
	);
}

export function requireEnrollment(record: LearnerRecord) {
	if (!record.enrollment)
		apiFail("ENROLLMENT_NOT_FOUND", "Select a Career Track to continue.");
	return record.enrollment;
}

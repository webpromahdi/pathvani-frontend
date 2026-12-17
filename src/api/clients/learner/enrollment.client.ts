import type {
	Enrollment,
	IntakeProfile,
} from "@/api/contracts/learner/enrollment";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import type { CvUploadInput } from "@/lib/cv-validation";
import { enrollmentService } from "@/mocks/handlers/learner/enrollment.handler";

export type { CvUploadInput };

export const enrollmentClient = {
	getMyEnrollment: (): Promise<Enrollment | null> =>
		isMockMode
			? unwrapEnvelope(enrollmentService.getMyEnrollment())
			: httpRequest<Enrollment | null>("/api/v1/enrollments/me"),

	selectCareerTrack: (careerTrackSlug: string): Promise<Enrollment> =>
		isMockMode
			? unwrapEnvelope(enrollmentService.selectCareerTrack(careerTrackSlug))
			: httpRequest<Enrollment>("/api/v1/enrollments/career-track", {
					method: "POST",
					body: { careerTrackSlug },
				}),

	saveIntakeDraft: (draft: Partial<IntakeProfile>): Promise<Enrollment> =>
		isMockMode
			? unwrapEnvelope(enrollmentService.saveIntakeDraft(draft))
			: httpRequest<Enrollment>("/api/v1/enrollments/intake/draft", {
					method: "PATCH",
					body: draft,
				}),

	saveIntakeProfile: (profile: IntakeProfile): Promise<Enrollment> =>
		isMockMode
			? unwrapEnvelope(enrollmentService.saveIntakeProfile(profile))
			: httpRequest<Enrollment>("/api/v1/enrollments/intake", {
					method: "PUT",
					body: profile,
				}),

	uploadCv: (input: CvUploadInput): Promise<Enrollment> =>
		isMockMode
			? unwrapEnvelope(enrollmentService.uploadCv(input))
			: httpRequest<Enrollment>("/api/v1/enrollments/cv", {
					method: "POST",
					body: input,
				}),

	removeCv: (): Promise<Enrollment> =>
		isMockMode
			? unwrapEnvelope(enrollmentService.removeCv())
			: httpRequest<Enrollment>("/api/v1/enrollments/cv", {
					method: "DELETE",
				}),
};

import { apiFail } from "@/mocks/runtime";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

export function requireEnrollment(record: LearnerRecord) {
	if (!record.enrollment)
		apiFail("ENROLLMENT_NOT_FOUND", "Select a Career Track to continue.");
	return record.enrollment;
}

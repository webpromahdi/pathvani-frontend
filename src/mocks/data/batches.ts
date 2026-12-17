import type { BatchRecord } from "@/api/contracts/learner/subscription";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import { batchConfig } from "@/mocks/config/policy-defaults";

/**
 * Seeded platform-managed Batches aligned with backend `batches` table.
 * Includes full and open batches so automatic capacity-respecting placement
 * and auto-creation fallback both operate deterministically.
 */
export function createSeedBatches(
	referenceDate: Date = new Date(),
): BatchRecord[] {
	const today = toDhakaDateString(referenceDate);
	const previousCycleStart = addCalendarDays(today, -75);
	const currentCycleStart = addCalendarDays(today, -14);

	return [
		{
			id: "batch_fe_01",
			careerTrackSlug: "frontend-developer",
			careerTrackName: "Frontend Developer",
			code: "FE-2026-B01",
			name: "Frontend Developer — Batch 1",
			status: "full",
			capacity: batchConfig.defaultCapacity,
			baseMemberCount: batchConfig.defaultCapacity,
			memberEnrollmentIds: [],
			startDate: previousCycleStart,
			endDate: addCalendarDays(
				previousCycleStart,
				batchConfig.cycleDurationDays,
			),
			createdAt: new Date(
				referenceDate.getTime() - 75 * 24 * 60 * 60 * 1000,
			).toISOString(),
		},
		{
			id: "batch_fe_02",
			careerTrackSlug: "frontend-developer",
			careerTrackName: "Frontend Developer",
			code: "FE-2026-B02",
			name: "Frontend Developer — Batch 2",
			status: "open",
			capacity: batchConfig.defaultCapacity,
			baseMemberCount: 41,
			memberEnrollmentIds: [],
			startDate: currentCycleStart,
			endDate: addCalendarDays(
				currentCycleStart,
				batchConfig.cycleDurationDays,
			),
			createdAt: new Date(
				referenceDate.getTime() - 14 * 24 * 60 * 60 * 1000,
			).toISOString(),
		},
		{
			id: "batch_be_01",
			careerTrackSlug: "backend-developer",
			careerTrackName: "Backend Developer",
			code: "BE-2026-B01",
			name: "Backend Developer — Batch 1",
			status: "full",
			capacity: batchConfig.defaultCapacity,
			baseMemberCount: batchConfig.defaultCapacity,
			memberEnrollmentIds: [],
			startDate: previousCycleStart,
			endDate: addCalendarDays(
				previousCycleStart,
				batchConfig.cycleDurationDays,
			),
			createdAt: new Date(
				referenceDate.getTime() - 75 * 24 * 60 * 60 * 1000,
			).toISOString(),
		},
		{
			id: "batch_be_02",
			careerTrackSlug: "backend-developer",
			careerTrackName: "Backend Developer",
			code: "BE-2026-B02",
			name: "Backend Developer — Batch 2",
			status: "open",
			capacity: batchConfig.defaultCapacity,
			baseMemberCount: 59,
			memberEnrollmentIds: [],
			startDate: currentCycleStart,
			endDate: addCalendarDays(
				currentCycleStart,
				batchConfig.cycleDurationDays,
			),
			createdAt: new Date(
				referenceDate.getTime() - 14 * 24 * 60 * 60 * 1000,
			).toISOString(),
		},
	];
}

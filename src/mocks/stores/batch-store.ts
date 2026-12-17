import type {
	BatchRecord,
	LearnerBatchView,
} from "@/api/contracts/learner/subscription";
import { addCalendarDays, toDhakaDateString } from "@/lib/dhaka-date";
import { batchConfig } from "@/mocks/config/policy-defaults";
import { createSeedBatches } from "@/mocks/data/batches";
import { mockPersistence } from "@/mocks/stores/persistence";

const BATCHES_KEY = "pathvani.mock.v1.batches";

function readCatalog(): BatchRecord[] {
	const stored = mockPersistence.get<BatchRecord[]>(BATCHES_KEY);
	if (stored && Array.isArray(stored) && stored.length > 0) {
		return stored;
	}
	const seeded = createSeedBatches();
	mockPersistence.set(BATCHES_KEY, seeded);
	return seeded;
}

function writeCatalog(batches: BatchRecord[]): BatchRecord[] {
	mockPersistence.set(BATCHES_KEY, batches);
	return batches;
}

function enrolledCountOf(batch: BatchRecord): number {
	return batch.baseMemberCount + batch.memberEnrollmentIds.length;
}

function buildAutoBatchCode(
	careerTrackSlug: string,
	startDate: string,
	sequence: number,
): string {
	const prefix = careerTrackSlug
		.replace(/[^a-z0-9]/gi, "")
		.toUpperCase()
		.slice(0, 10);
	const compactDate = startDate.replace(/-/g, "").slice(0, 6);
	const seq = String(sequence).padStart(2, "0");
	return `AUTO-${prefix || "TRACK"}-${compactDate}-${seq}`;
}

export function toLearnerBatchView(
	batch: BatchRecord,
	joinedAt: string | null = null,
): LearnerBatchView {
	const enrolledCount = enrolledCountOf(batch);
	return {
		id: batch.id,
		code: batch.code,
		name: batch.name,
		careerTrackSlug: batch.careerTrackSlug,
		careerTrackName: batch.careerTrackName,
		status: batch.status,
		capacity: batch.capacity,
		enrolledCount,
		remainingCapacity: Math.max(0, batch.capacity - enrolledCount),
		startDate: batch.startDate,
		endDate: batch.endDate,
		joinedAt,
		cycleDurationDays: batchConfig.cycleDurationDays,
	};
}

export interface AutoPlaceBatchInput {
	enrollmentId: string;
	careerTrackSlug: string;
	careerTrackName: string;
	currentBatchId?: string | null;
	joinedAt?: string | null;
	now?: Date;
}

export interface AutoPlaceBatchResult {
	batch: LearnerBatchView;
	autoCreatedBatch: boolean;
	alreadyPlaced: boolean;
}

export const batchStore = {
	list(): BatchRecord[] {
		return readCatalog();
	},

	findById(batchId: string | null | undefined): BatchRecord | null {
		if (!batchId) return null;
		return readCatalog().find((batch) => batch.id === batchId) ?? null;
	},

	getLearnerBatchView(
		batchId: string | null | undefined,
		joinedAt: string | null = null,
	): LearnerBatchView | null {
		const batch = this.findById(batchId);
		return batch ? toLearnerBatchView(batch, joinedAt) : null;
	},

	/**
	 * Automatic Batch placement aligned with backend `placeEnrollmentInOpenBatch`:
	 * - Idempotent if enrollment already belongs to a non-archived batch for this track.
	 * - Matches Career Track and picks the earliest open batch with available capacity.
	 * - Self-heals stale open batches that are already at capacity to "full".
	 * - Auto-creates a new compatible open Batch when no eligible open Batch exists.
	 * - Prevents duplicate enrollment membership inside a Batch.
	 */
	placeEnrollmentInOpenBatch(input: AutoPlaceBatchInput): AutoPlaceBatchResult {
		const now = input.now ?? new Date();
		const joinedAt = input.joinedAt ?? now.toISOString();
		const catalog = readCatalog().map((batch) => ({
			...batch,
			memberEnrollmentIds: [...batch.memberEnrollmentIds],
		}));

		// 1. Idempotency check: keep existing valid Batch assignment for same Career Track
		if (input.currentBatchId) {
			const existing = catalog.find(
				(batch) =>
					batch.id === input.currentBatchId &&
					batch.careerTrackSlug === input.careerTrackSlug &&
					batch.status !== "archived",
			);
			if (existing) {
				if (!existing.memberEnrollmentIds.includes(input.enrollmentId)) {
					existing.memberEnrollmentIds.push(input.enrollmentId);
					if (
						existing.status === "open" &&
						enrolledCountOf(existing) >= existing.capacity
					) {
						existing.status = "full";
					}
					writeCatalog(catalog);
				}
				return {
					batch: toLearnerBatchView(existing, joinedAt),
					autoCreatedBatch: false,
					alreadyPlaced: true,
				};
			}
		}

		// Also guard if this enrollment is already present in a track batch
		const alreadyInBatch = catalog.find(
			(batch) =>
				batch.careerTrackSlug === input.careerTrackSlug &&
				batch.status !== "archived" &&
				batch.memberEnrollmentIds.includes(input.enrollmentId),
		);
		if (alreadyInBatch) {
			return {
				batch: toLearnerBatchView(alreadyInBatch, joinedAt),
				autoCreatedBatch: false,
				alreadyPlaced: true,
			};
		}

		// 2. Search compatible open batches ordered by startDate asc, createdAt asc
		const openCandidates = catalog
			.filter(
				(batch) =>
					batch.careerTrackSlug === input.careerTrackSlug &&
					batch.status === "open",
			)
			.sort(
				(a, b) =>
					a.startDate.localeCompare(b.startDate) ||
					a.createdAt.localeCompare(b.createdAt),
			);

		let selected: BatchRecord | null = null;
		for (const candidate of openCandidates) {
			if (enrolledCountOf(candidate) < candidate.capacity) {
				selected = candidate;
				break;
			}
			candidate.status = "full";
		}

		let autoCreatedBatch = false;

		// 3. Auto-create a new compatible open Batch when no eligible open Batch exists
		if (!selected) {
			const startDate = toDhakaDateString(now);
			const endDate = addCalendarDays(startDate, batchConfig.cycleDurationDays);
			const trackBatchesCount = catalog.filter(
				(batch) => batch.careerTrackSlug === input.careerTrackSlug,
			).length;
			const nextSequence = trackBatchesCount + 1;
			const code = buildAutoBatchCode(
				input.careerTrackSlug,
				startDate,
				nextSequence,
			);

			selected = {
				id: `batch_auto_${input.careerTrackSlug}_${nextSequence}_${Date.now().toString(36)}`,
				careerTrackSlug: input.careerTrackSlug,
				careerTrackName: input.careerTrackName,
				code,
				name: `${input.careerTrackName} — Batch ${nextSequence} (${startDate.slice(0, 7)})`,
				status: "open",
				capacity: batchConfig.defaultCapacity,
				baseMemberCount: 0,
				memberEnrollmentIds: [],
				startDate,
				endDate,
				createdAt: now.toISOString(),
			};
			catalog.push(selected);
			autoCreatedBatch = true;
		}

		// 4. Add enrollment membership without duplication and enforce capacity
		if (!selected.memberEnrollmentIds.includes(input.enrollmentId)) {
			selected.memberEnrollmentIds.push(input.enrollmentId);
		}
		if (
			selected.status === "open" &&
			enrolledCountOf(selected) >= selected.capacity
		) {
			selected.status = "full";
		}

		writeCatalog(catalog);

		return {
			batch: toLearnerBatchView(selected, joinedAt),
			autoCreatedBatch,
			alreadyPlaced: false,
		};
	},

	/** Removes a learner enrollment from batches when dev scenarios reset to free/unpaid. */
	removeEnrollmentFromBatches(enrollmentId: string) {
		const catalog = readCatalog();
		let changed = false;
		for (const batch of catalog) {
			const idx = batch.memberEnrollmentIds.indexOf(enrollmentId);
			if (idx !== -1) {
				batch.memberEnrollmentIds.splice(idx, 1);
				if (
					batch.status === "full" &&
					enrolledCountOf(batch) < batch.capacity
				) {
					batch.status = "open";
				}
				changed = true;
			}
		}
		if (changed) writeCatalog(catalog);
	},
};

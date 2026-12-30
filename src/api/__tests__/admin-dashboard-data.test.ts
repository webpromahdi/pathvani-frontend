import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADMIN_ROUTES } from "@/config/routes";
import {
	SEED_BATCHES,
	SEED_CAREER_TRACKS,
	SEED_DAILY_ACTIVATIONS,
	SEED_LEARNERS,
	SEED_MENTOR_PAYOUTS,
	SEED_MENTORS,
	SEED_PASS_PRICING,
	SEED_PASSES,
	SEED_PEER_ROOMS,
	SEED_PERMISSION_MATRIX,
	SEED_PRO_INTERVIEWS,
	SEED_QUESTION_BANK,
	SEED_REFUNDS,
	SEED_REVIEWS,
	SEED_SCORING_VERSIONS,
	SEED_TRANSACTIONS,
} from "@/features/admin/data/seed";
import {
	adminBottomNavItems,
	buildAdminNavigation,
} from "@/features/admin/shared/navigation";
import { getAdminRouteHandle } from "@/features/admin/shared/route-meta";

describe("Platform Admin Dashboard — Seed Consistency & Domain Rules", () => {
	it("matches Overview reference metrics and maintains cross-entity referential integrity", () => {
		const totalActiveLearners = SEED_CAREER_TRACKS.reduce(
			(sum, track) => sum + track.activeLearnersCount,
			0,
		);
		assert.equal(totalActiveLearners, 1248);

		const pendingReviews = SEED_REVIEWS.filter((r) => r.status !== "resolved");
		assert.equal(pendingReviews.length, 12);

		const pendingDisputes = pendingReviews.filter(
			(r) => r.category === "interview_dispute",
		);
		assert.equal(pendingDisputes.length, 3);

		const pendingPaymentVerifications = SEED_TRANSACTIONS.filter(
			(t) => t.status === "under_review",
		);
		assert.equal(pendingPaymentVerifications.length, 4);

		const mentorsNeedingRecalibration = SEED_MENTORS.filter(
			(m) => m.calibrationStatus === "recalibration_required",
		);
		assert.equal(mentorsNeedingRecalibration.length, 2);

		const trackIds = new Set(SEED_CAREER_TRACKS.map((t) => t.id));
		const batchIds = new Set(SEED_BATCHES.map((b) => b.id));
		const mentorIds = new Set(SEED_MENTORS.map((m) => m.id));

		for (const batch of SEED_BATCHES) {
			assert.ok(trackIds.has(batch.trackId), `Invalid trackId on ${batch.id}`);
		}
		for (const learner of SEED_LEARNERS) {
			assert.ok(
				trackIds.has(learner.trackId),
				`Invalid trackId on ${learner.id}`,
			);
			if (learner.batchId) {
				assert.ok(
					batchIds.has(learner.batchId),
					`Invalid batchId on ${learner.id}`,
				);
			}
		}
		for (const room of SEED_PEER_ROOMS) {
			assert.equal(room.maxSeats, 6);
			assert.ok(trackIds.has(room.trackId));
			assert.ok(batchIds.has(room.batchId));
		}
		for (const pro of SEED_PRO_INTERVIEWS) {
			assert.equal(pro.durationMinutes, 10);
			assert.ok(trackIds.has(pro.trackId));
			assert.ok(mentorIds.has(pro.mentorId));
		}
		for (const q of SEED_QUESTION_BANK) {
			assert.ok(trackIds.has(q.trackId));
		}
		for (const tx of SEED_TRANSACTIONS) {
			assert.ok(trackIds.has(tx.trackId));
		}
		for (const pass of SEED_PASSES) {
			assert.ok(trackIds.has(pass.trackId));
		}
		for (const refund of SEED_REFUNDS) {
			assert.ok(trackIds.has(refund.trackId));
		}
		for (const payout of SEED_MENTOR_PAYOUTS) {
			assert.ok(mentorIds.has(payout.mentorId));
		}
		assert.equal(SEED_DAILY_ACTIVATIONS.length, 90);
	});

	it("preserves Pathvani non-negotiable business and scoring integrity rules", () => {
		assert.equal(SEED_PASS_PRICING.autoRenew, false);
		assert.equal(SEED_PASS_PRICING.durationMonths, 3);
		assert.equal(SEED_PASS_PRICING.maxProInterviews, 13);

		for (const version of SEED_SCORING_VERSIONS) {
			assert.equal(
				version.practiceWeight + version.peerWeight + version.mentorWeight,
				100,
			);
			assert.equal(version.proInterviewUnlockThreshold, 51);
			assert.equal(version.verifiedJobsInitialThreshold, 95);
			assert.equal(version.verifiedJobsContinuedThreshold, 90);
		}

		const directEditRow = SEED_PERMISSION_MATRIX.find(
			(row) => row.capabilityId === "perm-direct-readiness-edit",
		);
		assert.ok(directEditRow);
		assert.equal(directEditRow.locked, true);
		assert.equal(directEditRow.super_admin, false);
		assert.equal(directEditRow.operations_admin, false);
		assert.equal(directEditRow.content_curator, false);
		assert.equal(directEditRow.finance_support, false);
	});

	it("defines exactly eight sidebar destinations and accurate contextual breadcrumbs", () => {
		const groups = buildAdminNavigation(12);
		const primaryCount = groups.reduce((sum, g) => sum + g.items.length, 0);
		assert.equal(primaryCount + adminBottomNavItems.length, 8);

		const reviewsItem = groups
			.flatMap((g) => g.items)
			.find((i) => i.id === "admin-reviews");
		assert.equal(reviewsItem?.badge, 12);

		const batchHandle = getAdminRouteHandle(
			ADMIN_ROUTES.batchDetail("bat-fe-04"),
			SEED_BATCHES,
			SEED_CAREER_TRACKS,
		);
		assert.equal(batchHandle.title, "Frontend Batch #04");
		assert.equal(batchHandle.crumbs?.[0]?.href, ADMIN_ROUTES.batches);

		const trackHandle = getAdminRouteHandle(
			ADMIN_ROUTES.trackDetail("trk-frontend"),
			SEED_BATCHES,
			SEED_CAREER_TRACKS,
		);
		assert.equal(trackHandle.title, "Frontend Developer");
		assert.equal(trackHandle.crumbs?.[0]?.href, ADMIN_ROUTES.tracks);
	});
});

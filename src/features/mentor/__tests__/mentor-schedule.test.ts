import assert from "node:assert/strict";
import test from "node:test";
import {
	INITIAL_AVAILABILITY_SLOTS,
	INITIAL_EARNINGS,
	INITIAL_INTERVIEWS,
	INITIAL_MENTOR_PROFILE,
	INITIAL_PAYOUTS,
	INITIAL_SCORECARDS,
} from "@/features/mentor/data/mentor-seed";
import {
	calculateCalibrationAgreement,
	canRemoveSlot,
	canSubmitQualifyingScorecard,
	formatDhakaWeekHeaderRange,
	formatSlotTimeRange,
	generateSimulatedAiNote,
	getDhakaWeekDays,
	getDhakaWeekStart,
	isScorecardReadyForSubmission,
	MOCK_TODAY_DHAKA,
	previewBulkSlots,
	selectNextAndUpcomingInterviews,
} from "@/features/mentor/lib/schedule-utils";

test("selectNextAndUpcomingInterviews avoids duplicating Next Interview in Upcoming list", () => {
	const { nextInterview, upcomingExcludingNext } =
		selectNextAndUpcomingInterviews(INITIAL_INTERVIEWS);

	assert.ok(nextInterview, "Expected an earliest upcoming interview");
	assert.equal(nextInterview.id, "int-nadia");
	assert.equal(
		upcomingExcludingNext.some((i) => i.id === nextInterview.id),
		false,
		"Next Interview must not appear again in the Upcoming table",
	);
	assert.deepEqual(
		upcomingExcludingNext.map((i) => i.candidateName),
		["Tanvir Ahmed", "Sadia Afrin", "Zarin Tasnim", "Arif Hasan"],
	);
});

test("Monday–Sunday Dhaka week derivation matches 28 Dec 2026 – 3 Jan 2027", () => {
	const weekStart = getDhakaWeekStart(MOCK_TODAY_DHAKA);
	assert.equal(weekStart, "2026-12-28");
	assert.equal(
		formatDhakaWeekHeaderRange(weekStart),
		"28 Dec 2026 – 3 Jan 2027",
	);

	const days = getDhakaWeekDays(weekStart);
	assert.equal(days.length, 7);
	assert.equal(days[0]?.shortDay, "Mon");
	assert.equal(days[6]?.shortDay, "Sun");
	assert.equal(days[6]?.date, "2027-01-03");
});

test("previewBulkSlots generates 10-minute slots, flags overlaps, and protects booked slots", () => {
	const preview = previewBulkSlots({
		date: "2026-12-30",
		rangeStartMinute: 20 * 60, // 8:00 PM
		rangeEndMinute: 21 * 60, // 9:00 PM
		gapMinutes: 5,
		trackId: "ml-engineer",
		trackName: "Machine Learning Engineer",
		existingSlots: INITIAL_AVAILABILITY_SLOTS,
	});

	assert.equal(preview.length, 4);
	// 8:00–8:10 PM overlaps Nadia Rahman (booked)
	assert.equal(preview[0]?.hasOverlap, true);
	// 8:15–8:25 PM is open
	assert.equal(preview[1]?.hasOverlap, false);
	assert.equal(
		formatSlotTimeRange(preview[1].startMinute, preview[1].endMinute),
		"8:15 – 8:25 PM",
	);
	// 8:30–8:40 PM overlaps Tanvir Ahmed (booked)
	assert.equal(preview[2]?.hasOverlap, true);
	// 8:45–8:55 PM overlaps existing available Data Analyst slot
	assert.equal(preview[3]?.hasOverlap, true);

	// Booked & completed slots are strictly protected; only available slots can be removed
	const bookedSlot = INITIAL_AVAILABILITY_SLOTS.find(
		(s) => s.status === "booked",
	);
	const completedSlot = INITIAL_AVAILABILITY_SLOTS.find(
		(s) => s.status === "completed",
	);
	const availableSlot = INITIAL_AVAILABILITY_SLOTS.find(
		(s) => s.status === "available",
	);
	assert.ok(bookedSlot && completedSlot && availableSlot);
	assert.equal(canRemoveSlot(bookedSlot), false);
	assert.equal(canRemoveSlot(completedSlot), false);
	assert.equal(canRemoveSlot(availableSlot), true);
});

test("Scorecard submission requires current verification and valid calibration", () => {
	const validGate = canSubmitQualifyingScorecard(INITIAL_MENTOR_PROFILE);
	assert.equal(validGate.allowed, true);

	const recalGate = canSubmitQualifyingScorecard({
		...INITIAL_MENTOR_PROFILE,
		calibrationStatus: "recalibration_required",
		calibrationAgreementPercent: 78,
	});
	assert.equal(recalGate.allowed, false);
	assert.ok(recalGate.reason?.includes("85%"));

	const unverifiedGate = canSubmitQualifyingScorecard({
		...INITIAL_MENTOR_PROFILE,
		verificationStatus: "pending_review",
	});
	assert.equal(unverifiedGate.allowed, false);
});

test("Calibration sample agreement calculation and AI assessment note drafting", () => {
	const assignedSample = INITIAL_MENTOR_PROFILE.sampleAssessments.find(
		(s) => s.status === "assigned",
	);
	assert.ok(assignedSample);

	const exactRatings = Object.fromEntries(
		assignedSample.criteria.map((c) => [c.id, c.referenceLevel]),
	);
	assert.equal(
		calculateCalibrationAgreement(assignedSample, exactRatings),
		100,
	);

	const nadia = INITIAL_INTERVIEWS.find((i) => i.id === "int-nadia");
	const nadiaScorecard = INITIAL_SCORECARDS["int-nadia"];
	assert.ok(nadia && nadiaScorecard);
	assert.equal(
		isScorecardReadyForSubmission(nadia, nadiaScorecard).ready,
		true,
	);

	const drafted = generateSimulatedAiNote({
		candidateName: nadia.candidateName,
		criteria: nadia.criteriaPrompts.map((c) => ({
			id: c.criterionId,
			name: c.criterionName,
		})),
		ratings: nadiaScorecard.ratings,
		strength: nadiaScorecard.strength,
		improvement: nadiaScorecard.improvement,
		recommendedTopics: nadiaScorecard.recommendedTopics,
	});
	assert.ok(drafted.includes("Nadia"));
	assert.ok(drafted.includes("Precision & recall"));
});

test("Seeded illustrative BDT earnings match December 2026 KPI totals", () => {
	const decEarnings = INITIAL_EARNINGS.filter((e) => e.monthKey === "2026-12");
	const earnedDec = decEarnings.reduce((sum, e) => sum + e.amountBdt, 0);
	const pendingTotal = INITIAL_EARNINGS.filter(
		(e) => e.status === "pending",
	).reduce((sum, e) => sum + e.amountBdt, 0);
	const receivedTotal = INITIAL_PAYOUTS.filter(
		(p) => p.status === "paid",
	).reduce((sum, p) => sum + p.totalAmountBdt, 0);

	assert.equal(decEarnings.length, 24);
	assert.equal(earnedDec, 12000);
	assert.equal(pendingTotal, 3000);
	assert.equal(receivedTotal, 48000);
});

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { adminClient } from "@/api/clients/admin.client";
import {
	deriveLearnerPassStatus,
	formatAdminPaymentDisplayStatus,
	poishaToBdt,
} from "@/api/contracts/admin";
import { getErrorCode, getErrorStatus } from "@/api/errors";
import { setHttpClientFetchForTests } from "@/api/http-client";
import { ADMIN_ROUTES } from "@/config/routes";
import {
	adminBottomNavItems,
	buildAdminNavigation,
} from "@/features/admin/shared/navigation";
import { getAdminRouteHandle } from "@/features/admin/shared/route-meta";

const TEST_BASE = "http://localhost:5000";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function parseUrl(input: RequestInfo | URL): URL {
	if (input instanceof URL) return input;
	if (typeof input === "string") return new URL(input, TEST_BASE);
	return new URL(input.url, TEST_BASE);
}

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("Platform Admin Dashboard — Contracts, Navigation & Helpers", () => {
	it("converts poisha to BDT accurately and derives learner pass states", () => {
		assert.equal(poishaToBdt(149900), 1499);
		assert.equal(poishaToBdt(150550), 1505.5);
		assert.equal(poishaToBdt(0), 0);

		const nowMs = Date.UTC(2026, 11, 20, 6, 0, 0);
		assert.equal(
			deriveLearnerPassStatus(
				{
					status: "active",
					accessTier: "paid_pass",
					passExpiresAt: "2027-02-01T00:00:00.000Z",
					learner: {
						id: "u1",
						fullName: "Suspended Learner",
						email: "suspended@example.com",
						status: "suspended",
					},
				},
				nowMs,
			),
			"suspended",
		);
		assert.equal(
			deriveLearnerPassStatus(
				{
					status: "active",
					accessTier: "free",
					passExpiresAt: null,
					learner: {
						id: "u2",
						fullName: "Free Learner",
						email: "free@example.com",
						status: "active",
					},
				},
				nowMs,
			),
			"free_tier",
		);
		assert.equal(
			deriveLearnerPassStatus(
				{
					status: "active",
					accessTier: "paid_pass",
					passExpiresAt: "2027-02-15T00:00:00.000Z",
					learner: {
						id: "u3",
						fullName: "Active Learner",
						email: "active@example.com",
						status: "active",
					},
				},
				nowMs,
			),
			"active_pass",
		);
		assert.equal(
			deriveLearnerPassStatus(
				{
					status: "active",
					accessTier: "paid_pass",
					passExpiresAt: "2026-12-27T00:00:00.000Z",
					learner: {
						id: "u4",
						fullName: "Expiring Learner",
						email: "expiring@example.com",
						status: "active",
					},
				},
				nowMs,
			),
			"expiring_soon",
		);
		assert.equal(
			deriveLearnerPassStatus(
				{
					status: "expired",
					accessTier: "paid_pass",
					passExpiresAt: "2026-12-10T00:00:00.000Z",
					learner: {
						id: "u5",
						fullName: "Expired Learner",
						email: "expired@example.com",
						status: "active",
					},
				},
				nowMs,
			),
			"expired",
		);
	});

	it("maps backend payment statuses and risk flags to display statuses", () => {
		assert.equal(
			formatAdminPaymentDisplayStatus({
				status: "pending",
				riskReviewRequired: true,
			}),
			"under_review",
		);
		assert.equal(
			formatAdminPaymentDisplayStatus({
				status: "pending",
				riskReviewRequired: false,
			}),
			"pending",
		);
		assert.equal(
			formatAdminPaymentDisplayStatus({
				status: "completed",
				riskReviewRequired: false,
			}),
			"settled",
		);
		assert.equal(
			formatAdminPaymentDisplayStatus({
				status: "failed",
				riskReviewRequired: false,
			}),
			"failed",
		);
		assert.equal(
			formatAdminPaymentDisplayStatus({
				status: "refunded",
				riskReviewRequired: false,
			}),
			"refunded",
		);
	});

	it("defines eight sidebar destinations and accurate contextual breadcrumbs", () => {
		const groups = buildAdminNavigation(7);
		const primaryCount = groups.reduce((sum, g) => sum + g.items.length, 0);
		assert.equal(primaryCount + adminBottomNavItems.length, 8);

		const reviewsItem = groups
			.flatMap((g) => g.items)
			.find((i) => i.id === "admin-reviews");
		assert.equal(reviewsItem?.badge, 7);

		const batches = [{ id: "bat-01", name: "Frontend Batch #04" }];
		const tracks = [{ id: "trk-01", name: "Frontend Developer" }];

		const batchHandle = getAdminRouteHandle(
			ADMIN_ROUTES.batchDetail("bat-01"),
			batches,
			tracks,
		);
		assert.equal(batchHandle.title, "Frontend Batch #04");
		assert.equal(batchHandle.crumbs?.[0]?.href, ADMIN_ROUTES.batches);

		const trackHandle = getAdminRouteHandle(
			ADMIN_ROUTES.trackDetail("trk-01"),
			batches,
			tracks,
		);
		assert.equal(trackHandle.title, "Frontend Developer");
		assert.equal(trackHandle.crumbs?.[0]?.href, ADMIN_ROUTES.tracks);
	});
});

describe("Platform Admin Dashboard — Live Backend HTTP Client Integration", () => {
	it("fetches Overview summary and enrollment trends with query params", async () => {
		const requests: string[] = [];
		setHttpClientFetchForTests(async (input) => {
			const url = parseUrl(input);
			requests.push(`${url.pathname}${url.search}`);
			if (url.pathname === "/api/v1/admin/overview/summary") {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						asOfDate: "2026-12-20T06:00:00.000Z",
						todayDhaka: "2026-12-20",
						learners: { total: 120, active: 98 },
						enrollments: {
							total: 120,
							free: 40,
							activePaidPasses: 64,
							expiredPasses: 16,
							mockInterviewUnlocked: 25,
							averageReadinessScore: 68.4,
						},
						batches: { total: 5, activeOrOpen: 4, open: 3 },
						mentors: { totalProfiles: 12, calibratedActive: 10 },
						interviewsToday: { peerRooms: 4, professionalBookings: 5 },
						pendingReviews: 6,
						activePassports: 9,
						revenueLast30Days: {
							currency: "BDT",
							grossPassPoisha: 9593600,
							grossPassBdt: "95936.00",
							refundedPoisha: 0,
							refundedBdt: "0.00",
							netRevenuePoisha: 9593600,
							netRevenueBdt: "95936.00",
						},
					},
				});
			}
			if (url.pathname === "/api/v1/admin/overview/enrollment-trends") {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						startDate: "2026-11-21",
						endDate: "2026-12-20",
						granularity: "day",
						totals: {
							newEnrollments: 4,
							diagnosticsCompleted: 3,
							paidPassActivations: 3,
							conversionRatePercent: 75,
						},
						series: [
							{
								bucketDate: "2026-12-20",
								newEnrollments: 4,
								diagnosticsCompleted: 3,
								paidPassActivations: 3,
							},
						],
					},
				});
			}
			throw new Error(`Unexpected path: ${url.pathname}`);
		});

		const summary = await adminClient.getOverviewSummary();
		assert.equal(summary.learners.active, 98);
		assert.equal(summary.pendingReviews, 6);

		const trends = await adminClient.getEnrollmentTrends({
			days: 30,
			granularity: "day",
			careerTrackId: "trk-1",
		});
		assert.equal(trends.series.length, 1);
		assert.equal(trends.series[0]?.paidPassActivations, 3);
		assert.ok(
			requests.some((r) =>
				r.includes(
					"/api/v1/admin/overview/enrollment-trends?days=30&granularity=day&careerTrackId=trk-1",
				),
			),
		);
	});

	it("forwards extended search/passState filters on enrollments and returns skill map on learner progress", async () => {
		const calls: Array<{ path: string; method: string }> = [];
		setHttpClientFetchForTests(async (input, init) => {
			const url = parseUrl(input);
			calls.push({
				path: `${url.pathname}${url.search}`,
				method: init?.method ?? "GET",
			});
			if (url.pathname === "/api/v1/enrollments") {
				return jsonResponse({
					success: true,
					message: "OK",
					data: [],
					meta: { page: 1, limit: 20, total: 0 },
				});
			}
			if (url.pathname === "/api/v1/admin/users/usr-1/learner-progress") {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						learner: {
							id: "usr-1",
							fullName: "Nadia Rahman",
							email: "nadia@example.com",
							phone: null,
							authProvider: "email",
							role: "learner",
							status: "active",
							emailVerifiedAt: "2026-12-01T00:00:00.000Z",
							mustChangePassword: false,
							lastLoginAt: null,
							createdAt: "2026-12-01T00:00:00.000Z",
						},
						enrollments: [
							{
								enrollmentId: "enr-1",
								status: "active",
								careerTrack: {
									id: "trk-1",
									name: "Backend Developer",
									slug: "backend-developer",
								},
								batch: {
									id: "bat-1",
									name: "Backend Batch #01",
									code: "BE-01",
								},
								accessState: {
									accessTier: "paid_pass",
									passStartedAt: "2026-12-01T00:00:00.000Z",
									passExpiresAt: "2027-03-01T00:00:00.000Z",
									isPassExpired: false,
								},
								readiness: {
									readinessScore: 74.5,
									preMentorScore: 52.1,
									practiceScore: 34,
									peerScore: 18.1,
									mentorScore: 22.4,
									mockInterviewUnlocked: true,
								},
								streak: {
									currentStreak: 6,
									longestStreak: 9,
									totalXp: 1200,
								},
								interviews: {
									completedPeerCount: 4,
									completedProfessionalCount: 2,
									remainingProAllowance: 11,
								},
								skills: [
									{
										skillNodeId: "sk-1",
										skillName: "REST APIs & HTTP",
										status: "mastered",
										masteryScore: 88,
										freshnessPercent: 96,
									},
								],
							},
						],
						recentPayments: [],
						recentScorecards: [],
						openReviews: [],
					},
				});
			}
			throw new Error(`Unexpected path: ${url.pathname}`);
		});

		await adminClient.listEnrollments({
			page: 1,
			limit: 20,
			search: "nadia",
			passState: "expiring_soon",
		});
		const detail = await adminClient.getLearnerProgress("usr-1");
		assert.equal(
			detail.enrollments[0]?.skills?.[0]?.skillName,
			"REST APIs & HTTP",
		);
		assert.ok(
			calls.some(
				(c) =>
					c.method === "GET" &&
					c.path.includes("search=nadia") &&
					c.path.includes("passState=expiring_soon"),
			),
		);
	});

	it("unwraps batch members pagination meta and central reviews summary+meta cleanly", async () => {
		setHttpClientFetchForTests(async (input) => {
			const url = parseUrl(input);
			if (url.pathname === "/api/v1/admin/batches/bat-1/members") {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						batch: {
							id: "bat-1",
							name: "Backend Batch #01",
							code: "BE-01",
							careerTrackId: "trk-1",
							careerTrackName: "Backend Developer",
							capacity: 60,
							enrolledCount: 2,
							status: "active",
							startDate: "2026-11-01",
							endDate: null,
						},
						members: [
							{
								enrollmentId: "enr-1",
								userId: "usr-1",
								fullName: "Arif Hasan",
								email: "arif@example.com",
								userStatus: "active",
								enrollmentStatus: "active",
								accessTier: "paid_pass",
								passExpiresAt: "2027-02-01T00:00:00.000Z",
								readinessScore: 68.4,
								preMentorScore: 49.2,
								currentStreak: 4,
								completedProInterviews: 1,
								joinedAt: "2026-11-02T00:00:00.000Z",
							},
						],
					},
					meta: { page: 2, limit: 15, total: 31 },
				});
			}
			if (url.pathname === "/api/v1/admin/reviews") {
				return jsonResponse({
					success: true,
					message: "OK",
					data: {
						summary: {
							openCountsByType: { extended_pause: 2, score_dispute: 2 },
						},
						items: [],
					},
					meta: { page: 1, limit: 20, total: 4 },
				});
			}
			throw new Error(`Unexpected path: ${url.pathname}`);
		});

		const membersRes = await adminClient.getBatchMembers("bat-1", {
			page: 2,
			limit: 15,
		});
		assert.equal(membersRes.batch.code, "BE-01");
		assert.equal(membersRes.members.length, 1);
		assert.equal(membersRes.meta.total, 31);

		const reviewsRes = await adminClient.listCentralReviews({
			status: "open",
		});
		assert.equal(reviewsRes.summary.openCountsByType.extended_pause, 2);
		assert.equal(reviewsRes.meta.total, 4);
	});

	it("sends peer room reschedule payload and pro interview no-show payload to backend endpoints", async () => {
		const recorded: Array<{ path: string; method: string; body: unknown }> = [];
		setHttpClientFetchForTests(async (input, init) => {
			const url = parseUrl(input);
			recorded.push({
				path: url.pathname,
				method: init?.method ?? "GET",
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			});
			return jsonResponse({ success: true, message: "OK", data: { ok: true } });
		});

		await adminClient.updatePeerRoom("room-1", {
			scheduledStartAt: "2026-12-25T10:00:00.000Z",
			reason: "Rescheduled for mentor availability",
		});
		await adminClient.recordProfessionalNoShow("int-1", {
			party: "interviewer",
			reason: "Mentor disconnected before session start",
		});

		assert.deepEqual(recorded[0], {
			path: "/api/v1/admin/interviews/peer-rooms/room-1",
			method: "PATCH",
			body: {
				scheduledStartAt: "2026-12-25T10:00:00.000Z",
				reason: "Rescheduled for mentor availability",
			},
		});
		assert.deepEqual(recorded[1], {
			path: "/api/v1/admin/interviews/professional/int-1/no-show",
			method: "POST",
			body: {
				party: "interviewer",
				reason: "Mentor disconnected before session start",
			},
		});
	});

	it("forwards audit log search query and preserves backend ServiceError codes on immutable pack edits", async () => {
		let seenAuditQuery = "";
		setHttpClientFetchForTests(async (input) => {
			const url = parseUrl(input);
			if (url.pathname === "/api/v1/audit-logs") {
				seenAuditQuery = url.search;
				return jsonResponse({
					success: true,
					message: "OK",
					data: [
						{
							id: "log-1",
							actorUserId: "adm-1",
							actorRole: "platform_admin",
							actor: {
								id: "adm-1",
								fullName: "Platform Admin",
								email: "admin@pathvani.com",
							},
							action: "payment.risk_approved",
							category: "payment",
							targetType: "payment",
							targetId: "pay-1",
							beforeState: null,
							afterState: { status: "completed" },
							metadata: null,
							createdAt: "2026-12-20T10:00:00.000Z",
						},
					],
					meta: { page: 1, limit: 25, total: 1 },
				});
			}
			if (url.pathname === "/api/v1/admin/content/packs/pack-1/questions") {
				return jsonResponse(
					{
						success: false,
						message: "Approved packs are immutable.",
						error: { code: "PACK_IMMUTABLE" },
					},
					409,
				);
			}
			throw new Error(`Unexpected path: ${url.pathname}`);
		});

		const logs = await adminClient.listAuditLogs({
			page: 1,
			limit: 25,
			search: "risk_approved",
		});
		assert.ok(seenAuditQuery.includes("search=risk_approved"));
		assert.equal(logs.items[0]?.actor?.fullName, "Platform Admin");

		await assert.rejects(
			() =>
				adminClient.createQuestionBankItem("pack-1", {
					externalCode: "Q-001",
					title: "Test Question",
					content: "Explain event loop phases.",
				}),
			(err: unknown) => {
				assert.equal(getErrorStatus(err), 409);
				assert.equal(getErrorCode(err), "PACK_IMMUTABLE");
				return true;
			},
		);
	});
});

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { careerTrackClient } from "@/api/clients/career-track.client";
import { enrollmentClient } from "@/api/clients/learner/enrollment.client";
import { pricingClient } from "@/api/clients/pricing.client";
import {
	type BackendCareerTrackDetail,
	type BackendCareerTrackListItem,
	mapBackendCareerTrackDetail,
	normalizeAssessmentAreaIcon,
	normalizeCareerTrackIcon,
} from "@/api/contracts/career-track";
import {
	type BackendEnrichedEnrollment,
	mapBackendEnrollment,
	selectPrimaryEnrollment,
} from "@/api/contracts/learner/enrollment";
import type { BackendPassPlanDisclosure } from "@/api/contracts/pricing";
import { getErrorCode, getErrorStatus, ServiceError } from "@/api/errors";
import {
	httpRequest,
	httpRequestPaginated,
	setHttpClientFetchForTests,
} from "@/api/http-client";
import { buildPricingCatalogFromPassPlan } from "@/config/pricing";

const BASE_URL = "http://localhost:5000";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

const sampleBackendTrackListItem: BackendCareerTrackListItem = {
	id: "11111111-1111-4111-8111-111111111111",
	slug: "backend-developer",
	name: "Backend Developer",
	title: "Backend Developer",
	category: "Software Engineering",
	description: "Build scalable APIs and PostgreSQL data layers.",
	icon: "server",
	level: "Entry level",
	metadata: {
		shortDescription:
			"Design REST APIs, relational schemas, and secure services.",
		technicalSkills: ["Node.js & TypeScript", "REST APIs & Express", "SQL"],
	},
	activePackId: "22222222-2222-4222-8222-222222222222",
	compatibleTrackIds: [],
	isActive: true,
	shortDescription:
		"Design REST APIs, relational schemas, and secure services.",
	assessmentHeadline: "Check your backend skills",
	hasActivePack: true,
	activePack: {
		id: "22222222-2222-4222-8222-222222222222",
		version: "1.0.0",
		status: "approved",
		publishedAt: "2026-01-15T00:00:00.000Z",
	},
	counts: {
		skills: 6,
		topics: 12,
		concepts: 24,
		requiredCheckpoints: 6,
	},
};

const sampleBackendTrackDetail: BackendCareerTrackDetail = {
	careerTrack: sampleBackendTrackListItem,
	title: "Backend Developer",
	icon: "server",
	level: "Entry level",
	shortDescription:
		"Design REST APIs, relational schemas, and secure services.",
	overview: "Backend Developers architect reliable APIs and databases.",
	responsibilities: [
		"Design RESTful HTTP endpoints with strict validation.",
		"Model relational PostgreSQL schemas with ACID transactions.",
	],
	technicalSkills: ["Node.js & TypeScript", "REST APIs & Express"],
	assessmentHeadline: "Check your backend skills",
	assessmentAreas: [
		{
			id: "nodejs-and-typescript",
			skillNodeId: "33333333-3333-4333-8333-333333333331",
			title: "Programming & Node.js",
			description: "Event loop, async I/O, and strict TypeScript.",
			icon: "code",
		},
		{
			id: "rest-apis-and-express",
			skillNodeId: "33333333-3333-4333-8333-333333333332",
			title: "REST APIs & Express",
			description: "Resource modeling, HTTP status codes, and middleware.",
			icon: "globe",
		},
		{
			id: "git-and-testing",
			skillNodeId: "33333333-3333-4333-8333-333333333333",
			title: "Git & Testing",
			description: "Branching workflows and contract testing.",
			icon: "git-branch",
		},
	],
	activePack: sampleBackendTrackListItem.activePack,
	skillTree: [
		{
			id: "33333333-3333-4333-8333-333333333331",
			careerTrackId: sampleBackendTrackListItem.id,
			parentId: null,
			nodeType: "skill",
			slug: "nodejs-and-typescript",
			name: "Node.js and TypeScript",
			description: "Event-driven non-blocking I/O and strict TypeScript.",
			icon: "code",
			assessmentAreaKey: "nodejs-and-typescript",
			sortOrder: 1,
			isMustHave: true,
			isCheckpointRequired: false,
			weight: "20.00",
			children: [
				{
					id: "44444444-4444-4444-8444-444444444441",
					careerTrackId: sampleBackendTrackListItem.id,
					parentId: "33333333-3333-4333-8333-333333333331",
					nodeType: "topic",
					slug: "nodejs-event-loop",
					name: "Node.js Runtime and Event Loop",
					description: "Single-threaded loop and libuv thread pool.",
					icon: null,
					assessmentAreaKey: null,
					sortOrder: 1,
					isMustHave: true,
					isCheckpointRequired: true,
					weight: "10.00",
					children: [
						{
							id: "55555555-5555-4555-8555-555555555551",
							careerTrackId: sampleBackendTrackListItem.id,
							parentId: "44444444-4444-4444-8444-444444444441",
							nodeType: "concept",
							slug: "non-blocking-io",
							name: "Non-Blocking I/O",
							description: "Handling concurrent I/O without blocking.",
							icon: null,
							assessmentAreaKey: null,
							sortOrder: 1,
							isMustHave: false,
							isCheckpointRequired: false,
							weight: "5.00",
							children: [],
						},
					],
				},
			],
		},
	],
};

const samplePassPlan: BackendPassPlanDisclosure = {
	configId: "66666666-6666-4666-8666-666666666666",
	configVersion: 2,
	careerTrackId: null,
	careerTrackSlug: null,
	planName: "3-Month Pass",
	durationMonths: 3,
	durationDays: 90,
	pricePoisha: 299900,
	priceBdt: "2999.00",
	currency: "BDT",
	paymentGateway: "SSLCommerz",
	autoRenewal: false,
	isIllustrative: false,
	isTestMode: true,
	maxProInterviewsTotal: 13,
	maxProInterviewsPerWeek: 1,
	interviewDurationMinutes: 10,
	refundCutoffCompletedProInterviews: 3,
	benefits: [
		{ id: "sprint", label: "Personalized weekly Sprint" },
		{ id: "career_quest", label: "Career Quest & practice" },
		{ id: "pro_interviews", label: "Professional mock interviews" },
	],
	serviceConditions: [
		"One-time payment covering 3 calendar months (no auto-renewal).",
	],
	refundPolicyDisclosure:
		"Standard refunds are eligible before completing 3 Professional Mock Interviews.",
};

const sampleBackendCareerTrack: NonNullable<
	BackendEnrichedEnrollment["careerTrack"]
> = {
	id: sampleBackendTrackListItem.id,
	name: "Backend Developer",
	title: "Backend Developer",
	slug: "backend-developer",
	category: "Software Engineering",
	icon: "server",
	level: "Entry level",
	isActive: true,
};

const sampleBackendEnrollment: BackendEnrichedEnrollment = {
	id: "77777777-7777-4777-8777-777777777777",
	userId: "88888888-8888-4888-8888-888888888888",
	careerTrackId: sampleBackendTrackListItem.id,
	batchId: null,
	batchJoinedAt: null,
	accessTier: "free",
	passStartedAt: null,
	passExpiresAt: null,
	sprintSetupCompletedAt: null,
	status: "active",
	intakeProfile: {
		weeklyStudyDays: 5,
		preferredPace: "standard",
		selfReportedSkills: [],
	},
	intakeDraft: null,
	onboardingState: {
		careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
		profileCompletedAt: null,
		cvUploadedAt: null,
	},
	profileCompleted: false,
	preMentorScore: "0.00",
	mentorScore: null,
	readinessScore: "0.00",
	mockInterviewUnlocked: false,
	verifiedJobsUnlocked: false,
	verifiedJobsEverUnlocked: false,
	xpTotal: 0,
	currentStreak: 0,
	longestStreak: 0,
	cvAsset: null,
	careerTrack: sampleBackendCareerTrack,
	createdAt: "2026-12-20T10:00:00.000Z",
	updatedAt: "2026-12-20T10:00:00.000Z",
};

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("Task 01 — HTTP Multipart & Paginated Transport", () => {
	it("passes FormData bodies directly without JSON Content-Type or JSON.stringify", async () => {
		let capturedContentType: string | null | undefined;
		let capturedAccept: string | null | undefined;
		let capturedBody: BodyInit | null | undefined;
		let capturedCredentials: RequestCredentials | undefined;

		setHttpClientFetchForTests(async (_input, init) => {
			const hdrs = new Headers(init?.headers);
			capturedContentType = hdrs.get("content-type");
			capturedAccept = hdrs.get("accept");
			capturedBody = init?.body;
			capturedCredentials = init?.credentials;
			return jsonResponse({
				success: true,
				message: "Uploaded",
				data: { ok: true },
			});
		});

		const formData = new FormData();
		formData.append(
			"cv",
			new Blob(["%PDF-1.4"], { type: "application/pdf" }),
			"resume.pdf",
		);

		const res = await httpRequest<{ ok: boolean }>("/api/v1/upload-test", {
			method: "POST",
			body: formData,
			headers: { "Content-Type": "application/json" },
			baseUrl: BASE_URL,
		});

		assert.equal(res.ok, true);
		assert.equal(capturedCredentials, "include");
		assert.ok(capturedBody instanceof FormData);
		assert.equal(capturedContentType, null);
		assert.equal(capturedAccept, "application/json");
	});

	it("unwraps paginated envelopes and preserves meta counts", async () => {
		setHttpClientFetchForTests(async () =>
			jsonResponse({
				success: true,
				message: "Fetched",
				data: [{ id: "a" }, { id: "b" }],
				meta: { page: 2, limit: 10, total: 24 },
			}),
		);

		const page = await httpRequestPaginated<{ id: string }>("/api/v1/items", {
			query: { page: 2, limit: 10 },
			baseUrl: BASE_URL,
		});

		assert.equal(page.items.length, 2);
		assert.deepEqual(page.meta, { page: 2, limit: 10, total: 24 });
	});
});

describe("Task 02 — Career Track Discovery, Search & Detail API", () => {
	it("fetches paginated tracks, searches selectable tracks, and skips empty search queries", async () => {
		const seenUrls: string[] = [];

		setHttpClientFetchForTests(async (input) => {
			seenUrls.push(String(input));
			return jsonResponse({
				success: true,
				message: "Career tracks fetched successfully.",
				data: [sampleBackendTrackListItem],
				meta: { page: 1, limit: 50, total: 1 },
			});
		});

		const empty = await careerTrackClient.search("   ", { baseUrl: BASE_URL });
		assert.deepEqual(empty, []);
		assert.equal(seenUrls.length, 0);

		const tracks = await careerTrackClient.list({ baseUrl: BASE_URL });
		assert.equal(tracks.length, 1);
		assert.equal(tracks[0]?.slug, "backend-developer");
		assert.deepEqual(tracks[0]?.skills, [
			"Node.js & TypeScript",
			"REST APIs & Express",
			"SQL",
		]);
		assert.equal(tracks[0]?.hasActivePack, true);

		const searchItems = await careerTrackClient.search("backend", {
			baseUrl: BASE_URL,
		});
		assert.equal(searchItems.length, 1);
		assert.equal(searchItems[0]?.title, "Backend Developer");
		assert.ok(seenUrls[1]?.includes("q=backend"));
		assert.ok(seenUrls[1]?.includes("requireQuery=true"));
		assert.ok(seenUrls[1]?.includes("selectableOnly=true"));
	});

	it("maps backend detail skillTree, technicalSkills, and seeded icons accurately", async () => {
		setHttpClientFetchForTests(async () =>
			jsonResponse({
				success: true,
				message: "Career track fetched successfully.",
				data: sampleBackendTrackDetail,
			}),
		);

		const detail = await careerTrackClient.getBySlug("backend-developer", {
			baseUrl: BASE_URL,
		});
		assert.equal(detail.id, sampleBackendTrackListItem.id);
		assert.equal(detail.slug, "backend-developer");
		assert.equal(detail.curriculum.length, 1);
		assert.equal(detail.curriculum[0]?.skill, "Node.js and TypeScript");
		assert.equal(
			detail.curriculum[0]?.topics[0]?.title,
			"Node.js Runtime and Event Loop",
		);
		assert.deepEqual(detail.curriculum[0]?.topics[0]?.concepts, [
			"Non-Blocking I/O",
		]);
		assert.equal(
			detail.technicalSkills[0]?.detail,
			"Event-driven non-blocking I/O and strict TypeScript.",
		);
		assert.equal(
			detail.technicalSkills[1]?.detail,
			"Resource modeling, HTTP status codes, and middleware.",
		);
		assert.equal(detail.assessmentAreas[1]?.icon, "globe");
		assert.equal(detail.assessmentAreas[2]?.icon, "git-branch");

		assert.equal(normalizeCareerTrackIcon("unknown-icon"), "code");
		assert.equal(normalizeAssessmentAreaIcon("component"), "component");
		assert.equal(normalizeAssessmentAreaIcon("file-code"), "file-code");
		assert.equal(
			mapBackendCareerTrackDetail(sampleBackendTrackDetail).activePack?.version,
			"1.0.0",
		);
	});

	it("propagates backend 404 CAREER_TRACK_NOT_FOUND cleanly", async () => {
		setHttpClientFetchForTests(async () =>
			jsonResponse(
				{
					success: false,
					message: "Career track not found.",
					error: { code: "CAREER_TRACK_NOT_FOUND" },
				},
				404,
			),
		);

		await assert.rejects(
			() =>
				careerTrackClient.getBySlug("does-not-exist", { baseUrl: BASE_URL }),
			(err: unknown) =>
				err instanceof ServiceError &&
				getErrorStatus(err) === 404 &&
				getErrorCode(err) === "CAREER_TRACK_NOT_FOUND",
		);
	});
});

describe("Task 03 — Dynamic Public Pricing API", () => {
	it("hydrates public pricing catalog dynamically from GET /api/v1/payments/plans", async () => {
		let requestedUrl = "";
		setHttpClientFetchForTests(async (input) => {
			requestedUrl = String(input);
			return jsonResponse({
				success: true,
				message: "Active 3-Month Pass plan and terms fetched successfully.",
				data: samplePassPlan,
			});
		});

		const catalog = await pricingClient.getPricing({ baseUrl: BASE_URL });
		assert.equal(requestedUrl, `${BASE_URL}/api/v1/payments/plans`);

		const freePlan = catalog.plans.find((p) => p.id === "free");
		const paidPlan = catalog.plans.find((p) => p.id === "three-month-pass");
		assert.equal(freePlan?.price, 0);
		assert.equal(paidPlan?.price, 2999);
		assert.equal(paidPlan?.currency, "BDT");
		assert.equal(paidPlan?.durationDays, 90);
		assert.equal(paidPlan?.durationMonths, 3);
		assert.equal(paidPlan?.isIllustrative, false);
		assert.deepEqual(
			paidPlan?.features.map((f) => f.text),
			[
				"Everything in Skill Check",
				"Personalized weekly Sprint",
				"Career Quest & practice",
				"Professional mock interviews",
			],
		);
		assert.equal(
			catalog.faqs.find((f) => f.id === "refund-policy")?.answer,
			samplePassPlan.refundPolicyDisclosure,
		);

		// Dynamic price update reflects immediately with zero hardcoded pricing
		const customCatalog = buildPricingCatalogFromPassPlan({
			...samplePassPlan,
			pricePoisha: 450000,
			isIllustrative: true,
		});
		assert.equal(
			customCatalog.plans.find((p) => p.id === "three-month-pass")?.price,
			4500,
		);
		assert.equal(
			customCatalog.plans.find((p) => p.id === "three-month-pass")
				?.isIllustrative,
			true,
		);
	});
});

describe("Task 04 — Career Track Selection & Enrollment API", () => {
	it("creates an enrollment via POST /api/v1/enrollments and switches via PATCH /api/v1/enrollments/:id/career-track", async () => {
		const calls: Array<{ method: string; url: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const method = init?.method ?? "GET";
			const url = String(input);
			const body =
				typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
			calls.push({ method, url, body });

			if (method === "POST" && url.endsWith("/api/v1/enrollments")) {
				return jsonResponse(
					{
						success: true,
						message: "Enrollment created successfully.",
						data: { enrollment: sampleBackendEnrollment },
					},
					201,
				);
			}

			if (
				method === "PATCH" &&
				url.endsWith(
					`/api/v1/enrollments/${sampleBackendEnrollment.id}/career-track`,
				)
			) {
				return jsonResponse({
					success: true,
					message: "Career Track updated successfully.",
					data: {
						enrollment: {
							...sampleBackendEnrollment,
							careerTrack: {
								...sampleBackendCareerTrack,
								slug: "frontend-developer",
								name: "Frontend Developer",
								title: "Frontend Developer",
								icon: "layout",
							},
						},
					},
				});
			}

			if (method === "GET" && url.includes("/api/v1/enrollments/me")) {
				return jsonResponse({
					success: true,
					message: "Enrollments fetched successfully.",
					data: [sampleBackendEnrollment],
					meta: { page: 1, limit: 20, total: 1 },
				});
			}

			return jsonResponse({ success: false, message: "Not found" }, 404);
		});

		const created = await enrollmentClient.selectCareerTrack(
			"backend-developer",
			null,
			{ baseUrl: BASE_URL },
		);
		assert.equal(created.id, sampleBackendEnrollment.id);
		assert.equal(created.careerTrackSlug, "backend-developer");
		assert.equal(created.intakeProfile, null);
		assert.equal(calls[0]?.method, "POST");
		assert.deepEqual(calls[0]?.body, { careerTrackSlug: "backend-developer" });

		const switched = await enrollmentClient.selectCareerTrack(
			"frontend-developer",
			created.id,
			{ baseUrl: BASE_URL },
		);
		assert.equal(switched.careerTrackSlug, "frontend-developer");
		assert.equal(switched.careerTrack?.title, "Frontend Developer");
		assert.equal(calls[1]?.method, "PATCH");
		assert.deepEqual(calls[1]?.body, {
			careerTrackSlug: "frontend-developer",
		});

		const primary = await enrollmentClient.getMyEnrollment({
			baseUrl: BASE_URL,
		});
		assert.equal(primary?.id, sampleBackendEnrollment.id);
		assert.equal(calls[2]?.method, "GET");
	});

	it("prefers active enrollment in selectPrimaryEnrollment and propagates 409 CAREER_TRACK_LOCKED", async () => {
		const expired = mapBackendEnrollment({
			...sampleBackendEnrollment,
			id: "99999999-9999-4999-8999-999999999991",
			status: "expired",
		});
		const active = mapBackendEnrollment({
			...sampleBackendEnrollment,
			id: "99999999-9999-4999-8999-999999999992",
			status: "active",
		});

		assert.equal(selectPrimaryEnrollment([]), null);
		assert.equal(selectPrimaryEnrollment([expired, active])?.id, active.id);
		assert.equal(selectPrimaryEnrollment([expired])?.id, expired.id);

		setHttpClientFetchForTests(async () =>
			jsonResponse(
				{
					success: false,
					message: "Career Track is locked once the Skill Test has started.",
					error: { code: "CAREER_TRACK_LOCKED" },
				},
				409,
			),
		);

		await assert.rejects(
			() =>
				enrollmentClient.switchCareerTrack(
					sampleBackendEnrollment.id,
					{ careerTrackSlug: "frontend-developer" },
					{ baseUrl: BASE_URL },
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				getErrorStatus(err) === 409 &&
				getErrorCode(err) === "CAREER_TRACK_LOCKED",
		);
	});
});

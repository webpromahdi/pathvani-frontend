import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { diagnosticClient } from "@/api/clients/learner/diagnostic.client";
import { enrollmentClient } from "@/api/clients/learner/enrollment.client";
import { learnerJourneyClient } from "@/api/clients/learner/journey.client";
import { paymentClient } from "@/api/clients/learner/payment.client";
import {
	type BackendDiagnosticPrioritiesResponse,
	type BackendDiagnosticSessionResponse,
	type BackendDiagnosticSkillMapResponse,
	type BackendMappedDiagnosticReport,
	type BackendStartDiagnosticResponse,
	isDiagnosticVersionConflictError,
} from "@/api/contracts/learner/diagnostic";
import type { BackendEnrichedEnrollment } from "@/api/contracts/learner/enrollment";
import {
	type BackendCareerTrackOverviewResponse,
	type BackendLearnerJourneyResponse,
	buildLearnerProgressFromSprint,
} from "@/api/contracts/learner/learner";
import type { BackendEnrollmentSubscriptionStatus } from "@/api/contracts/learner/subscription";
import { getErrorCode, getErrorStatus, ServiceError } from "@/api/errors";
import { setHttpClientFetchForTests } from "@/api/http-client";
import { resolveAnalysisStepIndex } from "@/features/assessment/lib";
import {
	evaluateCheckoutEligibility,
	resolvePassBenefits,
	resolveSubscriptionDisplayMode,
} from "@/features/learner/subscription/lib/subscription-selectors";
import { validateCvFile } from "@/lib/cv-validation";
import {
	deriveLearnerStage,
	hasCompletedOnboarding,
} from "@/lib/learner-stage";

const BASE_URL = "http://localhost:5000";
const ENROLLMENT_ID = "77777777-7777-4777-8777-777777777777";
const USER_ID = "88888888-8888-4888-8888-888888888888";
const TRACK_ID = "11111111-1111-4111-8111-111111111111";
const PACK_ID = "22222222-2222-4222-8222-222222222222";
const MISSION_ID = "33333333-3333-4333-8333-333333333333";
const ATTEMPT_ID = "44444444-4444-4444-8444-444444444444";
const REPORT_ID = "55555555-5555-4555-8555-555555555555";
const SKILL_NODE_ID = "66666666-6666-4666-8666-666666666666";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

const sampleBackendEnrollment: BackendEnrichedEnrollment = {
	id: ENROLLMENT_ID,
	userId: USER_ID,
	careerTrackId: TRACK_ID,
	batchId: null,
	batchJoinedAt: null,
	accessTier: "free",
	passStartedAt: null,
	passExpiresAt: null,
	sprintSetupCompletedAt: null,
	status: "active",
	intakeProfile: {
		educationalBackground: "BSc in Computer Science",
		educationLevel: "bachelors",
		currentStatus: "recent_graduate",
		technicalSkills: ["TypeScript", "Node.js"],
		selfReportedSkills: ["TypeScript", "Node.js"],
		weeklyHours: "10_15",
		preferredSchedule: "weekday_evenings",
		preparationPreferences: ["practice_first"],
		weeklyStudyDays: 5,
		preferredPace: "standard",
	},
	intakeDraft: null,
	onboardingState: {
		careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
		profileCompletedAt: "2026-12-20T10:05:00.000Z",
		cvUploadedAt: null,
	},
	profileCompleted: true,
	cvAsset: null,
	careerTrack: {
		id: TRACK_ID,
		name: "Backend Developer",
		title: "Backend Developer",
		slug: "backend-developer",
		category: "Software Engineering",
		icon: "server",
		level: "Entry level",
		isActive: true,
	},
	createdAt: "2026-12-20T10:00:00.000Z",
	updatedAt: "2026-12-20T10:05:00.000Z",
};

const sampleBackendJourney: BackendLearnerJourneyResponse = {
	learner: {
		id: USER_ID,
		fullName: "Nadia Rahman",
		email: "nadia@pathvani.local",
		emailVerified: true,
		authProvider: "credential",
		personal: {
			phone: "+8801711223344",
			city: "Dhaka",
		},
	},
	enrollmentId: ENROLLMENT_ID,
	stage: "diagnostic_ready",
	enrollment: {
		id: ENROLLMENT_ID,
		careerTrackId: TRACK_ID,
		careerTrackSlug: "backend-developer",
		batchId: null,
		batchJoinedAt: null,
		sprintSetupCompletedAt: null,
		accessTier: "free",
		status: "active",
		passStartedAt: null,
		passExpiresAt: null,
		intakeProfile: sampleBackendEnrollment.intakeProfile ?? {},
		intakeDraft: null,
		onboardingState: {
			careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
			profileCompletedAt: "2026-12-20T10:05:00.000Z",
			cvUploadedAt: "2026-12-20T10:10:00.000Z",
		},
		cv: {
			fileName: "nadia-cv.pdf",
			fileSize: 204800,
			mimeType: "application/pdf",
			uploadedAt: "2026-12-20T10:10:00.000Z",
			expiresAt: "2027-01-20T10:10:00.000Z",
			accessMode: "sandbox",
			isExpired: false,
		},
		createdAt: "2026-12-20T10:00:00.000Z",
		updatedAt: "2026-12-20T10:10:00.000Z",
	},
	careerTrack: {
		id: TRACK_ID,
		slug: "backend-developer",
		name: "Backend Developer",
		title: "Backend Developer",
		category: "Software Engineering",
		icon: "server",
		level: "Entry level",
		assessmentHeadline: "Check your backend skills",
		activePackVersion: "1.0.0",
	},
	onboarding: {
		careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
		profileCompletedAt: "2026-12-20T10:05:00.000Z",
		cvUploadedAt: "2026-12-20T10:10:00.000Z",
		profileComplete: true,
		cvUploaded: true,
		cvExpired: false,
		onboardingCompleted: true,
	},
	diagnostic: {
		status: "not_started",
		analysisStatus: null,
		analysisStage: null,
		attemptId: null,
		answeredCount: 0,
		flaggedCount: 0,
		totalQuestions: 6,
		startedAt: null,
		submittedAt: null,
		retryEligible: false,
	},
	diagnosticSummary: null,
	entitlement: {
		totalFreeAttemptsAllowed: 1,
		freeAttemptsUsed: 0,
		remainingFreeAttempts: 1,
		eligibleForFreeDiagnostic: true,
		usedOnEnrollmentId: null,
		reasonCode: "ELIGIBLE",
	},
	entitlements: {
		freeDiagnosticRemaining: 1,
		hasActiveDiagnosticReport: false,
	},
	subscription: {
		enrollmentId: ENROLLMENT_ID,
		subscriptionState: "free",
		accessTier: "free",
		status: "active",
		hasActivePaidPass: false,
		isPassExpired: false,
		passStartedAt: null,
		passExpiresAt: null,
		daysRemaining: 0,
		canPurchaseNewPass: true,
		canRepurchasePass: false,
		pendingPayment: null,
	},
	batch: null,
	sprintSummary: {
		setupCompleted: false,
		hasGeneratedSprint: false,
		currentWeekNumber: null,
		activePause: null,
	},
	nextPreparationAction: null,
	recommendedAction: {
		actionType: "start_skill_test",
		statusLabel: "Ready to start",
		ctaLabel: "Start Skill Test",
		enabled: true,
	},
};

afterEach(() => {
	setHttpClientFetchForTests(null);
});

describe("Task 05 — Candidate Profile, Draft Autosave & Learner Settings", () => {
	it("sends strict payloads for draft autosave, profile completion, and preferences update", async () => {
		const calls: Array<{ method: string; url: string; body: unknown }> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const method = init?.method ?? "GET";
			const url = String(input);
			const body =
				typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
			calls.push({ method, url, body });
			return jsonResponse({
				success: true,
				message: "Saved",
				data: {
					enrollment: {
						...sampleBackendEnrollment,
						intakeDraft:
							method === "PATCH" && url.endsWith("/draft")
								? {
										educationalBackground: "BSc in CSE",
										technicalSkills: ["TypeScript"],
									}
								: null,
					},
				},
			});
		});

		const drafted = await enrollmentClient.saveIntakeDraft(
			ENROLLMENT_ID,
			{
				educationalBackground: "BSc in CSE",
				technicalSkills: ["TypeScript", "  "],
				dailyMinutes: 45, // non-schema field: must be stripped
				preparationGoal: "balanced", // non-schema field: must be stripped
			},
			{ baseUrl: BASE_URL },
		);

		assert.equal(calls[0]?.method, "PATCH");
		assert.equal(
			calls[0]?.url,
			`${BASE_URL}/api/v1/enrollments/${ENROLLMENT_ID}/intake-profile/draft`,
		);
		assert.deepEqual(calls[0]?.body, {
			educationalBackground: "BSc in CSE",
			technicalSkills: ["TypeScript"],
		});
		assert.equal(drafted.intakeDraft?.educationalBackground, "BSc in CSE");

		const completed = await enrollmentClient.saveIntakeProfile(
			ENROLLMENT_ID,
			{
				educationalBackground: "BSc in Computer Science",
				educationLevel: "bachelors",
				currentStatus: "recent_graduate",
				technicalSkills: ["TypeScript", "Node.js"],
				previousTraining: "  ",
				experience: "Built REST APIs",
				weeklyHours: "10_15",
				preferredSchedule: "weekday_evenings",
				preparationPreferences: ["practice_first"],
				dailyMinutes: 60,
				targetRole: "Backend Developer",
			},
			{ baseUrl: BASE_URL },
		);

		assert.equal(calls[1]?.method, "PUT");
		assert.equal(
			calls[1]?.url,
			`${BASE_URL}/api/v1/enrollments/${ENROLLMENT_ID}/intake-profile`,
		);
		const putBody = calls[1]?.body as Record<string, unknown>;
		assert.equal(putBody.dailyMinutes, undefined);
		assert.equal(putBody.previousTraining, null);
		assert.equal(putBody.educationalBackground, "BSc in Computer Science");
		assert.deepEqual(putBody.technicalSkills, ["TypeScript", "Node.js"]);
		assert.equal(completed.profileCompleted, true);

		await learnerJourneyClient.updatePreferences(
			ENROLLMENT_ID,
			{
				weeklyHours: "15_plus",
				preferredSchedule: "weekends",
				preparationPreferences: ["peer_practice"],
			},
			{ baseUrl: BASE_URL },
		);

		assert.equal(calls[2]?.method, "PATCH");
		assert.equal(
			calls[2]?.url,
			`${BASE_URL}/api/v1/enrollments/${ENROLLMENT_ID}/intake-profile`,
		);
		assert.deepEqual(calls[2]?.body, {
			weeklyHours: "15_plus",
			preferredSchedule: "weekends",
			preparationPreferences: ["peer_practice"],
		});
	});

	it("updates account profile via PATCH /api/v1/users/me with strict nullable phone & city", async () => {
		let capturedUrl = "";
		let capturedMethod = "";
		let capturedBody: unknown = null;

		setHttpClientFetchForTests(async (input, init) => {
			capturedUrl = String(input);
			capturedMethod = init?.method ?? "";
			capturedBody =
				typeof init?.body === "string" ? JSON.parse(init.body) : null;
			return jsonResponse({
				success: true,
				message: "Profile updated successfully.",
				data: {
					user: {
						id: USER_ID,
						fullName: "Nadia Rahman",
						email: "nadia@pathvani.local",
						phone: null,
						authProvider: "credential",
						role: "learner",
						status: "active",
						emailVerifiedAt: "2026-12-20T09:00:00.000Z",
						phoneVerifiedAt: null,
						mustChangePassword: false,
						profile: { city: "Chattogram" },
					},
				},
			});
		});

		const updated = await learnerJourneyClient.updateProfile(
			{ fullName: " Nadia Rahman ", phone: "", city: " Chattogram " },
			{ baseUrl: BASE_URL },
		);

		assert.equal(capturedMethod, "PATCH");
		assert.equal(capturedUrl, `${BASE_URL}/api/v1/users/me`);
		assert.deepEqual(capturedBody, {
			fullName: "Nadia Rahman",
			phone: null,
			profile: { city: "Chattogram" },
		});
		assert.equal(updated.user.fullName, "Nadia Rahman");
		assert.equal(updated.user.phone, null);
	});
});

describe("Task 06 — Multipart FormData CV Upload, Metadata & Deletion", () => {
	it("uploads CV via multipart FormData field 'cv', fetches metadata with isExpired, and deletes CV", async () => {
		const requests: Array<{
			method: string;
			url: string;
			contentType: string | null;
			hasCvField: boolean;
		}> = [];

		setHttpClientFetchForTests(async (input, init) => {
			const method = init?.method ?? "GET";
			const url = String(input);
			const headers = new Headers(init?.headers);
			const isForm = init?.body instanceof FormData;
			requests.push({
				method,
				url,
				contentType: headers.get("content-type"),
				hasCvField: isForm ? (init.body as FormData).has("cv") : false,
			});

			if (method === "POST") {
				return jsonResponse({
					success: true,
					message: "CV uploaded and attached to enrollment successfully.",
					data: {
						enrollmentId: ENROLLMENT_ID,
						cv: {
							fileName: "resume.pdf",
							fileSize: 1024,
							mimeType: "application/pdf",
							uploadedAt: "2026-12-21T08:00:00.000Z",
							expiresAt: "2027-01-20T08:00:00.000Z",
							accessMode: "sandbox",
						},
						cvAsset: {
							fileName: "resume.pdf",
							fileSize: 1024,
							mimeType: "application/pdf",
							uploadedAt: "2026-12-21T08:00:00.000Z",
							expiresAt: "2027-01-20T08:00:00.000Z",
							accessMode: "sandbox",
						},
						onboardingState: {
							careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
							profileCompletedAt: "2026-12-20T10:05:00.000Z",
							cvUploadedAt: "2026-12-21T08:00:00.000Z",
						},
						replacedPreviousCv: false,
						extractedPlainTextCached: true,
					},
				});
			}

			if (method === "GET") {
				return jsonResponse({
					success: true,
					message: "CV metadata fetched successfully.",
					data: {
						enrollmentId: ENROLLMENT_ID,
						cv: {
							fileName: "resume.pdf",
							fileSize: 1024,
							mimeType: "application/pdf",
							uploadedAt: "2026-12-21T08:00:00.000Z",
							expiresAt: "2026-12-20T08:00:00.000Z",
							accessMode: "sandbox",
							isExpired: true,
						},
						onboardingState: {
							careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
							profileCompletedAt: "2026-12-20T10:05:00.000Z",
							cvUploadedAt: "2026-12-21T08:00:00.000Z",
						},
					},
				});
			}

			return jsonResponse({
				success: true,
				message: "CV removed from enrollment successfully.",
				data: {
					enrollmentId: ENROLLMENT_ID,
					deleted: true,
					removedFileName: "resume.pdf",
					onboardingState: {
						careerTrackSelectedAt: "2026-12-20T10:00:00.000Z",
						profileCompletedAt: "2026-12-20T10:05:00.000Z",
						cvUploadedAt: null,
					},
				},
			});
		});

		const pdfBlob = new Blob(["%PDF-1.4 sample"], {
			type: "application/pdf",
		});
		const uploaded = await diagnosticClient.uploadCv(
			ENROLLMENT_ID,
			pdfBlob,
			"resume.pdf",
			{ baseUrl: BASE_URL },
		);

		assert.equal(uploaded.cv.fileName, "resume.pdf");
		assert.equal(uploaded.extractedPlainTextCached, true);
		assert.equal(requests[0]?.method, "POST");
		assert.equal(
			requests[0]?.url,
			`${BASE_URL}/api/v1/diagnose/enrollments/${ENROLLMENT_ID}/cv`,
		);
		assert.equal(requests[0]?.contentType, null);
		assert.equal(requests[0]?.hasCvField, true);

		const fetched = await diagnosticClient.getCv(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(fetched.cv?.isExpired, true);

		const deleted = await enrollmentClient.removeCv(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(deleted.deleted, true);
		assert.equal(deleted.onboardingState.cvUploadedAt, null);
		assert.equal(requests[2]?.method, "DELETE");

		assert.equal(
			validateCvFile({
				fileName: "resume.pdf",
				fileSize: 1024,
				mimeType: "application/pdf",
			}),
			null,
		);
		assert.ok(
			validateCvFile({
				fileName: "clip.mp4",
				fileSize: 1024,
				mimeType: "video/mp4",
			})?.includes("Audio and video"),
		);
		assert.ok(
			validateCvFile({
				fileName: "empty.pdf",
				fileSize: 0,
				mimeType: "application/pdf",
			}),
		);
	});
});

describe("Task 07 — Learner Journey & Career Track Overview", () => {
	it("maps GET /api/v1/learner/journey and GET /api/v1/enrollments/:id/career-track-overview across stages", async () => {
		const overviewPayload: BackendCareerTrackOverviewResponse = {
			enrollmentId: ENROLLMENT_ID,
			stage: "diagnosed",
			careerTrack: {
				id: TRACK_ID,
				slug: "backend-developer",
				name: "Backend Developer",
				title: "Backend Developer",
				category: "Software Engineering",
				icon: "unknown-icon",
				level: "Entry level",
				assessmentHeadline: "Check your backend skills",
				activePackVersion: "1.0.0",
			},
			onboarding: sampleBackendJourney.onboarding,
			assessmentCoverage: [
				{
					id: "rest-apis",
					skillNodeId: SKILL_NODE_ID,
					title: "REST APIs",
					description: "HTTP semantics and Express middleware.",
					icon: "globe",
				},
			],
			expectedOutcomes: [
				{ id: "skill-gap-report", label: "Skill-Gap Report" },
				{ id: "initial-skill-map", label: "Initial Skill Map" },
				{ id: "topics-to-practice", label: "Topics to practice first" },
			],
			diagnostic: {
				status: "completed",
				analysisStatus: "completed",
				analysisStage: "completed",
				attemptId: ATTEMPT_ID,
				answeredCount: 6,
				flaggedCount: 1,
				totalQuestions: 6,
				startedAt: "2026-12-20T11:00:00.000Z",
				submittedAt: "2026-12-20T11:25:00.000Z",
				retryEligible: false,
			},
			diagnosticSummary: {
				reportAvailable: true,
				reportId: REPORT_ID,
				answeredCount: 6,
				totalQuestions: 6,
				canRetryAnalysis: false,
				strongestSkill: {
					areaId: "rest-apis",
					title: "REST APIs",
					estimate: 84,
				},
				skillMapCoverage: {
					assessedAreasCount: 6,
					totalAreasCount: 6,
					roleSubject: "backend",
				},
				topPriorities: [
					{
						rank: 1,
						title: "Database indexing",
						skillNodeId: SKILL_NODE_ID,
						areaId: "databases",
					},
				],
				summaryLines: {
					report: "Your strongest area is REST APIs.",
					skillMap: "See your skill levels across six backend areas.",
					priorities: "Start with database indexing.",
				},
			},
			entitlement: {
				totalFreeAttemptsAllowed: 1,
				freeAttemptsUsed: 1,
				remainingFreeAttempts: 0,
				eligibleForFreeDiagnostic: false,
				usedOnEnrollmentId: ENROLLMENT_ID,
				reasonCode: "ALREADY_COMPLETED",
			},
			entitlements: {
				freeDiagnosticRemaining: 0,
				hasActiveDiagnosticReport: true,
			},
			subscription: {
				enrollmentId: ENROLLMENT_ID,
				subscriptionState: "free",
				accessTier: "free",
				status: "active",
				hasActivePaidPass: false,
				isPassExpired: false,
				passStartedAt: null,
				passExpiresAt: null,
				daysRemaining: 0,
				canPurchaseNewPass: true,
				canRepurchasePass: false,
				pendingPayment: null,
			},
			batch: null,
			sprintSummary: {
				setupCompleted: false,
				hasGeneratedSprint: false,
				currentWeekNumber: null,
				activePause: null,
			},
			nextPreparationAction: {
				state: "free_learner",
				heading: "Start your preparation",
				description:
					"Get a personalized weekly plan, Career Quest and peer mock interviews.",
				ctaLabel: "Unlock 3-Month Pass",
				ctaHref: "/learner/subscription",
				helperNote: "One-time payment · No auto-renewal",
			},
			recommendedAction: {
				actionType: "view_results",
				statusLabel: "Completed",
				ctaLabel: "View Results",
				enabled: true,
			},
		};

		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			if (url.includes("/api/v1/learner/journey")) {
				return jsonResponse({
					success: true,
					message: "Learner journey fetched successfully.",
					data: {
						...sampleBackendJourney,
						stage: "diagnostic_processing",
						diagnostic: {
							...sampleBackendJourney.diagnostic,
							status: "processing",
							analysisStatus: "processing",
							analysisStage: "evaluating_responses",
							attemptId: ATTEMPT_ID,
							answeredCount: 5,
						},
					},
				});
			}
			return jsonResponse({
				success: true,
				message: "Career Track overview fetched successfully.",
				data: overviewPayload,
			});
		});

		const journey = await learnerJourneyClient.getJourney({
			baseUrl: BASE_URL,
		});
		assert.equal(journey.stage, "diagnostic_processing");
		assert.equal(journey.diagnostic.lifecycleStatus, "processing");
		assert.equal(journey.diagnostic.analysisStage, "evaluating_responses");
		assert.equal(journey.enrollment?.id, ENROLLMENT_ID);
		assert.equal(journey.careerTrack?.slug, "backend-developer");
		assert.equal(
			hasCompletedOnboarding(journey.enrollment, journey.onboarding),
			true,
		);

		const overview = await learnerJourneyClient.getCareerTrackOverview(
			ENROLLMENT_ID,
			{ baseUrl: BASE_URL },
		);
		assert.equal(overview.careerTrack.icon, "code");
		assert.equal(overview.expectedOutcomes.length, 3);
		assert.equal(overview.assessmentCoverage[0]?.icon, "globe");
		assert.equal(overview.nextPreparationAction?.state, "free_learner");
		assert.equal(
			overview.diagnosticSummary?.summaryLines.report,
			"Your strongest area is REST APIs.",
		);

		assert.equal(
			deriveLearnerStage(journey.enrollment, null, false, undefined, "failed"),
			"diagnostic_failed",
		);
		const fallbackProgress = buildLearnerProgressFromSprint({
			sprint: null,
			enrollment: journey.enrollment,
			sprintSummary: {
				setupCompleted: true,
				hasGeneratedSprint: true,
				currentWeekNumber: 2,
				activePause: null,
			},
		});
		assert.equal(fallbackProgress.sprintWeek, 2);
		assert.equal(fallbackProgress.todaysSprint.length, 0);
	});
});

describe("Task 08 — Skill Test Lifecycle, Draft Autosave, Version Conflict & Review", () => {
	it("maps single-choice string[] options, serializes cleared responses, handles 409 conflict, review & submit", async () => {
		const sessionData: BackendDiagnosticSessionResponse = {
			assessment: {
				id: MISSION_ID,
				careerTrackId: TRACK_ID,
				careerTrackSlug: "backend-developer",
				title: "Backend Developer Skill Test",
				version: "1.0.0",
				packId: PACK_ID,
				packVersion: "1.0.0",
				description: "Assess your backend fundamentals.",
				estimatedMinutes: 25,
				timeLimitMinutes: null,
				instructions: [
					"Answer independently without AI tools.",
					"Progress autosaves automatically.",
				],
				questionCount: 2,
				questionFormats: ["multiple_choice", "short_explanation"],
				assessmentAreas: [
					{
						id: "rest-apis",
						skillNodeId: SKILL_NODE_ID,
						title: "REST APIs",
						description: "HTTP semantics.",
						icon: "globe",
					},
				],
				questions: [
					{
						id: "q1",
						questionNumber: 1,
						skillNodeId: SKILL_NODE_ID,
						areaId: "rest-apis",
						topic: "Idempotency",
						format: "multiple_choice",
						prompt: "Which HTTP method is idempotent?",
						response: {
							type: "single_choice",
							options: ["POST", "PUT"],
						},
						maxPoints: 10,
					},
					{
						id: "q2",
						questionNumber: 2,
						skillNodeId: SKILL_NODE_ID,
						areaId: "rest-apis",
						topic: "Status codes",
						format: "short_explanation",
						prompt: "Explain 409 Conflict vs 422 Unprocessable Entity.",
						response: {
							type: "text",
							placeholder: "Explain here...",
							maxLength: 2000,
						},
						maxPoints: 10,
					},
				],
			},
			attempt: null,
			onboardingCompleted: true,
			entitlement: sampleBackendJourney.entitlement,
		};

		const startData: BackendStartDiagnosticResponse = {
			resumed: false,
			assessment: sessionData.assessment,
			attempt: {
				id: ATTEMPT_ID,
				enrollmentId: ENROLLMENT_ID,
				missionId: MISSION_ID,
				packId: PACK_ID,
				attemptNumber: 1,
				status: "in_progress",
				currentStage: "challenge",
				responses: {},
				flaggedQuestionIds: [],
				currentIndex: 0,
				version: 1,
				lastSavedAt: "2026-12-21T09:00:00.000Z",
				startedAt: "2026-12-21T09:00:00.000Z",
			},
			hasCvAttached: true,
		};

		let draftPayloadSeen: Record<string, unknown> | null = null;
		let submitPayloadSeen: Record<string, unknown> | null = null;
		let draftCalls = 0;

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			const body =
				typeof init?.body === "string" ? JSON.parse(init.body) : undefined;

			if (url.endsWith("/session")) {
				return jsonResponse({
					success: true,
					message: "Session fetched",
					data: sessionData,
				});
			}
			if (url.endsWith("/start") && method === "POST") {
				return jsonResponse(
					{
						success: true,
						message: "Started",
						data: startData,
					},
					201,
				);
			}
			if (url.endsWith("/draft") && method === "PATCH") {
				draftCalls += 1;
				if (draftCalls === 2) {
					return jsonResponse(
						{
							success: false,
							message:
								"Diagnostic draft changed in another tab. Reload the latest session state.",
							error: { code: "DRAFT_VERSION_CONFLICT" },
						},
						409,
					);
				}
				draftPayloadSeen = body;
				return jsonResponse({
					success: true,
					message: "Draft saved",
					data: {
						attemptId: ATTEMPT_ID,
						status: "in_progress",
						currentStage: "review",
						currentIndex: 1,
						flaggedQuestionIds: ["q2"],
						answeredCount: 1,
						flaggedCount: 1,
						totalChallenges: 2,
						totalQuestions: 2,
						responses: {
							q1: { questionId: "q1", type: "single_choice", optionId: "PUT" },
						},
						lastSavedAt: "2026-12-21T09:02:00.000Z",
						updatedAt: "2026-12-21T09:02:00.000Z",
						version: 2,
					},
				});
			}
			if (url.endsWith("/review") && method === "GET") {
				return jsonResponse({
					success: true,
					message: "Review fetched",
					data: {
						attemptId: ATTEMPT_ID,
						status: "in_progress",
						version: 2,
						totalQuestions: 2,
						answeredCount: 1,
						unansweredCount: 1,
						flaggedCount: 1,
						unansweredQuestionNumbers: [2],
						flaggedQuestionNumbers: [2],
						canSubmit: true,
						warningMessage:
							"This is your one free diagnostic attempt. Submitting prevents answer edits and retakes.",
						questions: [
							{
								questionNumber: 1,
								questionId: "q1",
								topic: "Idempotency",
								areaId: "rest-apis",
								answered: true,
								flagged: false,
								answerPreview: "PUT",
							},
							{
								questionNumber: 2,
								questionId: "q2",
								topic: "Status codes",
								areaId: "rest-apis",
								answered: false,
								flagged: true,
								answerPreview: null,
							},
						],
					},
				});
			}
			if (url.endsWith("/submit") && method === "POST") {
				submitPayloadSeen = body;
				return jsonResponse(
					{
						success: true,
						message: "Submitted",
						data: {
							status: "processing",
							attemptId: ATTEMPT_ID,
							reportId: REPORT_ID,
							analysisStatus: "processing",
							analysisStage: "answers_received",
							answeredCount: 1,
							totalQuestions: 2,
							retryEligible: false,
							reportAvailable: false,
						},
					},
					202,
				);
			}
			return jsonResponse({ success: false, message: "Not found" }, 404);
		});

		const session = await diagnosticClient.getSession(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.deepEqual(session.assessment.instructions, [
			"Answer independently without AI tools.",
			"Progress autosaves automatically.",
		]);
		const q1Response = session.assessment.questions[0]?.response;
		assert.equal(q1Response?.type, "single_choice");
		if (q1Response?.type === "single_choice") {
			assert.deepEqual(q1Response.options, [
				{ id: "POST", label: "POST" },
				{ id: "PUT", label: "PUT" },
			]);
		}

		const started = await diagnosticClient.startAttempt(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(started.resumed, false);
		assert.equal(started.attempt.status, "in_progress");
		assert.equal(started.attempt.version, 1);

		const saved = await diagnosticClient.saveDraft(
			ENROLLMENT_ID,
			{
				responses: {
					q1: {
						questionId: "q1",
						type: "single_choice",
						optionId: "PUT",
						updatedAt: "2026-12-21T09:01:00.000Z",
					},
				},
				clearedQuestionIds: ["q2"],
				currentIndex: 1,
				currentStage: "review",
				flaggedQuestionIds: ["q2"],
				expectedVersion: 1,
			},
			{ baseUrl: BASE_URL },
		);

		assert.equal(saved.version, 2);
		assert.equal(saved.currentStage, "review");
		const sentDraft = draftPayloadSeen as Record<string, unknown> | null;
		assert.equal(sentDraft?.expectedVersion, 1);
		assert.equal(sentDraft?.currentStage, "review");
		assert.equal(
			(sentDraft?.responses as Record<string, unknown> | undefined)?.q2,
			"",
		);

		await assert.rejects(
			() =>
				diagnosticClient.saveDraft(
					ENROLLMENT_ID,
					{ currentIndex: 0, expectedVersion: 1 },
					{ baseUrl: BASE_URL },
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				getErrorStatus(err) === 409 &&
				isDiagnosticVersionConflictError(getErrorCode(err) ?? undefined),
		);
		assert.equal(
			isDiagnosticVersionConflictError("ATTEMPT_VERSION_CONFLICT"),
			true,
		);

		const review = await diagnosticClient.getReview(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(review.answeredCount, 1);
		assert.deepEqual(review.unansweredQuestionNumbers, [2]);
		assert.deepEqual(review.flaggedQuestionNumbers, [2]);

		const submitted = await diagnosticClient.submit(
			ENROLLMENT_ID,
			{
				responses: saved.responses,
				flaggedQuestionIds: ["q2"],
				confirmFinalSubmission: true,
			},
			{ baseUrl: BASE_URL },
		);
		assert.equal(submitted.analysisStatus, "processing");
		assert.equal(
			(submitPayloadSeen as Record<string, unknown> | null)
				?.confirmFinalSubmission,
			true,
		);
	});
});

describe("Task 09 — AI Analysis Polling, Retry & 3-Tab Diagnostic Results", () => {
	it("polls analysis-status, retries failed analysis, and maps report, skill-map & priorities", async () => {
		const reportPayload: BackendMappedDiagnosticReport = {
			id: REPORT_ID,
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			careerTrack: {
				id: TRACK_ID,
				name: "Backend Developer",
				title: "Backend Developer",
				slug: "backend-developer",
				icon: "server",
				packId: PACK_ID,
				packVersion: "1.0.0",
			},
			status: "initial_estimate",
			isInitialEstimate: true,
			generatorMode: "live_ai",
			disclaimer:
				"This diagnostic result is an initial baseline estimate, not a verified assessment.",
			answeredCount: 5,
			totalQuestions: 6,
			skippedQuestionNumbers: [6],
			overallScore: 72.5,
			summary: "Strong API fundamentals with room to grow in indexing.",
			completedAt: "2026-12-21T09:10:00.000Z",
			generatedAt: "2026-12-21T09:10:00.000Z",
			submittedAt: "2026-12-21T09:05:00.000Z",
			findings: {
				strengths: {
					kind: "strengths",
					label: "Your strengths",
					headline: "REST API design",
					detail: "Clear grasp of idempotency and status codes.",
					questionNumbers: [1, 2],
				},
				needsImprovement: {
					kind: "needs_improvement",
					label: "Needs improvement",
					headline: "Query optimization",
					detail: "Explain composite index selectivity more clearly.",
					questionNumbers: [3],
				},
				missingConcept: {
					kind: "missing_concept",
					label: "Missing concept",
					headline: "Transaction isolation levels",
					detail: "Did not mention phantom reads or MVCC.",
					questionNumbers: [4],
				},
				communication: {
					kind: "communication",
					label: "Communication",
					headline: "Structured explanations",
					detail: "Concise answers; add concrete trade-offs.",
					questionNumbers: [1, 2, 3],
				},
			},
			unassessedAreas: [
				{
					areaId: "security",
					areaTitle: "Security",
					questionNumbers: [6],
				},
			],
			unassessedReportNote:
				"Security was not assessed because question 6 was skipped.",
			unassessedRankingNote:
				"Security was left out of this ranking because question 6 was unanswered.",
			skills: [
				{
					skillNodeId: SKILL_NODE_ID,
					slug: "rest-apis",
					name: "REST APIs",
					areaId: "rest-apis",
					weight: 25,
					isMustHave: true,
					status: "proficient",
					seededScore: 82,
					answeredQuestions: 2,
					totalQuestions: 2,
					conceptNotes: ["Good HTTP semantics"],
				},
			],
			skillMapNodes: [
				{
					areaId: "rest-apis",
					skillNodeId: SKILL_NODE_ID,
					title: "REST APIs",
					icon: "globe",
					proficiency: "proficient",
					estimate: 82,
					questionNumbers: [1, 2],
					answeredQuestionNumbers: [1, 2],
					unassessedQuestionNumbers: [],
				},
			],
			priorities: [
				{
					id: "rec-3-1",
					rank: 1,
					skillNodeId: SKILL_NODE_ID,
					areaId: "databases",
					title: "PostgreSQL Indexing",
					whatToImprove: "Composite B-tree ordering and EXPLAIN ANALYZE.",
					whyItMatters: "Prevents full table scans in production APIs.",
					practiceNext: "Benchmark a query before and after adding an index.",
					questionNumbers: [3],
					isMustHave: true,
				},
			],
			skillGapReport: {
				strengths: ["REST API design"],
				weakConcepts: ["Query optimization"],
				missingKnowledge: ["Transaction isolation levels"],
				communicationNotes: ["Add concrete trade-offs."],
				recommendedPriorities: ["PostgreSQL Indexing"],
				skillSeedScores: { [SKILL_NODE_ID]: 82 },
			},
		};

		const skillMapPayload: BackendDiagnosticSkillMapResponse = {
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			careerTrack: {
				id: TRACK_ID,
				slug: "backend-developer",
				name: "Backend Developer",
				title: "Backend Developer",
				icon: "server",
				packId: PACK_ID,
				packVersion: "1.0.0",
			},
			isInitialEstimate: true,
			disclaimer:
				"This map is an initial estimate based on your Skill Test, not a professionally verified assessment.",
			verificationBoundary: {
				mentorStatus: "pending",
				isProfessionallyVerified: false,
				qualifyingProfessionalInterviews: 0,
			},
			summary: {
				overallMastery: 72.5,
				assessedAreasCount: 5,
				totalAreasCount: 6,
				unassessedAreasCount: 1,
			},
			skillMapNodes: reportPayload.skillMapNodes,
		};

		const prioritiesPayload: BackendDiagnosticPrioritiesResponse = {
			enrollmentId: ENROLLMENT_ID,
			attemptId: ATTEMPT_ID,
			reportId: REPORT_ID,
			careerTrack: {
				id: TRACK_ID,
				slug: "backend-developer",
				title: "Backend Developer",
				packVersion: "1.0.0",
			},
			generatedAt: "2026-12-21T09:10:00.000Z",
			priorities: reportPayload.priorities,
			unassessedAreas: reportPayload.unassessedAreas,
			unassessedRankingNote: reportPayload.unassessedRankingNote,
			returnToOverview: {
				stage: "diagnosed",
				enrollmentId: ENROLLMENT_ID,
			},
		};

		setHttpClientFetchForTests(async (input, init) => {
			const url = String(input);
			if (url.endsWith("/analysis-status")) {
				return jsonResponse({
					success: true,
					message: "Status fetched",
					data: {
						attemptId: ATTEMPT_ID,
						reportId: REPORT_ID,
						analysisStatus: "failed",
						analysisStage: "evaluating_responses",
						analysisAttempts: 1,
						answeredCount: 5,
						totalQuestions: 6,
						retryEligible: true,
						generatorMode: "live_ai",
						error: {
							code: "AI_PROVIDER_TIMEOUT",
							message: "Upstream AI model timed out.",
						},
						reportAvailable: false,
					},
				});
			}
			if (url.endsWith("/retry-analysis") && init?.method === "POST") {
				return jsonResponse({
					success: true,
					message: "Retried",
					data: {
						id: REPORT_ID,
						attemptId: ATTEMPT_ID,
						enrollmentId: ENROLLMENT_ID,
						analysisStatus: "completed",
						analysisStage: "completed",
						analysisAttempts: 2,
					},
				});
			}
			if (url.endsWith("/report")) {
				return jsonResponse({
					success: true,
					message: "Report fetched",
					data: reportPayload,
				});
			}
			if (url.endsWith("/skill-map")) {
				return jsonResponse({
					success: true,
					message: "Skill map fetched",
					data: skillMapPayload,
				});
			}
			if (url.endsWith("/priorities")) {
				return jsonResponse({
					success: true,
					message: "Priorities fetched",
					data: prioritiesPayload,
				});
			}
			return jsonResponse({ success: false, message: "Not found" }, 404);
		});

		assert.equal(resolveAnalysisStepIndex("answers_received", "processing"), 0);
		assert.equal(
			resolveAnalysisStepIndex("evaluating_responses", "processing"),
			1,
		);
		assert.equal(
			resolveAnalysisStepIndex("building_skill_map", "processing"),
			2,
		);
		assert.equal(resolveAnalysisStepIndex("completed", "completed"), 3);

		const status = await diagnosticClient.getAnalysisStatus(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(status.analysisStatus, "failed");
		assert.equal(status.retryEligible, true);

		const retried = await diagnosticClient.retryAnalysis(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(retried.analysisStatus, "completed");

		const report = await diagnosticClient.getReport(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(report.generator, "live_ai");
		assert.equal(report.findings.strengths.headline, "REST API design");
		assert.equal(report.unassessedAreas.length, 1);

		const skillMap = await diagnosticClient.getSkillMap(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(skillMap.skillMapNodes[0]?.icon, "globe");
		assert.equal(skillMap.verificationBoundary.isProfessionallyVerified, false);

		const priorities = await diagnosticClient.getPriorities(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(priorities.priorities[0]?.rank, 1);
		assert.equal(priorities.priorities[0]?.title, "PostgreSQL Indexing");
	});
});

describe("Task 10 — Subscription Plans, Eligibility & Active/Expired Status Views", () => {
	it("fetches GET /api/v1/payments/plans and GET /api/v1/payments/enrollments/:id/subscription with benefits & preservedOnExpiry", async () => {
		const backendSubscription: BackendEnrollmentSubscriptionStatus = {
			enrollmentId: ENROLLMENT_ID,
			careerTrack: {
				id: TRACK_ID,
				name: "Backend Developer",
				slug: "backend-developer",
				category: "Software Engineering",
			},
			batch: {
				id: "99999999-9999-4999-8999-999999999999",
				name: "Backend Batch 01",
				code: "BE-2026-B01",
				status: "active",
				startDate: "2026-09-01",
				endDate: "2026-12-01",
				capacity: 60,
				enrolledCount: 42,
				remainingCapacity: 18,
				joinedAt: "2026-09-01T10:00:00.000Z",
				cycleDurationDays: 90,
			},
			accessTier: "paid_pass",
			enrollmentStatus: "expired",
			subscriptionState: "expired_paid_pass",
			hasActivePaidPass: false,
			isPassExpired: true,
			passStartedAt: "2026-09-01T10:00:00.000Z",
			passExpiresAt: "2026-12-01T10:00:00.000Z",
			daysRemaining: 0,
			autoRenewal: false,
			canPurchaseNewPass: false,
			canRepurchasePass: true,
			professionalInterviewUsage: {
				completedInCurrentPass: 2,
				maxAllowedInPass: 13,
				remainingInPass: 11,
				maxPerWeek: 1,
				interviewDurationMinutes: 10,
				unusedWeeksCarryForward: false,
			},
			scorePreservation: {
				scoreDecaySuspended: true,
				scoreHistoryPreserved: true,
				achievementsPreserved: true,
				achievementsCount: 4,
				activeReadinessPassportsCount: 1,
				readinessPassportRetained: true,
				verifiedJobsUnlocked: true,
				verifiedJobsEverUnlocked: true,
				verifiedJobsRequiresActivePass: false,
				mockInterviewUnlocked: true,
				currentPreMentorScore: 54,
				currentMentorScore: 34,
				currentReadinessScore: 88,
			},
			preservedOnExpiry: {
				diagnosticResultsAvailable: true,
				scoreHistoryPreserved: true,
				validPassportsPreserved: true,
				verifiedJobsEligible: true,
			},
			activePlanOffer: {
				configId: "cfg-1",
				configVersion: 3,
				planName: "3-Month Pass",
				durationMonths: 3,
				durationDays: 90,
				pricePoisha: 299900,
				priceBdt: "2999.00",
				currency: "BDT",
				paymentGateway: "SSLCommerz",
				isIllustrative: false,
				isTestMode: true,
				benefits: [
					{ id: "sprint", label: "Personalized weekly Sprint" },
					{ id: "career_quest", label: "Career Quest & practice" },
					{ id: "pro_interviews", label: "Professional mock interviews" },
				],
				refundCutoffCompletedProInterviews: 3,
			},
			serviceConditions: ["One-time payment covering 3 calendar months."],
			refundPolicyDisclosure: "Eligible before 3 completed pro interviews.",
			refundEligibility: {
				paymentId: null,
				eligible: false,
				canRequestServiceFailureReview: false,
				completedProInterviewsInPass: 2,
				refundCutoffCompletedProInterviews: 3,
				reason: "Pass expired",
				existingRefundRequestStatus: null,
			},
			pendingPayment: null,
			latestCompletedPayment: null,
			latestPassPayment: null,
		};

		const seenUrls: string[] = [];
		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			seenUrls.push(url);
			if (url.includes("/api/v1/payments/plans")) {
				return jsonResponse({
					success: true,
					message: "Plan fetched",
					data: {
						...backendSubscription.activePlanOffer,
						careerTrackId: TRACK_ID,
						careerTrackSlug: "backend-developer",
						autoRenewal: false,
						maxProInterviewsTotal: 13,
						maxProInterviewsPerWeek: 1,
						interviewDurationMinutes: 10,
						serviceConditions: backendSubscription.serviceConditions,
						refundPolicyDisclosure: backendSubscription.refundPolicyDisclosure,
					},
				});
			}
			return jsonResponse({
				success: true,
				message: "Subscription fetched",
				data: backendSubscription,
			});
		});

		const plan = await paymentClient.getPassPlans("backend-developer", {
			baseUrl: BASE_URL,
		});
		assert.ok(seenUrls[0]?.includes("careerTrackSlug=backend-developer"));
		assert.equal(plan.benefits?.length, 3);
		assert.equal(plan.pricePoisha, 299900);

		const status = await paymentClient.getSubscriptionStatus(ENROLLMENT_ID, {
			baseUrl: BASE_URL,
		});
		assert.equal(
			seenUrls[1],
			`${BASE_URL}/api/v1/payments/enrollments/${ENROLLMENT_ID}/subscription`,
		);
		assert.equal(status.isPassExpired, true);
		assert.equal(status.canRepurchasePass, true);
		assert.equal(status.preservedOnExpiry?.validPassportsPreserved, true);
		assert.equal(resolvePassBenefits(plan, status).length, 3);

		const mappedEnrollment = {
			id: ENROLLMENT_ID,
			learnerId: USER_ID,
			careerTrackSlug: "backend-developer",
			accessTier: "paid_pass" as const,
			status: "expired" as const,
			enrolledAt: "2026-09-01T10:00:00.000Z",
			onboarding: {
				careerTrackSelectedAt: "2026-09-01T10:00:00.000Z",
				profileCompletedAt: "2026-09-01T10:05:00.000Z",
				cvUploadedAt: "2026-09-01T10:10:00.000Z",
			},
			intakeProfile: null,
			intakeDraft: null,
			cv: null,
			passStartedAt: "2026-09-01T10:00:00.000Z",
			passExpiresAt: "2026-12-01T10:00:00.000Z",
		};

		assert.equal(
			resolveSubscriptionDisplayMode({
				enrollment: mappedEnrollment,
				subscription: status,
				flowState: "idle",
				verifiedPayment: null,
				isRepurchasing: false,
			}),
			"expired_subscription",
		);
		assert.equal(
			evaluateCheckoutEligibility({
				enrollment: mappedEnrollment,
				subscription: { ...status, canRepurchasePass: false },
				flowState: "idle",
			}).eligible,
			false,
		);
		assert.equal(
			evaluateCheckoutEligibility({
				enrollment: mappedEnrollment,
				subscription: status,
				flowState: "idle",
			}).eligible,
			true,
		);
	});
});

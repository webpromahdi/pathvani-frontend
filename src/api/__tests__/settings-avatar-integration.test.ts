import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { httpSessionStore } from "@/api/auth-session-store";
import { userClient } from "@/api/clients/user.client";
import {
	type BackendAuthUser,
	mapBackendUserToAccount,
} from "@/api/contracts/auth";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import type { MentorProfileResponse } from "@/api/contracts/mentor";
import { ServiceError } from "@/api/errors";
import { setHttpClientFetchForTests } from "@/api/http-client";
import {
	authKeys,
	syncAuthenticatedUserCaches,
} from "@/features/auth/lib/session-cache";
import {
	clampAvatarCropOffset,
	computeSourceCropRect,
	computeZoomedCropOffset,
	MAX_AVATAR_FILE_SIZE_BYTES,
	validateAvatarFile,
} from "@/lib/avatar-validation";

const BASE_URL = "http://api.pathvani.test";

function makeBackendUser(
	overrides: Partial<BackendAuthUser> = {},
): BackendAuthUser {
	return {
		id: "user-mentor-1",
		fullName: "Rafiq Islam",
		avatarUrl: "https://res.cloudinary.com/demo/image/upload/v100/avatar.png",
		email: "rafiq@example.com",
		phone: "+8801712345678",
		authProvider: "credential",
		hasPassword: true,
		role: "mentor",
		status: "active",
		emailVerifiedAt: "2026-12-01T00:00:00.000Z",
		phoneVerifiedAt: null,
		mustChangePassword: false,
		recruiterCompanyId: null,
		...overrides,
	};
}

afterEach(() => {
	setHttpClientFetchForTests(null);
	httpSessionStore.clearSession();
});

describe("Avatar client validation and crop geometry", () => {
	it("accepts valid JPG, PNG, and WebP files up to 5 MB and rejects invalid files", () => {
		assert.deepEqual(
			validateAvatarFile({ name: "photo.jpg", type: "image/jpeg", size: 1024 }),
			{ valid: true, mimeType: "image/jpeg" },
		);
		assert.deepEqual(
			validateAvatarFile({ name: "photo.png", type: "image/png", size: 2048 }),
			{ valid: true, mimeType: "image/png" },
		);
		assert.deepEqual(
			validateAvatarFile({
				name: "photo.webp",
				type: "image/webp",
				size: MAX_AVATAR_FILE_SIZE_BYTES,
			}),
			{ valid: true, mimeType: "image/webp" },
		);

		const tooLarge = validateAvatarFile({
			name: "big.png",
			type: "image/png",
			size: MAX_AVATAR_FILE_SIZE_BYTES + 1,
		});
		assert.equal(tooLarge.valid, false);
		if (!tooLarge.valid) {
			assert.equal(tooLarge.code, "FILE_TOO_LARGE");
		}

		const wrongType = validateAvatarFile({
			name: "vector.svg",
			type: "image/svg+xml",
			size: 512,
		});
		assert.equal(wrongType.valid, false);
		if (!wrongType.valid) {
			assert.equal(wrongType.code, "UNSUPPORTED_FILE_TYPE");
		}

		const empty = validateAvatarFile({
			name: "empty.png",
			type: "image/png",
			size: 0,
		});
		assert.equal(empty.valid, false);
		if (!empty.valid) {
			assert.equal(empty.code, "EMPTY_FILE");
		}
	});

	it("clamps pan offsets and maps square crop rects accurately across aspect ratios and zoom levels", () => {
		// Landscape 1200x600 image inside 300x300 crop box -> baseScale = 0.5 -> rendered 600x300 -> maxOffsetX = 150, maxOffsetY = 0
		const clamped = clampAvatarCropOffset({
			imageWidth: 1200,
			imageHeight: 600,
			cropSize: 300,
			zoom: 1,
			offsetX: 999,
			offsetY: -50,
		});
		assert.deepEqual(clamped, { offsetX: 150, offsetY: 0 });

		// Center crop at zoom=1 of 1200x600 should extract centered 600x600 square (sx=300, sy=0)
		const centerRect = computeSourceCropRect({
			imageWidth: 1200,
			imageHeight: 600,
			cropSize: 300,
			zoom: 1,
			offsetX: 0,
			offsetY: 0,
		});
		assert.deepEqual(centerRect, { sx: 300, sy: 0, sw: 600, sh: 600 });

		// Zooming in 2x doubles scale -> sw/sh halve to 300x300 while keeping bounds valid
		const zoomed = computeZoomedCropOffset({
			imageWidth: 1200,
			imageHeight: 600,
			cropSize: 300,
			previousZoom: 1,
			nextZoom: 2,
			offsetX: 50,
			offsetY: 0,
		});
		assert.equal(zoomed.zoom, 2);
		assert.equal(zoomed.offsetX, 100);
		assert.equal(zoomed.offsetY, 0);
	});
});

describe("userClient avatar HTTP transport & cache synchronization", () => {
	it("uploads multipart field `avatar` via PUT /api/v1/users/me/avatar and maps avatarUrl", async () => {
		let capturedMethod = "";
		let capturedUrl = "";
		let capturedFieldName = "";

		setHttpClientFetchForTests(async (input, init) => {
			capturedUrl = String(input);
			capturedMethod = init?.method ?? "";
			const body = init?.body;
			assert.ok(body instanceof FormData);
			assert.ok(body.has("avatar"));
			capturedFieldName = "avatar";

			return new Response(
				JSON.stringify({
					success: true,
					message: "Profile photo updated successfully.",
					data: {
						user: makeBackendUser({
							avatarUrl:
								"https://res.cloudinary.com/demo/image/upload/v202/pathvani/avatars/new.png",
						}),
					},
				}),
				{ status: 200, headers: { "Content-Type": "application/json" } },
			);
		});

		const result = await userClient.uploadAvatar(
			new Blob(["fake-png"], { type: "image/png" }),
			"avatar.png",
			{ baseUrl: BASE_URL },
		);

		assert.equal(capturedMethod, "PUT");
		assert.equal(capturedUrl, `${BASE_URL}/api/v1/users/me/avatar`);
		assert.equal(capturedFieldName, "avatar");
		assert.equal(
			result.user.avatarUrl,
			"https://res.cloudinary.com/demo/image/upload/v202/pathvani/avatars/new.png",
		);
	});

	it("deletes avatar via DELETE /api/v1/users/me/avatar and returns null avatarUrl", async () => {
		setHttpClientFetchForTests(async (input, init) => {
			assert.equal(String(input), `${BASE_URL}/api/v1/users/me/avatar`);
			assert.equal(init?.method, "DELETE");
			return new Response(
				JSON.stringify({
					success: true,
					message: "Profile photo removed successfully.",
					data: {
						user: makeBackendUser({ avatarUrl: null }),
					},
				}),
				{ status: 200, headers: { "Content-Type": "application/json" } },
			);
		});

		const result = await userClient.deleteAvatar({ baseUrl: BASE_URL });
		assert.equal(result.user.avatarUrl, null);
	});

	it("surfaces ServiceError cleanly when avatar replacement fails", async () => {
		setHttpClientFetchForTests(async () => {
			return new Response(
				JSON.stringify({
					success: false,
					message: "Profile photo exceeds the maximum allowed size of 5 MB.",
					error: { code: "FILE_TOO_LARGE" },
				}),
				{ status: 413, headers: { "Content-Type": "application/json" } },
			);
		});

		await assert.rejects(
			() =>
				userClient.uploadAvatar(
					new Blob(["x"], { type: "image/png" }),
					"big.png",
					{ baseUrl: BASE_URL },
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				err.status === 413 &&
				err.code === "FILE_TOO_LARGE",
		);
	});

	it("immediately refreshes session, learner journey, and mentor profile drawer caches", () => {
		const queryClient = new QueryClient();
		const mentorUser = makeBackendUser({
			id: "mentor-42",
			role: "mentor",
			fullName: "Rafiq Islam",
			avatarUrl:
				"https://res.cloudinary.com/demo/image/upload/v300/mentor-new.png",
		});

		queryClient.setQueryData<MentorProfileResponse>(
			["mentor", "mentor-42", "profile"],
			{
				account: {
					id: "mentor-42",
					fullName: "Old Name",
					avatarUrl: null,
					email: "rafiq@example.com",
					phone: null,
					status: "active",
					emailVerified: true,
					phoneVerified: false,
					mustChangePassword: false,
					createdAt: "2026-01-01T00:00:00.000Z",
				},
				profile: {
					headline: null,
					bio: null,
					title: null,
					company: null,
					avatarUrl: null,
					credentials: null,
					focusCriteria: [],
					weeklyCapacity: 5,
					payoutMethod: null,
				},
				verification: {
					screeningStatus: "approved",
					isActive: true,
					approvedSpecializations: [],
				},
				calibration: {
					status: "calibrated",
					isCalibrationActive: true,
					calibratedAt: null,
					calibrationExpiresAt: null,
					recalibrationRequired: false,
					canSubmitQualifyingScorecards: true,
					passportApprovalReady: true,
				},
				notificationPreferences: {},
			},
		);

		syncAuthenticatedUserCaches(queryClient, mentorUser);

		const session = queryClient.getQueryData<{
			user: { avatarUrl: string | null };
		}>(authKeys.session());
		assert.equal(session?.user.avatarUrl, mentorUser.avatarUrl);
		assert.equal(
			httpSessionStore.getSession()?.user.avatarUrl,
			mentorUser.avatarUrl,
		);

		const cachedMentor = queryClient.getQueryData<MentorProfileResponse>([
			"mentor",
			"mentor-42",
			"profile",
		]);
		assert.equal(cachedMentor?.account.avatarUrl, mentorUser.avatarUrl);
		assert.equal(cachedMentor?.profile.avatarUrl, mentorUser.avatarUrl);
		assert.equal(cachedMentor?.account.fullName, "Rafiq Islam");

		// Learner cache sync + initials fallback when avatar removed
		const learnerQueryClient = new QueryClient();
		const learnerUser = makeBackendUser({
			id: "learner-99",
			role: "learner",
			fullName: "Nadia Rahman",
			avatarUrl: null,
			authProvider: "google",
			hasPassword: false,
		});
		learnerQueryClient.setQueryData<Partial<LearnerJourney>>(
			["learner", "learner-99", "journey"],
			{
				learner: {
					id: "learner-99",
					fullName: "Old Learner",
					avatarUrl: "https://res.cloudinary.com/demo/old.png",
					email: "nadia@example.com",
					emailVerified: true,
					provider: "google",
					personal: {},
				},
			},
		);

		syncAuthenticatedUserCaches(learnerQueryClient, learnerUser);
		const cachedLearner = learnerQueryClient.getQueryData<
			Partial<LearnerJourney>
		>(["learner", "learner-99", "journey"]);
		assert.equal(cachedLearner?.learner?.avatarUrl, null);
		assert.equal(cachedLearner?.learner?.fullName, "Nadia Rahman");

		const mappedGoogle = mapBackendUserToAccount(learnerUser);
		assert.equal(mappedGoogle.provider, "google");
		assert.equal(mappedGoogle.hasPassword, false);
		assert.equal(mappedGoogle.avatarUrl, null);
	});
});

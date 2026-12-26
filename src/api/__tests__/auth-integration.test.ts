import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { httpSessionStore } from "@/api/auth-session-store";
import {
	type BackendAuthUser,
	createSessionFromBackendUser,
	mapBackendUserToAccount,
} from "@/api/contracts/auth";
import {
	getErrorCode,
	getErrorMessage,
	getErrorStatus,
	getFieldErrors,
	ServiceError,
} from "@/api/errors";
import {
	httpRequest,
	httpRequestWithMeta,
	registerSessionExpiredHandler,
	setHttpClientFetchForTests,
	unwrapEnvelope,
} from "@/api/http-client";
import { resolveApiMode } from "@/config/env";
import {
	buildLoginRedirectPath,
	getPostAuthDestination,
	getSafeRedirect,
	isAuthPath,
	isDevPath,
	isProtectedPath,
	resolveAuthRedirect,
} from "@/config/routes";
import {
	getFieldDisplayError,
	getFirstValidationError,
} from "@/features/auth/lib/form-errors";
import {
	acceptInviteSchema,
	createChangePasswordSchema,
	forgotPasswordSchema,
	loginSchema,
	otpSchema,
	registerSchema,
	resetPasswordSchema,
} from "@/features/auth/schemas";
import { getMissingPasswordMessage } from "@/lib/validation";
import {
	ACCESS_TOKEN_COOKIE_NAME,
	buildAuthCookieHeader,
	hasOptimisticAuthCookie,
	REFRESH_TOKEN_COOKIE_NAME,
	verifyServerAuthWithDeps,
} from "@/server/auth-core";
import {
	getPublicDemoAccounts,
	isDemoAccountsFeatureEnabled,
	resolveDemoAccountCredentials,
} from "@/server/demo-accounts";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

const sampleBackendUser: BackendAuthUser = {
	id: "550e8400-e29b-41d4-a716-446655440000",
	fullName: "Mahdi Al Hasan",
	email: "mahdi@pathvani.test",
	phone: "+8801712345678",
	authProvider: "credential",
	role: "learner",
	status: "active",
	emailVerifiedAt: "2026-01-01T00:00:00.000Z",
	phoneVerifiedAt: null,
	mustChangePassword: false,
	recruiterCompanyId: null,
	createdAt: "2026-01-01T00:00:00.000Z",
	updatedAt: "2026-01-01T00:00:00.000Z",
};

afterEach(() => {
	setHttpClientFetchForTests(null);
	httpSessionStore.resetForTests();
});

describe("Phase 01 — Auth Environment & Demo Accounts Security", () => {
	it("resolves non-auth API mode cleanly while restricting Demo Accounts to opted-in local dev", () => {
		assert.equal(resolveApiMode("mock"), "mock");
		assert.equal(resolveApiMode("http"), "http");
		assert.equal(resolveApiMode(undefined), "http");

		// Production ALWAYS disables Demo Accounts even if ENABLE_DEMO_ACCOUNTS=true
		const prodEnv = {
			NODE_ENV: "production",
			ENABLE_DEMO_ACCOUNTS: "true",
			DEMO_ADMIN_PASSWORD: "secret",
			DEMO_LEARNER_PASSWORD: "secret",
			DEMO_MENTOR_PASSWORD: "secret",
			DEMO_RECRUITER_PASSWORD: "secret",
		};
		assert.equal(isDemoAccountsFeatureEnabled(prodEnv), false);
		assert.deepEqual(getPublicDemoAccounts(prodEnv), []);
		assert.equal(
			resolveDemoAccountCredentials("learner@pathvani.local", prodEnv),
			null,
		);

		// Disabled in development unless explicitly opted in
		assert.equal(
			isDemoAccountsFeatureEnabled({
				NODE_ENV: "development",
				ENABLE_DEMO_ACCOUNTS: "false",
			}),
			false,
		);

		// Enabled in development returns only configured accounts without exposing passwords
		const devEnv = {
			NODE_ENV: "development",
			ENABLE_DEMO_ACCOUNTS: "true",
			DEMO_ADMIN_PASSWORD: "a",
			DEMO_LEARNER_PASSWORD: "b",
			DEMO_MENTOR_PASSWORD: "c",
			DEMO_RECRUITER_PASSWORD: "d",
		};
		const publicAccounts = getPublicDemoAccounts(devEnv);
		assert.equal(publicAccounts.length, 4);
		assert.equal(
			publicAccounts.every((acc) => !("password" in acc)),
			true,
		);
		assert.deepEqual(
			publicAccounts.map((acc) => acc.email),
			[
				"learner@pathvani.local",
				"mentor@pathvani.local",
				"admin@pathvani.local",
				"recruiter@pathvani-partner.local",
			],
		);
		const resolved = resolveDemoAccountCredentials(
			"recruiter@pathvani-partner.local",
			devEnv,
		);
		assert.equal(resolved?.role, "recruiter");
		assert.equal(resolved?.password, "d");
	});

	it("maps backend SafeAuthUser DTO accurately without losing provider or role metadata", () => {
		const credentialAccount = mapBackendUserToAccount(sampleBackendUser);
		assert.equal(credentialAccount.provider, "password");
		assert.equal(credentialAccount.authProvider, "credential");
		assert.equal(credentialAccount.email, "mahdi@pathvani.test");
		assert.equal(credentialAccount.phone, "+8801712345678");
		assert.equal(credentialAccount.mustChangePassword, false);

		const googleAccount = mapBackendUserToAccount({
			...sampleBackendUser,
			authProvider: "google",
			role: "mentor",
			mustChangePassword: true,
		});
		assert.equal(googleAccount.provider, "google");
		assert.equal(googleAccount.authProvider, "google");
		assert.equal(googleAccount.role, "mentor");
		assert.equal(googleAccount.mustChangePassword, true);
	});

	it("keeps HTTP session store strictly in memory and supports subscriber notifications", () => {
		let notifications = 0;
		const unsub = httpSessionStore.subscribe(() => {
			notifications += 1;
		});

		const session = createSessionFromBackendUser(sampleBackendUser);
		httpSessionStore.setSession(session);
		assert.equal(httpSessionStore.getSession()?.user.id, sampleBackendUser.id);
		assert.equal(notifications, 1);

		httpSessionStore.clearSession();
		assert.equal(httpSessionStore.getSession(), null);
		assert.equal(notifications, 2);
		unsub();
	});
});

describe("Phase 01 — HTTP Transport, Error Details & Refresh Deduplication", () => {
	it("preserves backend 422 VALIDATION_ERROR details and HTTP status in ServiceError", async () => {
		setHttpClientFetchForTests(async () =>
			jsonResponse(
				{
					success: false,
					message: "Validation failed",
					error: {
						code: "VALIDATION_ERROR",
						details: [
							{
								path: "email",
								message: "Please provide a valid email address",
							},
							{
								path: "password",
								message: "Password must be at least 8 characters long",
							},
						],
					},
				},
				422,
			),
		);

		await assert.rejects(
			() =>
				httpRequest("/api/v1/auth/register", {
					method: "POST",
					body: { email: "bad" },
					baseUrl: "http://localhost:5000",
				}),
			(err: unknown) => {
				assert.ok(err instanceof ServiceError);
				assert.equal(getErrorCode(err), "VALIDATION_ERROR");
				assert.equal(getErrorStatus(err), 422);
				assert.equal(getErrorMessage(err), "Validation failed");
				assert.deepEqual(getFieldErrors(err), {
					email: "Please provide a valid email address",
					password: "Password must be at least 8 characters long",
				});
				return true;
			},
		);

		await assert.rejects(
			() =>
				unwrapEnvelope(
					Promise.resolve({
						success: false,
						message: "Validation failed",
						error: {
							code: "CURRENT_PASSWORD_REQUIRED",
							details: [
								{
									path: "currentPassword",
									message: "Current password is required",
								},
							],
						},
					}),
				),
			(err: unknown) => {
				assert.equal(getErrorCode(err), "CURRENT_PASSWORD_REQUIRED");
				assert.equal(
					getFieldErrors(err).currentPassword,
					"Current password is required",
				);
				return true;
			},
		);
	});

	it("handles success envelopes without a data property (logout, reset-password, change-password)", async () => {
		setHttpClientFetchForTests(async () =>
			jsonResponse(
				{
					success: true,
					message: "Logged out successfully.",
				},
				200,
			),
		);

		const envelope = await httpRequestWithMeta<undefined>(
			"/api/v1/auth/logout",
			{
				method: "POST",
				baseUrl: "http://localhost:5000",
			},
		);
		assert.equal(envelope.message, "Logged out successfully.");
		assert.equal(envelope.data, undefined);
	});

	it("deduplicates concurrent 401 refresh calls into a single refresh-token request and retries all callers", async () => {
		let refreshCalls = 0;
		let refreshed = false;
		const meCallsPerCaller: Record<string, number> = {};

		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			if (url.endsWith("/api/v1/auth/refresh-token")) {
				refreshCalls += 1;
				await new Promise((resolve) => setTimeout(resolve, 25));
				refreshed = true;
				return jsonResponse({
					success: true,
					message: "Token refreshed successfully.",
					data: { accessToken: "rotated-access-token" },
				});
			}

			meCallsPerCaller[url] = (meCallsPerCaller[url] ?? 0) + 1;
			if (!refreshed) {
				return jsonResponse(
					{
						success: false,
						message: "Your session has expired.",
						error: { code: "TOKEN_EXPIRED" },
					},
					401,
				);
			}

			return jsonResponse({
				success: true,
				message: "OK",
				data: { endpoint: url },
			});
		});

		const [r1, r2, r3] = await Promise.all([
			httpRequest<{ endpoint: string }>("/api/v1/auth/me", {
				baseUrl: "http://localhost:5000",
			}),
			httpRequest<{ endpoint: string }>("/api/v1/enrollments", {
				baseUrl: "http://localhost:5000",
			}),
			httpRequest<{ endpoint: string }>("/api/v1/sprints/current", {
				baseUrl: "http://localhost:5000",
			}),
		]);

		assert.equal(
			refreshCalls,
			1,
			"Must issue exactly one refresh-token request",
		);
		assert.equal(r1.endpoint, "http://localhost:5000/api/v1/auth/me");
		assert.equal(r2.endpoint, "http://localhost:5000/api/v1/enrollments");
		assert.equal(r3.endpoint, "http://localhost:5000/api/v1/sprints/current");
	});

	it("never triggers token refresh on credential errors (INVALID_CREDENTIALS, INVALID_CURRENT_PASSWORD)", async () => {
		let refreshCalls = 0;

		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			if (url.endsWith("/api/v1/auth/refresh-token")) {
				refreshCalls += 1;
				return jsonResponse({ success: true, message: "ok", data: {} });
			}
			if (url.endsWith("/api/v1/auth/change-password")) {
				return jsonResponse(
					{
						success: false,
						message: "Current password is incorrect.",
						error: { code: "INVALID_CURRENT_PASSWORD" },
					},
					401,
				);
			}
			return jsonResponse(
				{
					success: false,
					message: "Invalid email or password.",
					error: { code: "INVALID_CREDENTIALS" },
				},
				401,
			);
		});

		await assert.rejects(
			() =>
				httpRequest("/api/v1/auth/login", {
					method: "POST",
					body: { email: "a@b.com", password: "wrong" },
					baseUrl: "http://localhost:5000",
				}),
			(err: unknown) => getErrorCode(err) === "INVALID_CREDENTIALS",
		);

		await assert.rejects(
			() =>
				httpRequest("/api/v1/auth/change-password", {
					method: "POST",
					body: { currentPassword: "wrong", newPassword: "NewPassword@123" },
					baseUrl: "http://localhost:5000",
				}),
			(err: unknown) => getErrorCode(err) === "INVALID_CURRENT_PASSWORD",
		);

		assert.equal(refreshCalls, 0);
	});

	it("invokes session-expired handler on REFRESH_TOKEN_REUSE_DETECTED without looping", async () => {
		let expiredEvents = 0;
		let refreshCalls = 0;
		const unsub = registerSessionExpiredHandler(() => {
			expiredEvents += 1;
		});

		setHttpClientFetchForTests(async (input) => {
			const url = String(input);
			if (url.endsWith("/api/v1/auth/refresh-token")) {
				refreshCalls += 1;
				return jsonResponse(
					{
						success: false,
						message: "Security alert: refresh token reuse detected.",
						error: { code: "REFRESH_TOKEN_REUSE_DETECTED" },
					},
					401,
				);
			}
			return jsonResponse(
				{
					success: false,
					message: "Expired",
					error: { code: "TOKEN_EXPIRED" },
				},
				401,
			);
		});

		await assert.rejects(
			() =>
				httpRequest("/api/v1/auth/me", {
					baseUrl: "http://localhost:5000",
				}),
			(err: unknown) => getErrorCode(err) === "REFRESH_TOKEN_REUSE_DETECTED",
		);

		assert.equal(refreshCalls, 1);
		assert.equal(expiredEvents, 1);
		unsub();
	});
});

describe("Phase 01 — Proxy Route Safety & Server DAL Verification", () => {
	it("enforces safe redirects and classifies protected, dev, and auth routes accurately", () => {
		assert.equal(
			getSafeRedirect("/learner/sprint?week=2"),
			"/learner/sprint?week=2",
		);
		assert.equal(getSafeRedirect("//evil.com/phish"), null);
		assert.equal(getSafeRedirect("https://evil.com"), null);
		assert.equal(getSafeRedirect("/\\evil.com"), null);
		assert.equal(getSafeRedirect("/learner\r\nSet-Cookie: a=b"), null);

		assert.equal(
			buildLoginRedirectPath("/learner/settings?tab=security"),
			"/login?redirect=%2Flearner%2Fsettings%3Ftab%3Dsecurity",
		);
		assert.equal(buildLoginRedirectPath("/login"), "/login");
		assert.equal(
			buildLoginRedirectPath("/auth/google/callback?status=success"),
			"/login",
		);

		assert.equal(isProtectedPath("/learner"), true);
		assert.equal(isProtectedPath("/learner/settings"), true);
		assert.equal(isProtectedPath("/change-password"), true);
		assert.equal(isProtectedPath("/pricing"), false);
		assert.equal(isDevPath("/dev/scenarios"), true);
		assert.equal(isAuthPath("/auth/google/callback"), true);

		const learner = mapBackendUserToAccount(sampleBackendUser);
		assert.equal(getPostAuthDestination(learner), "/learner");
		assert.equal(
			resolveAuthRedirect(learner, "/learner/sprint"),
			"/learner/sprint",
		);
		assert.equal(resolveAuthRedirect(learner, "/login"), "/learner");

		const tempMentor = mapBackendUserToAccount({
			...sampleBackendUser,
			role: "mentor",
			mustChangePassword: true,
		});
		assert.equal(
			resolveAuthRedirect(tempMentor, "/mentor"),
			"/change-password",
		);
	});

	it("checks optimistic cookies and verifies sessions authoritatively without server-side refresh rotation", async () => {
		const mapLookup = (entries: Record<string, string>) => ({
			get: (name: string) =>
				name in entries ? { value: entries[name] as string } : undefined,
		});

		assert.equal(hasOptimisticAuthCookie(mapLookup({})), false);
		assert.equal(
			hasOptimisticAuthCookie(mapLookup({ [ACCESS_TOKEN_COOKIE_NAME]: "jwt" })),
			true,
		);
		assert.equal(
			hasOptimisticAuthCookie(
				mapLookup({ [REFRESH_TOKEN_COOKIE_NAME]: "refresh" }),
			),
			true,
		);
		assert.equal(
			buildAuthCookieHeader({ accessToken: "a", refreshToken: "r" }),
			"accessToken=a; refreshToken=r",
		);

		// Case 1: No cookies -> unauthenticated without network call
		let fetchCalls = 0;
		const noCookieResult = await verifyServerAuthWithDeps({
			apiBaseUrl: "http://localhost:5000",
			cookies: {
				accessToken: null,
				refreshToken: null,
				hasAnyAuthCookie: false,
				cookieHeader: null,
			},
			fetchImpl: async () => {
				fetchCalls += 1;
				return jsonResponse({});
			},
		});
		assert.equal(noCookieResult.status, "unauthenticated");
		assert.equal(fetchCalls, 0);

		// Case 2: Only refreshToken present (expired 15m accessToken evicted) -> needs_refresh (no server rotation!)
		const refreshOnlyResult = await verifyServerAuthWithDeps({
			apiBaseUrl: "http://localhost:5000",
			cookies: {
				accessToken: null,
				refreshToken: "valid-refresh-jwt",
				hasAnyAuthCookie: true,
				cookieHeader: "refreshToken=valid-refresh-jwt",
			},
			fetchImpl: async () => {
				fetchCalls += 1;
				return jsonResponse({});
			},
		});
		assert.equal(refreshOnlyResult.status, "needs_refresh");
		assert.equal(fetchCalls, 0);

		// Case 3: Valid accessToken -> authenticated session
		const authedResult = await verifyServerAuthWithDeps({
			apiBaseUrl: "http://localhost:5000",
			cookies: {
				accessToken: "valid-access-jwt",
				refreshToken: "valid-refresh-jwt",
				hasAnyAuthCookie: true,
				cookieHeader:
					"accessToken=valid-access-jwt; refreshToken=valid-refresh-jwt",
			},
			fetchImpl: async () =>
				jsonResponse({
					success: true,
					message: "User profile fetched successfully.",
					data: { user: sampleBackendUser },
				}),
		});
		assert.equal(authedResult.status, "authenticated");
		assert.equal(authedResult.session.user.id, sampleBackendUser.id);
		assert.equal(authedResult.session.user.role, "learner");

		// Case 4: Expired accessToken + refreshToken present -> needs_refresh
		const expiredAccessResult = await verifyServerAuthWithDeps({
			apiBaseUrl: "http://localhost:5000",
			cookies: {
				accessToken: "expired-access-jwt",
				refreshToken: "valid-refresh-jwt",
				hasAnyAuthCookie: true,
				cookieHeader:
					"accessToken=expired-access-jwt; refreshToken=valid-refresh-jwt",
			},
			fetchImpl: async () =>
				jsonResponse(
					{
						success: false,
						message: "Expired",
						error: { code: "TOKEN_EXPIRED" },
					},
					401,
				),
		});
		assert.equal(expiredAccessResult.status, "needs_refresh");

		// Case 5: Suspended account (403) -> unauthenticated even with refreshToken
		const suspendedResult = await verifyServerAuthWithDeps({
			apiBaseUrl: "http://localhost:5000",
			cookies: {
				accessToken: "valid-access-jwt",
				refreshToken: "valid-refresh-jwt",
				hasAnyAuthCookie: true,
				cookieHeader:
					"accessToken=valid-access-jwt; refreshToken=valid-refresh-jwt",
			},
			fetchImpl: async () =>
				jsonResponse(
					{
						success: false,
						message: "Account suspended",
						error: { code: "ACCOUNT_SUSPENDED" },
					},
					403,
				),
		});
		assert.equal(suspendedResult.status, "unauthenticated");
	});
});

describe("Phase 01 — TanStack Form Zod Schemas & Error Extraction", () => {
	it("validates all auth schemas according to backend constraints", () => {
		assert.equal(
			loginSchema.safeParse({ email: "user@example.com", password: "secret" })
				.success,
			true,
		);
		assert.equal(
			registerSchema.safeParse({
				fullName: "Mahdi Al Hasan",
				email: "mahdi@example.com",
				phone: "",
				password: "Password@123",
				confirmPassword: "Password@123",
				acceptTerms: true,
			}).success,
			true,
		);
		assert.equal(
			registerSchema.safeParse({
				fullName: "Mahdi Al Hasan",
				email: "mahdi@example.com",
				phone: "+880 1712-345678",
				password: "Password@123",
				confirmPassword: "Password@123",
				acceptTerms: true,
			}).success,
			true,
		);
		assert.equal(
			registerSchema.safeParse({
				fullName: "Mahdi Al Hasan",
				email: "mahdi@example.com",
				phone: "abc",
				password: "Password@123",
				confirmPassword: "Password@123",
				acceptTerms: true,
			}).success,
			false,
		);
		assert.equal(otpSchema.safeParse({ code: "123456" }).success, true);
		assert.equal(otpSchema.safeParse({ code: "12345" }).success, false);
		assert.equal(
			forgotPasswordSchema.safeParse({ email: "user@example.com" }).success,
			true,
		);
		assert.equal(
			resetPasswordSchema.safeParse({
				email: "user@example.com",
				otp: "654321",
				password: "NewPassword@123",
				confirmPassword: "NewPassword@123",
			}).success,
			true,
		);

		// Voluntary change password requires currentPassword; mandatory temp password allows empty
		assert.equal(
			createChangePasswordSchema(true).safeParse({
				currentPassword: "",
				password: "Updated@123",
				confirmPassword: "Updated@123",
			}).success,
			false,
		);
		assert.equal(
			createChangePasswordSchema(false).safeParse({
				currentPassword: "",
				password: "Updated@123",
				confirmPassword: "Updated@123",
			}).success,
			true,
		);

		// Change password rejects reusing the exact same password
		const samePassResult = createChangePasswordSchema(true).safeParse({
			currentPassword: "Updated@123",
			password: "Updated@123",
			confirmPassword: "Updated@123",
		});
		assert.equal(samePassResult.success, false);
		if (!samePassResult.success) {
			assert.equal(
				samePassResult.error.issues[0]?.message,
				"New password must be different from your current password.",
			);
		}

		// Password validation explains specifically which rules are missing
		assert.equal(
			getMissingPasswordMessage("1234"),
			"Password must include at least 8 characters, an uppercase letter (A-Z), a lowercase letter (a-z), and a special character (e.g. !@#$%).",
		);
		assert.equal(
			getMissingPasswordMessage("Password1"),
			"Password must include a special character (e.g. !@#$%).",
		);
		const weakReg = registerSchema.safeParse({
			fullName: "Mahdi Al Hasan",
			email: "mahdi@example.com",
			phone: "",
			password: "password1!",
			confirmPassword: "password1!",
			acceptTerms: true,
		});
		assert.equal(weakReg.success, false);
		if (!weakReg.success) {
			assert.equal(
				weakReg.error.issues[0]?.message,
				"Password must include an uppercase letter (A-Z).",
			);
		}

		// Backend accept-invite requires email, 16+ char inviteToken, and strong matching password
		assert.equal(
			acceptInviteSchema.safeParse({
				email: "mentor@example.com",
				inviteToken: "0123456789abcdef0123456789abcdef",
				password: "MentorPass@123",
				confirmPassword: "MentorPass@123",
			}).success,
			true,
		);
		assert.equal(
			acceptInviteSchema.safeParse({
				email: "mentor@example.com",
				inviteToken: "short",
				password: "MentorPass@123",
				confirmPassword: "MentorPass@123",
			}).success,
			false,
		);
	});

	it("extracts readable messages from Zod Standard Schema errors and server field details", () => {
		assert.equal(
			getFirstValidationError([{ message: "Enter a valid email address." }]),
			"Enter a valid email address.",
		);
		assert.equal(
			getFirstValidationError(["Plain string error"]),
			"Plain string error",
		);
		assert.equal(
			getFieldDisplayError(
				{
					isTouched: false,
					isValid: false,
					errors: [{ message: "Required" }],
				},
				0,
				"Email already registered.",
			),
			"Email already registered.",
		);
		assert.equal(
			getFieldDisplayError(
				{
					isTouched: true,
					isValid: false,
					errors: [{ message: "Enter your email address." }],
				},
				1,
				"Server error",
			),
			"Enter your email address.",
		);
	});
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { httpSessionStore } from "@/api/auth-session-store";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import { formatPaymentMethodDisplay } from "@/features/learner/subscription/lib/payment-labels";
import {
	evaluateCheckoutEligibility,
	resolveCheckoutPaymentState,
	resolveSubscriptionDisplayMode,
} from "@/features/learner/subscription/lib/subscription-selectors";
import { checkoutTermsSchema } from "@/features/learner/subscription/schemas";
import {
	addCalendarMonths,
	addCalendarMonthsInDhaka,
	computeRemainingDaysInDhaka,
	formatDhakaDateDayMonthYear,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { subscriptionPlanConfig } from "@/mocks/config/policy-defaults";
import { devScenarioService } from "@/mocks/handlers/learner/dev-scenario.handler";
import { learnerService } from "@/mocks/handlers/learner/journey.handler";
import {
	buildEnrollmentSubscriptionStatus,
	paymentService,
} from "@/mocks/handlers/learner/payment.handler";
import { ServiceError, unwrap } from "@/mocks/runtime";
import { batchStore } from "@/mocks/stores/batch-store";
import { learnerStore } from "@/mocks/stores/learner-store";

function signInLearner(id: string, email: string) {
	httpSessionStore.setSession({
		user: {
			id,
			fullName: "Pathvani Tester Learner",
			email,
			role: "learner",
			status: "active",
			provider: "password",
			authProvider: "credential",
			mustChangePassword: false,
			onboardingComplete: true,
		},
		issuedAt: new Date().toISOString(),
	});
}

describe("SSLCommerz 3-Month Pass — Date Math, Configurable Pricing & Channel Formatting", () => {
	it("computes 3-calendar-month expiry, Asia/Dhaka date formatting, and remaining days dynamically", () => {
		assert.equal(addCalendarMonths("2026-12-20", 3), "2027-03-20");
		assert.equal(addCalendarMonths("2026-11-30", 3), "2027-02-28");

		const activatedIso = "2026-12-20T14:00:00.000Z"; // 20:00 Asia/Dhaka
		const expiresIso = addCalendarMonthsInDhaka(activatedIso, 3);
		assert.equal(toDhakaDateString(activatedIso), "2026-12-20");
		assert.equal(toDhakaDateString(expiresIso), "2027-03-20");
		assert.equal(formatDhakaDateDayMonthYear(activatedIso), "20 Dec 2026");
		assert.equal(formatDhakaDateDayMonthYear(expiresIso), "20 Mar 2027");

		// Remaining days computed dynamically in Asia/Dhaka
		assert.equal(
			computeRemainingDaysInDhaka(expiresIso, new Date("2026-12-20T14:00:00Z")),
			90,
		);
		assert.equal(
			computeRemainingDaysInDhaka(expiresIso, new Date("2027-01-07T14:00:00Z")),
			72,
		);
		assert.equal(
			computeRemainingDaysInDhaka(expiresIso, new Date("2027-03-20T14:00:01Z")),
			0,
		);
	});

	it("uses configurable BDT 1,499 mock price and supports any returned SSLCommerz channel with provider fallback", async () => {
		const plan = await unwrap(paymentService.getPassPlans("backend-developer"));
		assert.equal(plan.pricePoisha, subscriptionPlanConfig.pricePoisha);
		assert.equal(plan.pricePoisha, 149900);
		assert.equal(plan.priceBdt, "1499.00");
		assert.equal(plan.currency, "BDT");
		assert.equal(plan.paymentGateway, "SSLCommerz");
		assert.equal(plan.autoRenewal, false);

		assert.equal(
			formatPaymentMethodDisplay({
				paymentGateway: "SSLCommerz",
				paymentMethod: "bKash",
				provider: "bkash",
			}),
			"bKash via SSLCommerz",
		);
		assert.equal(
			formatPaymentMethodDisplay({
				paymentGateway: "SSLCommerz",
				paymentMethod: "Nagad",
				provider: "nagad",
			}),
			"Nagad via SSLCommerz",
		);
		assert.equal(
			formatPaymentMethodDisplay({
				paymentGateway: "SSLCommerz",
				paymentMethod: "Visa",
				provider: "card",
			}),
			"Visa via SSLCommerz",
		);
		// Fallback to SSLCommerz when channel is unavailable (never defaults to bKash)
		assert.equal(
			formatPaymentMethodDisplay({
				paymentGateway: "SSLCommerz",
				paymentMethod: null,
				provider: "sslcommerz",
			}),
			"SSLCommerz",
		);
	});
});

describe("SSLCommerz 3-Month Pass — Terms, Duplicate Guard & Unverified Return Security", () => {
	it("enforces Terms & Conditions acceptance in schema and payment service", async () => {
		const unchecked = checkoutTermsSchema.safeParse({
			acknowledgedTerms: false,
		});
		assert.equal(unchecked.success, false);
		const checked = checkoutTermsSchema.safeParse({
			acknowledgedTerms: true,
		});
		assert.equal(checked.success, true);

		signInLearner("usr_sslc_terms", "terms@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);
		const record = learnerStore.read("usr_sslc_terms");
		const enrollment = record.enrollment;
		assert.ok(enrollment);

		await assert.rejects(
			() =>
				unwrap(
					paymentService.initiatePassCheckout({
						enrollmentId: enrollment.id,
						acknowledgedTerms: false as unknown as true,
					}),
				),
			(err: unknown) =>
				err instanceof ServiceError && err.code === "TERMS_NOT_ACKNOWLEDGED",
		);

		const after = learnerStore.read("usr_sslc_terms");
		assert.equal(after.payments.length, 0);
		assert.equal(after.enrollment?.accessTier, "free");
	});

	it("prevents duplicate payment attempts and blocks checkout while an unresolved transaction is pending", async () => {
		signInLearner("usr_sslc_dup", "dup@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);
		const enrollment = learnerStore.read("usr_sslc_dup").enrollment;
		assert.ok(enrollment);

		const first = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: enrollment.id,
				acknowledgedTerms: true,
				idempotencyKey: "key_attempt_1",
			}),
		);
		assert.equal(first.payment.status, "pending");
		assert.equal(first.payment.paymentMethod, null);
		assert.equal(first.checkout.reusedExistingPending, false);

		// Same idempotency key reuses existing pending transaction safely
		const replay = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: enrollment.id,
				acknowledgedTerms: true,
				idempotencyKey: "key_attempt_1",
			}),
		);
		assert.equal(replay.payment.id, first.payment.id);
		assert.equal(replay.checkout.reusedExistingPending, true);

		// A distinct attempt while original transaction is unresolved MUST be rejected
		await assert.rejects(
			() =>
				unwrap(
					paymentService.initiatePassCheckout({
						enrollmentId: enrollment.id,
						acknowledgedTerms: true,
						idempotencyKey: "key_attempt_2",
					}),
				),
			(err: unknown) =>
				err instanceof ServiceError && err.code === "PENDING_PAYMENT_EXISTS",
		);

		const stored = learnerStore.read("usr_sslc_dup");
		assert.equal(stored.payments.length, 1);

		const sub = buildEnrollmentSubscriptionStatus(stored);
		assert.ok(sub);
		const eligibility = evaluateCheckoutEligibility({
			enrollment: stored.enrollment,
			subscription: sub,
			flowState: "idle",
		});
		assert.equal(eligibility.eligible, false);
	});

	it("rejects unverified payment returns and never activates paid access without matching verification", async () => {
		signInLearner("usr_sslc_unverified", "unverified@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);
		const enrollment = learnerStore.read("usr_sslc_unverified").enrollment;
		assert.ok(enrollment);

		const initiated = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: enrollment.id,
				acknowledgedTerms: true,
			}),
		);

		// Simulated gateway handoff alone MUST NOT activate the pass
		const handoff = await unwrap(
			paymentService.simulateGatewayHandoff(initiated.payment.id),
		);
		assert.equal(handoff.outcome, "completed");
		assert.equal(
			learnerStore.read("usr_sslc_unverified").enrollment?.accessTier,
			"free",
		);

		// Missing validation token MUST be rejected
		await assert.rejects(
			() =>
				unwrap(
					paymentService.verifyPayment(initiated.payment.id, {
						outcome: "completed",
						providerRef: initiated.payment.providerRef,
					}),
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				err.code === "INVALID_VERIFICATION_TOKEN",
		);

		// Forged/mismatched validation token MUST be rejected
		await assert.rejects(
			() =>
				unwrap(
					paymentService.verifyPayment(initiated.payment.id, {
						outcome: "completed",
						providerRef: initiated.payment.providerRef,
						validationToken: "forged_token_123",
					}),
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				err.code === "INVALID_VERIFICATION_TOKEN",
		);

		// Mismatched transaction reference MUST be rejected
		await assert.rejects(
			() =>
				unwrap(
					paymentService.verifyPayment(initiated.payment.id, {
						outcome: "completed",
						providerRef: "PV-000000-0000",
						validationToken: handoff.validationToken,
					}),
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				err.code === "PAYMENT_REFERENCE_MISMATCH",
		);

		// Enrollment must remain completely free and unactivated
		const stillFree = learnerStore.read("usr_sslc_unverified");
		assert.equal(stillFree.enrollment?.accessTier, "free");
		assert.equal(stillFree.enrollment?.passStartedAt, null);
		assert.equal(stillFree.enrollment?.batchId, null);
	});
});

describe("SSLCommerz 3-Month Pass — Pending Recovery, Failed/Cancelled Retries & Verified Activation", () => {
	it("preserves pending transactions across refreshes/network timeouts and resolves the same transaction on status check", async () => {
		signInLearner("usr_sslc_pending", "pending@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario(
				"payment_pending_resolved",
				"backend-developer",
			),
		);

		const initialStatus = await unwrap(paymentService.getSubscriptionStatus());
		assert.ok(initialStatus?.pendingPayment);
		assert.equal(initialStatus.hasActivePaidPass, false);
		assert.equal(initialStatus.pendingPayment.paymentMethod, null);

		const pendingId = initialStatus.pendingPayment.id;

		// Simulate transient network failure during Check Payment Status
		await unwrap(
			devScenarioService.setPaymentSimulationOptions({
				failNextStatusCheck: true,
			}),
		);
		await assert.rejects(
			() => unwrap(paymentService.checkPaymentStatus(pendingId)),
			(err: unknown) =>
				err instanceof ServiceError &&
				err.code === "PAYMENT_STATUS_CHECK_FAILED",
		);

		// Pending transaction MUST remain preserved and pass still inactive
		const afterError = await unwrap(paymentService.getSubscriptionStatus());
		assert.equal(afterError?.pendingPayment?.id, pendingId);
		assert.equal(afterError?.hasActivePaidPass, false);

		// Subsequent status check resolves the SAME transaction without creating duplicates
		const resolved = await unwrap(paymentService.checkPaymentStatus(pendingId));
		assert.equal(resolved.payment.id, pendingId);
		assert.equal(resolved.outcome, "completed");
		assert.equal(resolved.passActivated, true);
		assert.equal(resolved.payment.status, "completed");
		assert.equal(resolved.payment.paymentMethod, "bKash");
		assert.equal(resolved.payment.paymentGateway, "SSLCommerz");

		const afterResolve = learnerStore.read("usr_sslc_pending");
		assert.equal(afterResolve.payments.length, 1);
		assert.equal(afterResolve.enrollment?.accessTier, "paid_pass");
		assert.ok(afterResolve.enrollment?.batchId);
	});

	it("keeps free access on failed and cancelled payments and allows deliberate retry only after terminal state", async () => {
		signInLearner("usr_sslc_retry", "retry@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);
		const enrollment = learnerStore.read("usr_sslc_retry").enrollment;
		assert.ok(enrollment);

		// 1. Failed payment attempt
		await unwrap(
			devScenarioService.setPaymentSimulationOptions({
				nextPaymentOutcome: "failed",
			}),
		);
		const failInit = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: enrollment.id,
				acknowledgedTerms: true,
				idempotencyKey: "attempt_fail",
			}),
		);
		const failHandoff = await unwrap(
			paymentService.simulateGatewayHandoff(failInit.payment.id),
		);
		assert.equal(failHandoff.outcome, "failed");
		const failSettled = await unwrap(
			paymentService.verifyPayment(failInit.payment.id, {
				providerRef: failHandoff.providerRef,
				validationToken: failHandoff.validationToken,
				outcome: failHandoff.outcome,
			}),
		);
		assert.equal(failSettled.passActivated, false);
		assert.equal(failSettled.payment.status, "failed");
		assert.equal(failSettled.payment.cancelledByUser, false);
		assert.equal(
			learnerStore.read("usr_sslc_retry").enrollment?.accessTier,
			"free",
		);

		// 2. Cancelled payment attempt (new attempt created after terminal failed)
		await unwrap(
			devScenarioService.setPaymentSimulationOptions({
				nextPaymentOutcome: "cancelled",
			}),
		);
		const cancelInit = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: enrollment.id,
				acknowledgedTerms: true,
				idempotencyKey: "attempt_cancel",
			}),
		);
		assert.notEqual(cancelInit.payment.id, failInit.payment.id);
		const cancelHandoff = await unwrap(
			paymentService.simulateGatewayHandoff(cancelInit.payment.id),
		);
		assert.equal(cancelHandoff.outcome, "cancelled");
		const cancelSettled = await unwrap(
			paymentService.verifyPayment(cancelInit.payment.id, {
				providerRef: cancelHandoff.providerRef,
				validationToken: cancelHandoff.validationToken,
				outcome: cancelHandoff.outcome,
			}),
		);
		assert.equal(cancelSettled.passActivated, false);
		assert.equal(cancelSettled.payment.status, "failed");
		assert.equal(cancelSettled.payment.cancelledByUser, true);
		assert.equal(
			learnerStore.read("usr_sslc_retry").enrollment?.accessTier,
			"free",
		);

		// 3. Deliberate retry succeeds with a different channel (Nagad)
		await unwrap(
			devScenarioService.setPaymentSimulationOptions({
				nextPaymentOutcome: "completed",
				mockPaymentChannel: "Nagad",
			}),
		);
		const okInit = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: enrollment.id,
				acknowledgedTerms: true,
				idempotencyKey: "attempt_success",
			}),
		);
		const okHandoff = await unwrap(
			paymentService.simulateGatewayHandoff(okInit.payment.id),
		);
		const okSettled = await unwrap(
			paymentService.verifyPayment(okInit.payment.id, {
				providerRef: okHandoff.providerRef,
				validationToken: okHandoff.validationToken,
				outcome: okHandoff.outcome,
				paymentChannel: okHandoff.paymentChannel,
			}),
		);
		assert.equal(okSettled.passActivated, true);
		assert.equal(okSettled.payment.paymentMethod, "Nagad");
		assert.equal(
			formatPaymentMethodDisplay(okSettled.payment),
			"Nagad via SSLCommerz",
		);
		assert.equal(learnerStore.read("usr_sslc_retry").payments.length, 3);
	});

	it("activates subscription idempotently, preserves diagnostics & eligibility gates, and handles active revisit", async () => {
		signInLearner("usr_sslc_activate", "activate@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario("diagnosed_free", "backend-developer"),
		);
		const before = learnerStore.read("usr_sslc_activate");
		const beforeEnrollment = before.enrollment;
		assert.ok(beforeEnrollment);
		const originalReportId = before.report?.id;
		assert.ok(originalReportId);

		// Test unavailable channel fallback (null -> displays SSLCommerz)
		await unwrap(
			devScenarioService.setPaymentSimulationOptions({
				nextPaymentOutcome: "completed",
				mockPaymentChannel: null,
			}),
		);

		const init = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: beforeEnrollment.id,
				acknowledgedTerms: true,
			}),
		);
		const handoff = await unwrap(
			paymentService.simulateGatewayHandoff(init.payment.id),
		);
		const firstVerify = await unwrap(
			paymentService.verifyPayment(init.payment.id, {
				providerRef: handoff.providerRef,
				validationToken: handoff.validationToken,
				outcome: "completed",
				paymentChannel: handoff.paymentChannel,
			}),
		);

		assert.equal(firstVerify.passActivated, true);
		assert.equal(firstVerify.alreadySettled, false);
		assert.equal(firstVerify.payment.paymentMethod, null);
		assert.equal(formatPaymentMethodDisplay(firstVerify.payment), "SSLCommerz");
		assert.ok(firstVerify.batchPlacement?.batch.id);

		const expiryAfterFirst = firstVerify.enrollment?.passExpiresAt;
		const batchIdAfterFirst = firstVerify.batchPlacement?.batch.id;

		// Repeated verification MUST be strictly idempotent (no duplicate receipts, batch joins, or expiry extension)
		const secondVerify = await unwrap(
			paymentService.verifyPayment(init.payment.id, {
				providerRef: handoff.providerRef,
				validationToken: handoff.validationToken,
				outcome: "completed",
				paymentChannel: "bKash",
			}),
		);
		assert.equal(secondVerify.alreadySettled, true);
		assert.equal(secondVerify.enrollment?.passExpiresAt, expiryAfterFirst);

		const persisted = learnerStore.read("usr_sslc_activate");
		const persistedEnrollment = persisted.enrollment;
		assert.ok(persistedEnrollment);
		assert.equal(persisted.payments.length, 1);
		assert.equal(persisted.report?.id, originalReportId);
		assert.equal(persistedEnrollment.mockInterviewUnlocked, false);
		assert.equal(persistedEnrollment.verifiedJobsUnlocked, false);

		const batch = batchStore.findById(batchIdAfterFirst);
		assert.ok(batch);
		const membershipOccurrences = batch.memberEnrollmentIds.filter(
			(id) => id === persistedEnrollment.id,
		).length;
		assert.equal(membershipOccurrences, 1);

		// Subscription persistence + active revisit blocks additional purchase
		const journey = await unwrap(learnerService.getJourney());
		assert.equal(journey.subscription?.hasActivePaidPass, true);
		assert.equal(journey.subscription?.canPurchaseNewPass, false);
		assert.equal(
			journey.subscription?.latestCompletedPayment?.id,
			init.payment.id,
		);

		// Display mode: immediately after checkout shows payment_success; on revisit shows active_subscription
		assert.equal(
			resolveSubscriptionDisplayMode({
				enrollment: journey.enrollment,
				subscription: journey.subscription,
				flowState: "successful",
				verifiedPayment: firstVerify.payment,
				isRepurchasing: false,
			}),
			"payment_success",
		);
		assert.equal(
			resolveSubscriptionDisplayMode({
				enrollment: journey.enrollment,
				subscription: journey.subscription,
				flowState: "idle",
				verifiedPayment: null,
				isRepurchasing: false,
			}),
			"active_subscription",
		);

		// Active learner cannot purchase another pass
		await assert.rejects(
			() =>
				unwrap(
					paymentService.initiatePassCheckout({
						enrollmentId: persistedEnrollment.id,
						acknowledgedTerms: true,
					}),
				),
			(err: unknown) =>
				err instanceof ServiceError &&
				err.code === "ACTIVE_PASS_ALREADY_EXISTS",
		);
	});
});

describe("SSLCommerz 3-Month Pass — Expiry Preservation, Repurchase & Dev Scenarios", () => {
	it("preserves history on expiry, restores paid restrictions, and supports repurchase on the same flow", async () => {
		signInLearner("usr_sslc_expired", "expired@pathvani.test");
		await unwrap(
			devScenarioService.applyScenario("paid_expired", "backend-developer"),
		);

		const expiredJourney = await unwrap(learnerService.getJourney());
		const expiredSub = expiredJourney.subscription;
		assert.ok(expiredSub);
		assert.equal(expiredSub.subscriptionState, "expired_paid_pass");
		assert.equal(expiredSub.isPassExpired, true);
		assert.equal(expiredSub.hasActivePaidPass, false);
		assert.equal(expiredSub.daysRemaining, 0);
		assert.equal(expiredSub.canPurchaseNewPass, true);
		assert.equal(expiredSub.scorePreservation.scoreDecaySuspended, true);
		assert.equal(expiredSub.scorePreservation.scoreHistoryPreserved, true);
		assert.equal(expiredSub.scorePreservation.achievementsPreserved, true);
		assert.equal(expiredSub.scorePreservation.readinessPassportRetained, true);
		assert.equal(
			expiredSub.scorePreservation.verifiedJobsRequiresActivePass,
			false,
		);
		assert.ok(expiredSub.latestCompletedPayment);

		// Verify separately unlocked Verified Jobs access stays preserved even while pass is expired
		learnerStore.update("usr_sslc_expired", (rec) => ({
			...rec,
			enrollment: rec.enrollment
				? {
						...rec.enrollment,
						verifiedJobsUnlocked: true,
						verifiedJobsEverUnlocked: true,
					}
				: null,
		}));
		const expiredWithJobs = await unwrap(
			paymentService.getSubscriptionStatus(),
		);
		assert.equal(expiredWithJobs?.scorePreservation.verifiedJobsUnlocked, true);
		assert.equal(
			expiredWithJobs?.scorePreservation.mockInterviewUnlocked,
			false,
		);

		// Default display mode for expired learner is expired_subscription
		assert.equal(
			resolveSubscriptionDisplayMode({
				enrollment: expiredJourney.enrollment,
				subscription: expiredSub,
				flowState: "idle",
				verifiedPayment: null,
				isRepurchasing: false,
			}),
			"expired_subscription",
		);

		// Clicking Purchase Again switches inline to checkout on the same page
		assert.equal(
			resolveSubscriptionDisplayMode({
				enrollment: expiredJourney.enrollment,
				subscription: expiredSub,
				flowState: "idle",
				verifiedPayment: null,
				isRepurchasing: true,
			}),
			"checkout",
		);

		const beforeRepurchase = learnerStore.read("usr_sslc_expired");
		const beforeRepurchaseEnrollment = beforeRepurchase.enrollment;
		assert.ok(beforeRepurchaseEnrollment);
		const prevReportId = beforeRepurchase.report?.id;
		const prevXp = beforeRepurchaseEnrollment.xpTotal;
		const prevAchievements = beforeRepurchaseEnrollment.achievementsCount;

		// Complete verified repurchase via SSLCommerz
		const init = await unwrap(
			paymentService.initiatePassCheckout({
				enrollmentId: beforeRepurchaseEnrollment.id,
				acknowledgedTerms: true,
			}),
		);
		const handoff = await unwrap(
			paymentService.simulateGatewayHandoff(init.payment.id),
		);
		const settled = await unwrap(
			paymentService.verifyPayment(init.payment.id, {
				providerRef: handoff.providerRef,
				validationToken: handoff.validationToken,
				outcome: "completed",
				paymentChannel: "Visa",
			}),
		);
		assert.equal(settled.passActivated, true);
		assert.equal(settled.payment.paymentMethod, "Visa");

		const afterRepurchase = await unwrap(learnerService.getJourney());
		assert.equal(afterRepurchase.subscription?.hasActivePaidPass, true);
		assert.equal(afterRepurchase.subscription?.isPassExpired, false);
		assert.ok((afterRepurchase.subscription?.daysRemaining ?? 0) >= 88);

		const storedAfter = learnerStore.read("usr_sslc_expired");
		assert.equal(storedAfter.report?.id, prevReportId);
		assert.equal(storedAfter.enrollment?.xpTotal, prevXp);
		assert.equal(storedAfter.enrollment?.achievementsCount, prevAchievements);
		assert.equal(storedAfter.enrollment?.activeReadinessPassportsCount, 1);
		assert.equal(storedAfter.enrollment?.verifiedJobsUnlocked, true);
	});

	it("supports all 10 subscription/payment dev scenarios and clean reset independently", async () => {
		signInLearner("usr_sslc_dev", "dev@pathvani.test");

		const requiredScenarios: LearnerScenario[] = [
			"diagnosed_free",
			"subscription_checkout",
			"payment_processing",
			"payment_pending",
			"payment_pending_resolved",
			"payment_failed",
			"payment_cancelled",
			"payment_verified_success",
			"paid",
			"paid_expired",
		];

		for (const scenario of requiredScenarios) {
			await unwrap(
				devScenarioService.applyScenario(scenario, "backend-developer"),
			);
			const journey = await unwrap(learnerService.getJourney());
			assert.ok(journey.subscription, `Subscription expected for ${scenario}`);

			if (scenario === "payment_processing") {
				const resolved = resolveCheckoutPaymentState({
					localFlowState: "idle",
					subscription: journey.subscription,
					dismissedTerminalPaymentId: null,
				});
				assert.equal(resolved.effectiveState, "processing");
			}
			if (scenario === "payment_verified_success") {
				assert.equal(
					resolveSubscriptionDisplayMode({
						enrollment: journey.enrollment,
						subscription: journey.subscription,
						flowState: "idle",
						verifiedPayment: null,
						isRepurchasing: false,
					}),
					"payment_success",
				);
			}
			if (scenario === "paid") {
				assert.equal(journey.subscription.hasActivePaidPass, true);
				assert.equal(
					resolveSubscriptionDisplayMode({
						enrollment: journey.enrollment,
						subscription: journey.subscription,
						flowState: "idle",
						verifiedPayment: null,
						isRepurchasing: false,
					}),
					"active_subscription",
				);
			}
		}

		// Reset returns learner cleanly to diagnosed free state with no payments
		await unwrap(devScenarioService.resetScenario("backend-developer"));
		const afterReset = await unwrap(learnerService.getJourney());
		assert.equal(afterReset.subscription?.subscriptionState, "free");
		assert.equal(afterReset.subscription?.pendingPayment, null);
		assert.equal(afterReset.subscription?.latestPassPayment, null);
	});
});

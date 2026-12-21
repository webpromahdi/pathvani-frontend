"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type { Enrollment, PassPlanResponse, PaymentProvider } from "@/types/api";

export default function PassCheckoutPage() {
  const router = useRouter();
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [provider, setProvider] = useState<PaymentProvider>("sandbox");
  const [customerPhone, setCustomerPhone] = useState("");
  const [acknowledgedTerms, setAcknowledgedTerms] = useState(false);
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null);
  const [sandboxToken, setSandboxToken] = useState<string | undefined>();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEnrollmentId(params.get("enrollmentId"));
  }, []);

  const enrollmentsQuery = useQuery({
    queryKey: ["my-enrollments"],
    enabled: !enrollmentId,
    queryFn: async () => {
      const res = await apiRequest<Enrollment[]>("/enrollments/me");
      return res.data ?? [];
    },
  });

  const activeEnrollment =
    enrollmentsQuery.data?.find((e) => e.id === enrollmentId) ??
    enrollmentsQuery.data?.[0] ??
    null;
  const activeEnrollmentId = activeEnrollment?.id ?? null;

  const plansQuery = useQuery({
    queryKey: ["pass-plans", activeEnrollment?.careerTrackId],
    queryFn: async () => {
      const q = activeEnrollment?.careerTrackId
        ? `?careerTrackId=${activeEnrollment.careerTrackId}`
        : "";
      const res = await apiRequest<PassPlanResponse>(`/payments/plans${q}`);
      return res.data;
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!activeEnrollmentId) {
        throw new ApiError("No active enrollment found.", 400);
      }
      const idempotencyKey = `pv_${activeEnrollmentId.slice(0, 8)}_${Date.now()}`;
      const res = await apiRequest<{
        paymentId?: string;
        id?: string;
        gatewayUrl?: string;
        sandboxToken?: string;
      }>("/payments/checkout", {
        method: "POST",
        body: JSON.stringify({
          enrollmentId: activeEnrollmentId,
          provider,
          acknowledgedTerms: true,
          idempotencyKey,
          ...(customerPhone.trim().length >= 6
            ? { customerPhone: customerPhone.trim() }
            : {}),
        }),
      });
      return res.data;
    },
    onSuccess: (data) => {
      setErrorMsg(null);
      if (data?.gatewayUrl && provider !== "sandbox") {
        window.location.href = data.gatewayUrl;
        return;
      }
      setPendingPaymentId(data?.paymentId ?? data?.id ?? "sandbox-payment");
      setSandboxToken(data?.sandboxToken);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Checkout failed.",
      );
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (outcome: "completed" | "failed" | "cancelled") =>
      apiRequest(`/payments/${pendingPaymentId}/verify`, {
        method: "POST",
        body: JSON.stringify({
          outcome,
          ...(sandboxToken ? { sandboxToken } : {}),
        }),
      }),
    onSuccess: (_res, outcome) => {
      if (outcome === "completed") {
        router.push("/billing");
      } else {
        setPendingPaymentId(null);
        setErrorMsg(`Payment marked as ${outcome}.`);
      }
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Verification failed.",
      );
    },
  });

  const plan = plansQuery.data?.threeMonthPass ?? {
    durationDays: 90,
    pricePoisha: 299900,
    currency: "BDT",
    maxProInterviewsTotal: 13,
    maxProInterviewsPerWeek: 1,
    interviewDurationMinutes: 10,
    refundCutoffCompletedProInterviews: 3,
  };

  return (
    <LearnerShell>
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              3-Month Pass Checkout
            </h1>
            <p className="text-xs text-on-surface-variant">
              Upgrade to unlock Weekly Sprints, Career Quest, and live Mentor
              Mock Interviews.
            </p>
          </div>
          <Link
            href="/billing"
            className="rounded border border-outline-variant bg-surface-container-high px-4 py-2 text-xs font-semibold text-on-surface"
          >
            View Billing History
          </Link>
        </header>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-md border border-error/40 bg-error-container p-3 font-mono text-xs text-on-error-container"
          >
            {errorMsg}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Plan Summary */}
          <section className="flex flex-col gap-4 rounded-lg border border-primary/40 bg-surface-container p-6 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-headline text-lg font-semibold text-on-surface">
                3-Month Pass
              </span>
              <span className="font-mono text-xl font-bold text-primary">
                ৳{Math.round(plan.pricePoisha / 100).toLocaleString()}{" "}
                {plan.currency}
              </span>
            </div>
            <ul className="flex flex-col gap-2 text-xs text-on-surface-variant">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>{plan.durationDays} days full Sprint &amp; Quest access</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>
                  Up to {plan.maxProInterviewsTotal} Mentor Mock Interviews (
                  {plan.maxProInterviewsPerWeek}/week,{" "}
                  {plan.interviewDurationMinutes}m)
                </span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-warning" />
                <span>
                  Refund eligible before {plan.refundCutoffCompletedProInterviews}{" "}
                  completed mentor interviews
                </span>
              </li>
            </ul>
          </section>

          {/* Checkout Form */}
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6 md:col-span-7">
            {pendingPaymentId ? (
              <div className="flex flex-col gap-4">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Sandbox Payment Settlement
                </h2>
                <p className="font-mono text-xs text-on-surface-variant">
                  Payment Reference: {pendingPaymentId}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate("completed")}
                    className="rounded bg-success px-4 py-2 text-xs font-semibold text-on-success"
                  >
                    Simulate Completed
                  </button>
                  <button
                    type="button"
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate("failed")}
                    className="rounded bg-error px-4 py-2 text-xs font-semibold text-on-error"
                  >
                    Simulate Failed
                  </button>
                  <button
                    type="button"
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate("cancelled")}
                    className="rounded border border-outline-variant px-4 py-2 text-xs font-semibold text-on-surface"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  checkoutMutation.mutate();
                }}
                className="flex flex-col gap-4"
              >
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    Select Payment Method
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(["sandbox", "bkash", "nagad", "card"] as PaymentProvider[]).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setProvider(p)}
                        className={`rounded border px-3 py-2.5 font-mono text-xs uppercase ${
                          provider === p
                            ? "border-primary bg-primary-container text-on-primary-container"
                            : "border-outline bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-on-surface-variant">
                    Customer Phone (optional)
                  </span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+88017XXXXXXXX"
                    className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
                  />
                </label>

                <label className="flex items-start gap-2 text-xs text-on-surface-variant">
                  <input
                    type="checkbox"
                    required
                    checked={acknowledgedTerms}
                    onChange={(e) => setAcknowledgedTerms(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I acknowledge the 3-Month Pass service conditions and
                    refund cutoff policy (before{" "}
                    {plan.refundCutoffCompletedProInterviews} completed mentor
                    interviews).
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={
                    checkoutMutation.isPending ||
                    !acknowledgedTerms ||
                    !activeEnrollmentId
                  }
                  className="rounded bg-primary px-5 py-3 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-50"
                >
                  {checkoutMutation.isPending
                    ? "Initiating Checkout..."
                    : "Proceed to Payment"}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </LearnerShell>
  );
}

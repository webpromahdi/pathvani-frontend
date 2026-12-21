"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CreditCard, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type {
  AuthUser,
  Enrollment,
  EnrollmentSubscriptionStatus,
  PaymentRecord,
} from "@/types/api";

export default function BillingAndProfilePage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"subscription" | "payments" | "profile">(
    "subscription",
  );
  const [refundPaymentId, setRefundPaymentId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [serviceFailureClaim, setServiceFailureClaim] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [headline, setHeadline] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const enrollmentsQuery = useQuery({
    queryKey: ["my-enrollments"],
    queryFn: async () => {
      const res = await apiRequest<Enrollment[]>("/enrollments/me");
      return res.data ?? [];
    },
  });

  const activeEnrollmentId = enrollmentsQuery.data?.[0]?.id ?? null;

  const subscriptionQuery = useQuery({
    queryKey: ["subscription-status", activeEnrollmentId],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const res = await apiRequest<EnrollmentSubscriptionStatus>(
        `/payments/enrollments/${activeEnrollmentId}/subscription`,
      );
      return res.data;
    },
  });

  const paymentsQuery = useQuery({
    queryKey: ["my-payments"],
    queryFn: async () => {
      const res = await apiRequest<PaymentRecord[]>("/payments/me");
      return res.data ?? [];
    },
  });

  const meQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await apiRequest<{ user: AuthUser }>("/auth/me");
      return res.data?.user;
    },
  });

  const refundMutation = useMutation({
    mutationFn: async () =>
      apiRequest(`/payments/${refundPaymentId}/refund-request`, {
        method: "POST",
        body: JSON.stringify({
          reason: refundReason.trim(),
          serviceFailureClaim,
        }),
      }),
    onSuccess: () => {
      setRefundPaymentId(null);
      setRefundReason("");
      setBanner("Refund request submitted.");
      void queryClient.invalidateQueries({ queryKey: ["my-payments"] });
    },
    onError: (err) => {
      setBanner(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Refund request failed.",
      );
    },
  });

  const profileMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(headline.trim() ? { profile: { headline: headline.trim() } } : {}),
        }),
      }),
    onSuccess: () => {
      setBanner("Profile updated.");
      void queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    },
    onError: (err) => {
      setBanner(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Profile update failed.",
      );
    },
  });

  const sub = subscriptionQuery.data;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Billing, Subscription &amp; Profile
            </h1>
            <p className="text-xs text-on-surface-variant">
              Manage your 3-Month Pass, payment history, refund requests, and
              profile.
            </p>
          </div>

          <Link
            href={
              activeEnrollmentId
                ? `/billing/checkout?enrollmentId=${activeEnrollmentId}`
                : "/billing/checkout"
            }
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
          >
            <span>Upgrade / Checkout</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        {banner ? (
          <div className="rounded-md border border-primary/40 bg-primary-container/30 p-3 font-mono text-xs text-on-primary-container">
            {banner}
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-1 rounded-md border border-outline bg-surface-container-high p-1">
          {(
            [
              { id: "subscription", label: "Subscription" },
              { id: "payments", label: "Payments & Refunds" },
              { id: "profile", label: "Learner Profile" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded px-3 py-2 text-xs font-semibold ${
                tab === t.id
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "subscription" ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Pass &amp; Score Preservation
              </h2>
              <ShieldCheck className="h-5 w-5 text-success" />
            </div>
            <div className="grid grid-cols-1 gap-4 font-mono text-xs sm:grid-cols-3">
              <div className="rounded border border-outline bg-surface p-3.5">
                <span className="text-on-surface-variant">Access Tier</span>
                <p className="mt-1 text-sm font-bold text-primary">
                  {sub?.accessTier ?? "free"}
                </p>
              </div>
              <div className="rounded border border-outline bg-surface p-3.5">
                <span className="text-on-surface-variant">Pass Expires</span>
                <p className="mt-1 text-sm text-on-surface">
                  {sub?.passExpiresAt
                    ? new Date(sub.passExpiresAt).toLocaleDateString()
                    : "N/A (Free Tier)"}
                </p>
              </div>
              <div className="rounded border border-outline bg-surface p-3.5">
                <span className="text-on-surface-variant">
                  Scores Preserved
                </span>
                <p className="mt-1 text-sm text-success">Always Preserved ✓</p>
              </div>
            </div>
          </section>
        ) : null}

        {tab === "payments" ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Payment History
              </h2>
              <CreditCard className="h-5 w-5 text-primary" />
            </div>

            {(paymentsQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No payment transactions recorded yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {(paymentsQuery.data ?? []).map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border border-outline bg-surface px-4 py-3 font-mono text-xs"
                  >
                    <div>
                      <span className="text-on-surface font-semibold">
                        ৳{Math.round(p.amountPoisha / 100)} {p.currency}
                      </span>
                      <span className="ml-2 text-on-surface-variant">
                        {p.provider} · {p.status}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRefundPaymentId(p.id)}
                      className="text-warning hover:underline"
                    >
                      Request Refund
                    </button>
                  </div>
                ))}
              </div>
            )}

            {refundPaymentId ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  refundMutation.mutate();
                }}
                className="flex flex-col gap-3 rounded border border-warning/40 bg-surface p-4"
              >
                <span className="font-mono text-xs text-warning">
                  Request Refund for {refundPaymentId}
                </span>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Describe your refund reason (min 10 characters)..."
                  className="rounded border border-outline-variant bg-surface-container-high p-2.5 text-xs text-on-surface"
                />
                <label className="inline-flex items-center gap-2 text-xs text-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={serviceFailureClaim}
                    onChange={(e) => setServiceFailureClaim(e.target.checked)}
                  />
                  Service failure claim
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded bg-warning px-4 py-1.5 text-xs font-semibold text-on-warning"
                  >
                    Submit Refund Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundPaymentId(null)}
                    className="rounded border border-outline-variant px-3 py-1.5 text-xs text-on-surface-variant"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : null}
          </section>
        ) : null}

        {tab === "profile" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMutation.mutate();
            }}
            className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Learner Profile Settings
              </h2>
              <User className="h-5 w-5 text-primary" />
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={meQuery.data?.fullName ?? "Your full name"}
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">Phone</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={meQuery.data?.phone ?? "+8801XXXXXXXXX"}
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-sm text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">Headline</span>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Aspiring Backend Engineer"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>

            <div className="flex items-center justify-between pt-2">
              <Link
                href="/invite-recovery#change"
                className="font-mono text-xs text-primary hover:underline"
              >
                Change Password
              </Link>
              <button
                type="submit"
                disabled={profileMutation.isPending}
                className="rounded bg-primary px-5 py-2 text-xs font-semibold text-on-primary"
              >
                Save Profile
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </LearnerShell>
  );
}

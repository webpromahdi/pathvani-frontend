"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Info, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type {
  Enrollment,
  ExtendedPauseRequest,
  PauseQuotaSummary,
} from "@/types/api";

export default function SprintPausesPage() {
  const queryClient = useQueryClient();
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Self-declared pause form
  const [dayType, setDayType] = useState<
    "rest" | "exam_pause" | "holiday_pause"
  >("rest");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");

  // Extended pause form
  const [extStartDate, setExtStartDate] = useState("");
  const [extEndDate, setExtEndDate] = useState("");
  const [pauseCategory, setPauseCategory] = useState<
    "medical" | "exam" | "family_emergency" | "travel" | "other"
  >("medical");
  const [extReason, setExtReason] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("enrollmentId");
    if (id) setEnrollmentId(id);
  }, []);

  const enrollmentsQuery = useQuery({
    queryKey: ["my-enrollments"],
    enabled: !enrollmentId,
    queryFn: async () => {
      const res = await apiRequest<Enrollment[]>("/enrollments/me");
      return res.data ?? [];
    },
  });

  const activeEnrollmentId =
    enrollmentId ?? enrollmentsQuery.data?.[0]?.id ?? null;

  const summaryQuery = useQuery({
    queryKey: ["pause-summary", activeEnrollmentId],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const res = await apiRequest<PauseQuotaSummary>(
        `/sprints/enrollments/${activeEnrollmentId}/pauses/summary`,
      );
      return res.data;
    },
  });

  const extendedListQuery = useQuery({
    queryKey: ["extended-pauses", activeEnrollmentId],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const res = await apiRequest<ExtendedPauseRequest[]>(
        `/sprints/enrollments/${activeEnrollmentId}/extended-pauses`,
      );
      return res.data ?? [];
    },
  });

  const declarePauseMutation = useMutation({
    mutationFn: async () =>
      apiRequest(`/sprints/enrollments/${activeEnrollmentId}/pauses`, {
        method: "POST",
        body: JSON.stringify({
          dayType,
          startDate,
          ...(endDate ? { endDate } : {}),
          ...(note.trim().length >= 2 ? { note: note.trim() } : {}),
        }),
      }),
    onSuccess: () => {
      setBanner({ type: "success", text: "Self-managed pause declared." });
      setNote("");
      void queryClient.invalidateQueries({
        queryKey: ["pause-summary", activeEnrollmentId],
      });
    },
    onError: (err) => {
      setBanner({
        type: "error",
        text: err instanceof ApiError ? `${err.code}: ${err.message}` : "Failed to declare pause.",
      });
    },
  });

  const cancelPauseMutation = useMutation({
    mutationFn: async (calendarDate: string) =>
      apiRequest(
        `/sprints/enrollments/${activeEnrollmentId}/pauses/${calendarDate}`,
        { method: "DELETE" },
      ),
    onSuccess: () => {
      setBanner({ type: "success", text: "Pause cancelled." });
      void queryClient.invalidateQueries({
        queryKey: ["pause-summary", activeEnrollmentId],
      });
    },
  });

  const extendedPauseMutation = useMutation({
    mutationFn: async () =>
      apiRequest(`/sprints/enrollments/${activeEnrollmentId}/extended-pauses`, {
        method: "POST",
        body: JSON.stringify({
          startDate: extStartDate,
          endDate: extEndDate,
          pauseCategory,
          reason: extReason.trim(),
        }),
      }),
    onSuccess: () => {
      setBanner({
        type: "success",
        text: "Extended pause request submitted for Platform Admin review.",
      });
      setExtReason("");
      void queryClient.invalidateQueries({
        queryKey: ["extended-pauses", activeEnrollmentId],
      });
    },
    onError: (err) => {
      setBanner({
        type: "error",
        text: err instanceof ApiError ? `${err.code}: ${err.message}` : "Submission failed.",
      });
    },
  });

  const summary = summaryQuery.data;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Sprint Pauses &amp; Extended Leave
            </h1>
            <p className="text-xs text-on-surface-variant">
              Manage rest days, exam pauses, and extended leave requests.
            </p>
          </div>
          <Link
            href={
              activeEnrollmentId
                ? `/sprint?enrollmentId=${activeEnrollmentId}`
                : "/sprint"
            }
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-high px-4 py-2 text-xs font-semibold text-on-surface hover:border-primary/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Weekly Sprint</span>
          </Link>
        </header>

        <div className="flex items-start gap-2.5 rounded-md border border-primary/40 bg-primary-container/30 p-3.5 text-xs text-on-primary-container">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            Pauses protect your Streak and Freshness Factor without extending
            your 3-Month Pass expiry date.
          </span>
        </div>

        {banner ? (
          <div
            role="status"
            className={`rounded-md border p-3 font-mono text-xs ${
              banner.type === "success"
                ? "border-success/40 bg-success-container text-on-success-container"
                : "border-error/40 bg-error-container text-on-error-container"
            }`}
          >
            {banner.text}
          </div>
        ) : null}

        {/* Quota Summary Cards */}
        {summary ? (
          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="rounded-lg border border-outline bg-surface-container p-4">
              <span className="font-mono text-xs text-on-surface-variant">
                Weekly Rest Days Remaining
              </span>
              <p className="mt-1 font-mono text-2xl font-bold text-primary tabular-nums">
                {summary.currentWeek.selfDeclaredRestDaysRemaining} /{" "}
                {summary.config.limits.maxSelfDeclaredRestDaysPerWeek}
              </p>
            </article>
            <article className="rounded-lg border border-outline bg-surface-container p-4">
              <span className="font-mono text-xs text-on-surface-variant">
                Exam Pause Days Remaining
              </span>
              <p className="mt-1 font-mono text-2xl font-bold text-secondary tabular-nums">
                {summary.currentPass.selfDeclaredExamPauseDaysRemaining} /{" "}
                {summary.config.limits.maxSelfDeclaredExamPauseDaysPerPass}
              </p>
            </article>
            <article className="rounded-lg border border-outline bg-surface-container p-4">
              <span className="font-mono text-xs text-on-surface-variant">
                Holiday Pause Days Remaining
              </span>
              <p className="mt-1 font-mono text-2xl font-bold text-success tabular-nums">
                {summary.currentPass.selfDeclaredHolidayPauseDaysRemaining} /{" "}
                {summary.config.limits.maxSelfDeclaredHolidayPauseDaysPerPass}
              </p>
            </article>
          </section>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Self-Managed Pause Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              declarePauseMutation.mutate();
            }}
            className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6"
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Declare Self-Managed Pause
            </h2>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">Pause Type</span>
              <select
                value={dayType}
                onChange={(e) =>
                  setDayType(
                    e.target.value as "rest" | "exam_pause" | "holiday_pause",
                  )
                }
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              >
                <option value="rest">Rest Day</option>
                <option value="exam_pause">Exam Pause</option>
                <option value="holiday_pause">Holiday Pause</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">
                  Start Date
                </span>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">
                  End Date (optional)
                </span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Note (optional)
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Semester midterms"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>

            <button
              type="submit"
              disabled={declarePauseMutation.isPending || !activeEnrollmentId}
              className="rounded bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
            >
              {declarePauseMutation.isPending ? "Saving..." : "Declare Pause"}
            </button>

            {summary && summary.upcomingAndActivePauses.length > 0 ? (
              <div className="flex flex-col gap-2 border-t border-outline pt-4">
                <span className="font-mono text-xs text-on-surface-variant">
                  Upcoming &amp; Active Pauses
                </span>
                {summary.upcomingAndActivePauses.map((p) => (
                  <div
                    key={p.calendarDate}
                    className="flex items-center justify-between rounded border border-outline bg-surface px-3 py-2 font-mono text-xs"
                  >
                    <span>
                      {p.calendarDate} · {p.dayType} ({p.pauseStatus})
                    </span>
                    <button
                      type="button"
                      onClick={() => cancelPauseMutation.mutate(p.calendarDate)}
                      className="text-error hover:underline"
                      aria-label={`Cancel pause on ${p.calendarDate}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </form>

          {/* Extended Pause Request Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              extendedPauseMutation.mutate();
            }}
            className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6"
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Request Extended Admin Pause
            </h2>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">Category</span>
              <select
                value={pauseCategory}
                onChange={(e) =>
                  setPauseCategory(
                    e.target.value as
                      | "medical"
                      | "exam"
                      | "family_emergency"
                      | "travel"
                      | "other",
                  )
                }
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              >
                <option value="medical">Medical</option>
                <option value="exam">University Exam</option>
                <option value="family_emergency">Family Emergency</option>
                <option value="travel">Travel</option>
                <option value="other">Other</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">
                  Start Date
                </span>
                <input
                  type="date"
                  required
                  value={extStartDate}
                  onChange={(e) => setExtStartDate(e.target.value)}
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">
                  End Date
                </span>
                <input
                  type="date"
                  required
                  value={extEndDate}
                  onChange={(e) => setExtEndDate(e.target.value)}
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Reason (min 10 characters)
              </span>
              <textarea
                rows={3}
                required
                minLength={10}
                value={extReason}
                onChange={(e) => setExtReason(e.target.value)}
                placeholder="Explain why you need an extended pause..."
                className="rounded border border-outline-variant bg-surface-container-high p-3 text-sm text-on-surface"
              />
            </label>

            <button
              type="submit"
              disabled={extendedPauseMutation.isPending || !activeEnrollmentId}
              className="rounded bg-secondary px-4 py-2.5 text-sm font-semibold text-on-surface hover:bg-secondary/90 disabled:opacity-60"
            >
              {extendedPauseMutation.isPending
                ? "Submitting..."
                : "Submit Extended Pause Request"}
            </button>

            {(extendedListQuery.data ?? []).length > 0 ? (
              <div className="flex flex-col gap-2 border-t border-outline pt-4">
                <span className="font-mono text-xs text-on-surface-variant">
                  Extended Pause Requests
                </span>
                {(extendedListQuery.data ?? []).map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded border border-outline bg-surface px-3 py-2 font-mono text-xs"
                  >
                    <span className="truncate pr-2">{req.reason}</span>
                    <span className="rounded-full bg-warning-container px-2 py-0.5 text-[11px] text-on-warning-container">
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </LearnerShell>
  );
}

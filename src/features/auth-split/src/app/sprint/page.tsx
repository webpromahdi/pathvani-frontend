"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Lock,
  PauseCircle,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type {
  Enrollment,
  PreferredPace,
  SprintWeekResponse,
} from "@/types/api";

export default function WeeklySprintPlannerPage() {
  const queryClient = useQueryClient();
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Schedule form state
  const [showSchedule, setShowSchedule] = useState(false);
  const [weeklyStudyDays, setWeeklyStudyDays] = useState(5);
  const [preferredPace, setPreferredPace] = useState<PreferredPace>("standard");

  // Activity form state
  const [focusedMinutesDelta, setFocusedMinutesDelta] = useState(25);
  const [activitySummary, setActivitySummary] = useState("");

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

  const sprintQuery = useQuery({
    queryKey: ["sprint-week", activeEnrollmentId, selectedWeek],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const path = selectedWeek
        ? `/sprints/enrollments/${activeEnrollmentId}/weeks/${selectedWeek}`
        : `/sprints/enrollments/${activeEnrollmentId}/current`;
      const res = await apiRequest<SprintWeekResponse>(path);
      return res.data;
    },
  });

  const generateMutation = useMutation({
    mutationFn: async (regenerate: boolean) =>
      apiRequest(`/sprints/enrollments/${activeEnrollmentId}/generate`, {
        method: "POST",
        body: JSON.stringify({ regenerate }),
      }),
    onSuccess: () => {
      setFeedbackBanner({
        type: "success",
        text: "Weekly Sprint generated in Asia/Dhaka timezone.",
      });
      void queryClient.invalidateQueries({
        queryKey: ["sprint-week", activeEnrollmentId],
      });
    },
    onError: (err) => {
      setFeedbackBanner({
        type: "error",
        text: err instanceof ApiError ? `${err.code}: ${err.message}` : "Failed to generate sprint.",
      });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: async () =>
      apiRequest(`/sprints/enrollments/${activeEnrollmentId}/schedule`, {
        method: "PATCH",
        body: JSON.stringify({
          weeklyStudyDays,
          preferredPace,
          applyToCurrentWeek: true,
          applyToNextWeek: false,
        }),
      }),
    onSuccess: () => {
      setShowSchedule(false);
      setFeedbackBanner({
        type: "success",
        text: "Sprint schedule preferences updated.",
      });
      void queryClient.invalidateQueries({
        queryKey: ["sprint-week", activeEnrollmentId],
      });
    },
    onError: (err) => {
      setFeedbackBanner({
        type: "error",
        text: err instanceof ApiError ? `${err.code}: ${err.message}` : "Schedule update failed.",
      });
    },
  });

  const activityMutation = useMutation({
    mutationFn: async () =>
      apiRequest(`/sprints/enrollments/${activeEnrollmentId}/activity`, {
        method: "POST",
        body: JSON.stringify({
          focusedMinutesDelta,
          ...(activitySummary.trim().length >= 2
            ? { summary: activitySummary.trim() }
            : {}),
        }),
      }),
    onSuccess: () => {
      setActivitySummary("");
      setFeedbackBanner({
        type: "success",
        text: `Logged ${focusedMinutesDelta} focused minutes. Streak & consistency updated.`,
      });
      void queryClient.invalidateQueries({
        queryKey: ["sprint-week", activeEnrollmentId],
      });
    },
    onError: (err) => {
      setFeedbackBanner({
        type: "error",
        text: err instanceof ApiError ? `${err.code}: ${err.message}` : "Activity log failed.",
      });
    },
  });

  const sprint = sprintQuery.data;
  const isFreeTier = sprint?.accessState.accessTier === "free";

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Weekly Sprint Planner
            </h1>
            <p className="font-mono text-xs text-on-surface-variant">
              Timezone: Asia/Dhaka ·{" "}
              {sprint
                ? `Week ${sprint.week.sprintWeekNumber} (${sprint.week.weekStartDate} → ${sprint.week.weekEndDate})`
                : "7-Day Study Board"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSchedule((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-high px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary/60"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Schedule</span>
            </button>

            <Link
              href={
                activeEnrollmentId
                  ? `/sprint/pauses?enrollmentId=${activeEnrollmentId}`
                  : "/sprint/pauses"
              }
              className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-high px-3.5 py-2 text-xs font-semibold text-on-surface hover:border-primary/60"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              <span>Manage Pauses</span>
            </Link>

            <button
              type="button"
              disabled={generateMutation.isPending || !activeEnrollmentId}
              onClick={() => generateMutation.mutate(true)}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>
                {generateMutation.isPending
                  ? "Generating..."
                  : "Generate / Refresh Week"}
              </span>
            </button>
          </div>
        </header>

        {isFreeTier ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-warning/40 bg-warning-container/40 p-4">
            <div className="flex items-center gap-2.5 text-on-warning-container">
              <Lock className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">
                  Free Diagnose Tier (Read-Only)
                </p>
                <p className="text-xs">
                  Generating sprints, adjusting schedule, and logging activity
                  require an active 3-Month Pass.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {feedbackBanner ? (
          <div
            role="status"
            className={`rounded-md border p-3 font-mono text-xs ${
              feedbackBanner.type === "success"
                ? "border-success/40 bg-success-container text-on-success-container"
                : "border-error/40 bg-error-container text-on-error-container"
            }`}
          >
            {feedbackBanner.text}
          </div>
        ) : null}

        {/* Schedule Preferences Drawer */}
        {showSchedule ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              scheduleMutation.mutate();
            }}
            className="flex flex-col gap-4 rounded-lg border border-primary/40 bg-surface-container p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-base font-semibold text-on-surface">
                Adjust Weekly Study Schedule
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">
                  Weekly Study Days: {weeklyStudyDays}
                </span>
                <input
                  type="range"
                  min={1}
                  max={7}
                  value={weeklyStudyDays}
                  onChange={(e) => setWeeklyStudyDays(Number(e.target.value))}
                  className="accent-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-on-surface-variant">
                  Preferred Pace
                </span>
                <select
                  value={preferredPace}
                  onChange={(e) =>
                    setPreferredPace(e.target.value as PreferredPace)
                  }
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-xs text-on-surface"
                >
                  <option value="relaxed">Relaxed</option>
                  <option value="standard">Standard</option>
                  <option value="intensive">Intensive</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSchedule(false)}
                className="rounded border border-outline-variant px-3 py-1.5 text-xs text-on-surface-variant"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={scheduleMutation.isPending}
                className="rounded bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary"
              >
                Save Schedule
              </button>
            </div>
          </form>
        ) : null}

        {/* Week Selector & Metrics */}
        {sprint ? (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-outline bg-surface-container p-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={sprint.week.sprintWeekNumber <= 1}
                onClick={() =>
                  setSelectedWeek(Math.max(1, sprint.week.sprintWeekNumber - 1))
                }
                className="rounded border border-outline-variant bg-surface-container-high px-2.5 py-1 font-mono text-xs text-on-surface disabled:opacity-40"
              >
                ← Prev Week
              </button>
              <span className="font-mono text-xs text-primary">
                Week {sprint.week.sprintWeekNumber}
              </span>
              <button
                type="button"
                onClick={() => setSelectedWeek(sprint.week.sprintWeekNumber + 1)}
                className="rounded border border-outline-variant bg-surface-container-high px-2.5 py-1 font-mono text-xs text-on-surface"
              >
                Next Week →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
              <span className="text-on-surface-variant">
                Active Days:{" "}
                <strong className="text-success tabular-nums">
                  {sprint.metrics.activeDaysCount}
                </strong>
              </span>
              <span className="text-on-surface-variant">
                Focused:{" "}
                <strong className="text-primary tabular-nums">
                  {sprint.metrics.totalFocusedMinutes} min
                </strong>
              </span>
              <span className="text-on-surface-variant">
                Completion:{" "}
                <strong className="text-on-surface tabular-nums">
                  {sprint.metrics.taskCompletionRatePercent}%
                </strong>
              </span>
            </div>
          </section>
        ) : null}

        {/* 7-Day Sprint Board */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {(sprint?.days ?? []).map((day) => (
            <article
              key={day.calendarDate}
              className={`flex flex-col justify-between gap-3 rounded-lg border p-4 ${
                day.isActiveDay
                  ? "border-success/50 bg-surface-container"
                  : "border-outline bg-surface-container"
              }`}
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-sm font-semibold text-on-surface">
                    {day.dayName}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    {day.calendarDate}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      day.dayType === "study"
                        ? "bg-primary-container text-on-primary-container"
                        : "bg-warning-container text-on-warning-container"
                    }`}
                  >
                    {day.dayType}
                  </span>
                  {day.isActiveDay ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-success">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  ) : null}
                </div>

                {day.plannedTasks.length > 0 ? (
                  <ul className="mt-1 flex flex-col gap-1.5">
                    {day.plannedTasks.map((task) => (
                      <li
                        key={task.taskId}
                        className="rounded border border-outline bg-surface p-2 text-xs"
                      >
                        <span className="block font-mono text-[10px] text-secondary">
                          {task.taskType}
                        </span>
                        <span className="text-on-surface">{task.title}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-2 text-xs text-on-surface-variant">
                    No planned tasks ({day.dayType}).
                  </p>
                )}
              </div>

              <footer className="flex items-center justify-between border-t border-outline pt-2.5 font-mono text-[11px] text-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {day.focusedMinutes}m
                </span>
                <span>
                  {day.completedTasksCount}/{day.totalTasksCount} tasks
                </span>
              </footer>
            </article>
          ))}
        </section>

        {/* Quick Log Activity Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            activityMutation.mutate();
          }}
          className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-base font-semibold text-on-surface">
              Log Today&apos;s Preparation Activity
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Focused Minutes (0–240)
              </span>
              <input
                type="number"
                min={0}
                max={240}
                value={focusedMinutesDelta}
                onChange={(e) =>
                  setFocusedMinutesDelta(Number(e.target.value))
                }
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-xs text-on-surface-variant">
                Activity Summary (optional)
              </span>
              <input
                type="text"
                maxLength={500}
                value={activitySummary}
                onChange={(e) => setActivitySummary(e.target.value)}
                placeholder="Completed SQL indexing review and 2 practice challenges"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={activityMutation.isPending || !activeEnrollmentId}
              className="rounded bg-primary px-5 py-2 text-xs font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
            >
              {activityMutation.isPending ? "Logging..." : "Log Activity"}
            </button>
          </div>
        </form>
      </div>
    </LearnerShell>
  );
}

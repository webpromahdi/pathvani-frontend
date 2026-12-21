"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  Bot,
  Briefcase,
  CalendarDays,
  Flame,
  Lock,
  Sparkles,
  Swords,
  Unlock,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import type {
  AiUsageResponse,
  Enrollment,
  ReadinessBreakdownResponse,
  SprintWeekResponse,
} from "@/types/api";

export default function LearnerDashboardPage() {
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<
    string | null
  >(null);

  const enrollmentsQuery = useQuery({
    queryKey: ["my-enrollments"],
    queryFn: async () => {
      const res = await apiRequest<Enrollment[]>("/enrollments/me");
      return res.data ?? [];
    },
  });

  const enrollments = enrollmentsQuery.data ?? [];
  const activeEnrollment =
    enrollments.find((e) => e.id === selectedEnrollmentId) ??
    enrollments[0] ??
    null;
  const enrollmentId = activeEnrollment?.id ?? null;

  const readinessQuery = useQuery({
    queryKey: ["readiness", enrollmentId],
    enabled: Boolean(enrollmentId),
    queryFn: async () => {
      const res = await apiRequest<ReadinessBreakdownResponse>(
        `/scoring/enrollments/${enrollmentId}/readiness`,
      );
      return res.data;
    },
  });

  const sprintQuery = useQuery({
    queryKey: ["current-sprint", enrollmentId],
    enabled: Boolean(enrollmentId),
    queryFn: async () => {
      const res = await apiRequest<SprintWeekResponse>(
        `/sprints/enrollments/${enrollmentId}/current`,
      );
      return res.data;
    },
  });

  const aiUsageQuery = useQuery({
    queryKey: ["ai-usage", activeEnrollment?.careerTrackId],
    enabled: Boolean(activeEnrollment?.careerTrackId),
    queryFn: async () => {
      const res = await apiRequest<AiUsageResponse>(
        `/ai-gateway/usage?careerTrackId=${activeEnrollment?.careerTrackId}`,
      );
      return res.data;
    },
  });

  const readinessScore =
    readinessQuery.data?.readinessScore ??
    Number(activeEnrollment?.readinessScore ?? 0);
  const preMentorScore =
    readinessQuery.data?.preMentorScore ??
    Number(activeEnrollment?.preMentorScore ?? 0);
  const mentorScore = readinessQuery.data?.mentorScore ?? null;
  const mockUnlocked =
    readinessQuery.data?.gates?.mockInterviewUnlocked ??
    activeEnrollment?.mockInterviewUnlocked ??
    false;
  const jobsUnlocked =
    readinessQuery.data?.gates?.verifiedJobsUnlocked ??
    activeEnrollment?.verifiedJobsUnlocked ??
    false;

  const todayView =
    sprintQuery.data?.days.find((d) => d.plannedTasks.length > 0) ??
    sprintQuery.data?.days[0] ??
    null;

  const quickModules = [
    {
      title: "Weekly Sprint Planner",
      desc: "7-day study board, pace & activity log",
      href: enrollmentId ? `/sprint?enrollmentId=${enrollmentId}` : "/sprint",
      icon: CalendarDays,
      status: "Active",
    },
    {
      title: "Diagnose & Skill Gap",
      desc: "Baseline diagnostic & temporary CV check",
      href: enrollmentId ? `/diagnose?enrollmentId=${enrollmentId}` : "/diagnose",
      icon: Sparkles,
      status: "Active",
    },
    {
      title: "Career Quest & Skill Map",
      desc: "Missions, Chapter Checkpoints & XP",
      href: enrollmentId ? `/quest?enrollmentId=${enrollmentId}` : "/quest",
      icon: Swords,
      status: "Training",
    },
    {
      title: "AI Coach & CV Studio",
      desc: "Role-grounded coaching & ATS notes",
      href: enrollmentId ? `/coach?enrollmentId=${enrollmentId}` : "/coach",
      icon: Bot,
      status: "AI Prep",
    },
    {
      title: "Peer Squad & Mock Rooms",
      desc: "Live 10-min peer interviews & credits",
      href: enrollmentId ? `/peer-interviews?enrollmentId=${enrollmentId}` : "/peer-interviews",
      icon: Users,
      status: "Peer",
    },
    {
      title: "Verified Jobs & Passport",
      desc: "Unlocks at 95/100 Readiness Score",
      href: enrollmentId ? `/jobs?enrollmentId=${enrollmentId}` : "/jobs",
      icon: Briefcase,
      status: "95+ Gate",
    },
  ];

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        {/* Header + Enrollment Switcher */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold tracking-tight text-on-surface md:text-3xl">
              Learner Command Center
            </h1>
            <p className="text-sm text-on-surface-variant">
              Track your Readiness Score, daily Sprint streak, and upcoming
              unlock gates.
            </p>
          </div>

          {enrollments.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-on-surface-variant">
                Enrollment:
              </span>
              <select
                aria-label="Select active enrollment"
                value={enrollmentId ?? ""}
                onChange={(e) => setSelectedEnrollmentId(e.target.value)}
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-1.5 font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
              >
                {enrollments.map((enr, idx) => (
                  <option key={enr.id} value={enr.id}>
                    Track #{idx + 1} · {enr.accessTier} ({enr.status})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </header>

        {!activeEnrollment && !enrollmentsQuery.isLoading ? (
          <section className="flex flex-col items-center gap-4 rounded-lg border border-outline bg-surface-container p-8 text-center">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Start Your First Career Track
            </h2>
            <p className="max-w-md text-sm text-on-surface-variant">
              Enroll in a Career Track and complete your free baseline
              diagnostic to populate your Readiness Score and Weekly Sprint.
            </p>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
            >
              <span>Choose Career Track</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        ) : (
          <>
            {/* Top KPI Strip */}
            <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Readiness Score Card */}
              <article className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs text-on-surface-variant">
                      Readiness Score
                    </span>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="font-mono text-3xl font-bold text-primary tabular-nums">
                        {readinessScore.toFixed(1)}
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">
                        / 100
                      </span>
                    </div>
                  </div>
                  <Award className="h-6 w-6 text-primary" />
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                      mockUnlocked
                        ? "bg-success-container text-on-success-container"
                        : "bg-warning-container text-on-warning-container"
                    }`}
                  >
                    {mockUnlocked ? (
                      <Unlock className="h-3 w-3" />
                    ) : (
                      <Lock className="h-3 w-3" />
                    )}
                    Mentor ({preMentorScore.toFixed(0)}/51)
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                      jobsUnlocked
                        ? "bg-success-container text-on-success-container"
                        : "bg-surface-container-high text-on-surface-variant border border-outline"
                    }`}
                  >
                    {jobsUnlocked ? (
                      <Unlock className="h-3 w-3" />
                    ) : (
                      <Lock className="h-3 w-3" />
                    )}
                    Jobs (95 req)
                  </span>
                </div>
                <p className="font-mono text-[11px] text-on-surface-variant">
                  Mentor Component:{" "}
                  {mentorScore !== null ? `${mentorScore} / 40` : "Pending"}
                </p>
              </article>

              {/* XP, Streak & Practice Credits */}
              <article className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs text-on-surface-variant">
                      Quest XP &amp; Streak
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-bold text-secondary tabular-nums">
                        {(activeEnrollment?.xpTotal ?? 0).toLocaleString()} XP
                      </span>
                    </div>
                  </div>
                  <Flame className="h-6 w-6 text-warning" />
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-outline pt-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] text-on-surface-variant">
                      Current Streak
                    </span>
                    <span className="text-on-surface tabular-nums">
                      {sprintQuery.data?.streak.currentStreak ??
                        activeEnrollment?.currentStreak ??
                        0}{" "}
                      days
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-on-surface-variant">
                      Practice Credits
                    </span>
                    <span className="text-primary tabular-nums">
                      {activeEnrollment?.practiceCredits ?? 3} / 5
                    </span>
                  </div>
                </div>
              </article>

              {/* Access Tier & AI Usage */}
              <article className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs text-on-surface-variant">
                      Access Tier
                    </span>
                    <div className="mt-1">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                          activeEnrollment?.accessTier === "paid_pass"
                            ? "bg-success-container text-on-success-container"
                            : "bg-warning-container text-on-warning-container"
                        }`}
                      >
                        {activeEnrollment?.accessTier === "paid_pass"
                          ? "3-Month Pass Active"
                          : "Free Diagnose Tier"}
                      </span>
                    </div>
                  </div>
                  <Bot className="h-6 w-6 text-primary" />
                </div>

                <div className="flex flex-col gap-1 border-t border-outline pt-3 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">
                      Daily AI Quota
                    </span>
                    <span className="text-on-surface tabular-nums">
                      {aiUsageQuery.data
                        ? `${aiUsageQuery.data.dailyUsed} / ${aiUsageQuery.data.dailyLimit}`
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">
                      Pass Expiry
                    </span>
                    <span className="text-on-surface tabular-nums">
                      {activeEnrollment?.passExpiresAt
                        ? new Date(
                            activeEnrollment.passExpiresAt,
                          ).toLocaleDateString()
                        : "Free tier"}
                    </span>
                  </div>
                </div>
              </article>
            </section>

            {/* Today's Sprint Strip */}
            <section className="flex flex-col gap-4 rounded-lg border border-primary/40 bg-surface-container p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    {sprintQuery.data
                      ? `Sprint Week ${sprintQuery.data.week.sprintWeekNumber} (${sprintQuery.data.week.weekStartDate} → ${sprintQuery.data.week.weekEndDate})`
                      : "Today's Sprint Plan"}
                  </h2>
                </div>
                <Link
                  href={
                    enrollmentId
                      ? `/sprint?enrollmentId=${enrollmentId}`
                      : "/sprint"
                  }
                  className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary/90"
                >
                  <span>Open Weekly Sprint</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {todayView ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-md border border-outline bg-surface p-3.5">
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      Focus Date
                    </span>
                    <p className="mt-1 font-mono text-sm text-on-surface">
                      {todayView.dayName} · {todayView.calendarDate}
                    </p>
                  </div>
                  <div className="rounded-md border border-outline bg-surface p-3.5">
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      Focused Minutes
                    </span>
                    <p className="mt-1 font-mono text-sm text-primary tabular-nums">
                      {todayView.focusedMinutes} min (
                      {todayView.isActiveDay ? "Active Day ✓" : "In Progress"})
                    </p>
                  </div>
                  <div className="rounded-md border border-outline bg-surface p-3.5">
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      Tasks Completed
                    </span>
                    <p className="mt-1 font-mono text-sm text-on-surface tabular-nums">
                      {todayView.completedTasksCount} /{" "}
                      {todayView.totalTasksCount}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  Open the Weekly Sprint Planner to generate your personalized
                  7-day preparation plan.
                </p>
              )}
            </section>

            {/* Quick-Access Grid */}
            <section className="flex flex-col gap-3">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Preparation Modules
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {quickModules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <Link
                      key={mod.title}
                      href={mod.href}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-outline bg-surface-container p-5 transition-colors hover:border-primary/50"
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="h-5 w-5 text-primary" />
                        <span className="rounded-full border border-outline bg-surface-container-high px-2.5 py-0.5 font-mono text-[11px] text-on-surface-variant">
                          {mod.status}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-headline text-base font-semibold text-on-surface">
                          {mod.title}
                        </h3>
                        <p className="mt-1 text-xs text-on-surface-variant">
                          {mod.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </LearnerShell>
  );
}

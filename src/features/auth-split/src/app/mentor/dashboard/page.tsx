"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { MentorShell } from "@/components/mentor-shell";
import { apiRequest } from "@/lib/api";
import type { AuthUser } from "@/types/api";

const MOCK_UPCOMING = [
  {
    id: "demo-interview-1",
    enrollmentId: "demo-enrollment-1",
    candidate: "Tanvir Hasan",
    track: "Backend Engineer (Node.js & Postgres)",
    time: "Today · 20:00–20:10 BDT",
    status: "scheduled",
  },
  {
    id: "demo-interview-2",
    enrollmentId: "demo-enrollment-2",
    candidate: "Nadia Rahman",
    track: "Backend Engineer (Node.js & Postgres)",
    time: "Tomorrow · 21:00–21:10 BDT",
    status: "scheduled",
  },
];

export default function MentorDashboardPage() {
  const meQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const res = await apiRequest<{ user: AuthUser }>("/auth/me");
      return res.data?.user;
    },
  });

  const profile = meQuery.data?.mentorProfile;
  const screening = profile?.screeningStatus ?? "approved";
  const calibration = profile?.calibrationStatus ?? "calibrated";
  const isReadyToHost = screening === "approved" && calibration === "calibrated";

  return (
    <MentorShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Mentor Command Dashboard
            </h1>
            <p className="text-xs text-on-surface-variant">
              Manage your upcoming 10-minute mock interviews and candidate
              evaluations.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded-full bg-success-container px-3 py-1 text-on-success-container">
              screening: {screening}
            </span>
            <span className="rounded-full bg-primary-container px-3 py-1 text-on-primary-container">
              calibration: {calibration}
            </span>
          </div>
        </header>

        {!isReadyToHost ? (
          <div className="flex items-center gap-2.5 rounded-md border border-warning/40 bg-warning-container/40 p-4 text-xs text-on-warning-container">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Live interview hosting is locked until your screeningStatus is{" "}
              <span className="font-mono">approved</span> and calibrationStatus
              is <span className="font-mono">calibrated</span>.
            </span>
          </div>
        ) : null}

        {/* KPI Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-lg border border-outline bg-surface-container p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-on-surface-variant">
                Upcoming Interviews
              </span>
              <CalendarClock className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-on-surface">
              2
            </p>
          </article>
          <article className="rounded-lg border border-outline bg-surface-container p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-on-surface-variant">
                Assigned Learners
              </span>
              <ShieldCheck className="h-4 w-4 text-secondary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-on-surface">
              6
            </p>
          </article>
          <article className="rounded-lg border border-outline bg-surface-container p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-on-surface-variant">
                Pending Scorecards
              </span>
              <ClipboardCheck className="h-4 w-4 text-warning" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-warning">1</p>
          </article>
          <article className="rounded-lg border border-outline bg-surface-container p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-on-surface-variant">
                Monthly Payout
              </span>
              <Wallet className="h-4 w-4 text-success" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-success">
              ৳14,000
            </p>
          </article>
        </section>

        {/* Upcoming Interviews */}
        <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Upcoming 10-Min Mock Interviews
            </h2>
            <Link
              href="/mentor/schedule"
              className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
            >
              Manage Availability
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            {MOCK_UPCOMING.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-outline bg-surface p-4"
              >
                <div>
                  <h3 className="text-sm font-semibold text-on-surface">
                    {item.candidate}
                  </h3>
                  <p className="font-mono text-xs text-on-surface-variant">
                    {item.track} · {item.time}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/mentor/learners/${item.enrollmentId}`}
                    className="rounded border border-outline-variant bg-surface-container-high px-3 py-1.5 text-xs font-semibold text-on-surface"
                  >
                    Prep Summary
                  </Link>
                  <Link
                    href={`/mentor/scorecards/${item.id}`}
                    className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
                  >
                    Open Scorecard
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </MentorShell>
  );
}

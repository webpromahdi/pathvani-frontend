"use client";

import { useQuery } from "@tanstack/react-query";
import { Calendar, Lock, Unlock, UserCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import type { Enrollment, ReadinessBreakdownResponse } from "@/types/api";

const MOCK_MENTOR_SLOTS = [
  {
    id: "slot-1",
    mentorName: "Rafiqul Islam",
    credentials: "Staff Backend Engineer · Calibrated",
    window: "2026-12-21 · 20:00–20:10 BDT",
  },
  {
    id: "slot-2",
    mentorName: "Nusrat Jahan",
    credentials: "Principal Platform Architect · Calibrated",
    window: "2026-12-22 · 21:00–21:10 BDT",
  },
];

export default function MentorMockBookingPage() {
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [bookedSlotId, setBookedSlotId] = useState<string | null>(null);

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

  const activeEnrollmentId =
    enrollmentId ?? enrollmentsQuery.data?.[0]?.id ?? null;

  const readinessQuery = useQuery({
    queryKey: ["readiness", activeEnrollmentId],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const res = await apiRequest<ReadinessBreakdownResponse>(
        `/scoring/enrollments/${activeEnrollmentId}/readiness`,
      );
      return res.data;
    },
  });

  const unlocked = readinessQuery.data?.gates.mockInterviewUnlocked ?? false;
  const preMentorScore = readinessQuery.data?.preMentorScore ?? 0;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Professional Mentor Mock Interviews
            </h1>
            <p className="font-mono text-xs text-on-surface-variant">
              Quota: 1 per week · 13 max per 3-Month Pass · 10 min live (no
              recordings)
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs ${
              unlocked
                ? "bg-success-container text-on-success-container"
                : "bg-warning-container text-on-warning-container"
            }`}
          >
            {unlocked ? (
              <Unlock className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            Pre-Mentor: {preMentorScore.toFixed(1)} / 51 req
          </span>
        </header>

        {!unlocked ? (
          <section className="flex flex-col items-center gap-4 rounded-lg border border-warning/40 bg-surface-container p-8 text-center">
            <Lock className="h-8 w-8 text-warning" />
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Mentor Mock Interviews Locked
            </h2>
            <p className="max-w-md text-sm text-on-surface-variant">
              You need at least{" "}
              <strong className="font-mono text-on-surface">51 / 60</strong>{" "}
              Pre-Mentor Score and all mandatory Chapter Checkpoints passed
              before booking a live mentor interview.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/quest"
                className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
              >
                Earn Points in Career Quest
              </Link>
              <Link
                href="/readiness"
                className="rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface"
              >
                View Readiness Breakdown
              </Link>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {MOCK_MENTOR_SLOTS.map((slot) => (
              <article
                key={slot.id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-6"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-primary">
                      <UserCheck className="h-4 w-4" />
                      slot_open
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-on-surface-variant">
                      <Calendar className="h-3.5 w-3.5" />
                      10 min
                    </span>
                  </div>
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    {slot.mentorName}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    {slot.credentials}
                  </p>
                  <p className="font-mono text-xs text-on-surface">
                    {slot.window}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setBookedSlotId(slot.id)}
                  className={`rounded px-4 py-2.5 text-sm font-semibold ${
                    bookedSlotId === slot.id
                      ? "bg-success text-on-success"
                      : "bg-primary text-on-primary hover:bg-primary/90"
                  }`}
                >
                  {bookedSlotId === slot.id
                    ? "Booked · Meeting Link Ready"
                    : "Book 10-Min Mock Interview"}
                </button>
              </article>
            ))}
          </section>
        )}
      </div>
    </LearnerShell>
  );
}

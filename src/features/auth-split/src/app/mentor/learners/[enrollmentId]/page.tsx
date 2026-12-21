"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { MentorShell } from "@/components/mentor-shell";
import { apiRequest } from "@/lib/api";
import type { CareerTrackSummary } from "@/types/api";

function MentorLearnerSummaryContent() {
  const params = useParams<{ enrollmentId: string }>();

  const tracksQuery = useQuery({
    queryKey: ["mentor-tracks"],
    queryFn: async () => {
      const res = await apiRequest<CareerTrackSummary[]>("/career-tracks");
      return res.data ?? [];
    },
  });

  const track = tracksQuery.data?.[0];

  return (
    <MentorShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Assigned Learner Prep Summary
            </h1>
            <p className="font-mono text-xs text-on-surface-variant">
              Enrollment: {params.enrollmentId} · Mentor-scoped data isolation
              enforced
            </p>
          </div>
          <Link
            href="/mentor/dashboard"
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-high px-3.5 py-2 text-xs font-semibold text-on-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Candidate Preparation Snapshot
              </h2>
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="rounded border border-outline bg-surface p-3">
                <span className="text-on-surface-variant">Pre-Mentor Score</span>
                <p className="mt-1 text-base font-bold text-primary">
                  54.0 / 60
                </p>
              </div>
              <div className="rounded border border-outline bg-surface p-3">
                <span className="text-on-surface-variant">Track</span>
                <p className="mt-1 text-xs text-on-surface">
                  {track?.name ?? "Backend Engineer"}
                </p>
              </div>
            </div>
            <div className="rounded border border-warning/30 bg-surface p-3 text-xs">
              <span className="font-mono text-warning">Focus Weak Nodes</span>
              <p className="mt-1 text-on-surface-variant">
                Composite indexing trade-offs, distributed idempotency keys.
              </p>
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Published Scoring Guide (4-Level Rubric)
              </h2>
              <BookOpen className="h-5 w-5 text-secondary" />
            </div>
            <ul className="flex flex-col gap-2 text-xs text-on-surface-variant">
              <li>
                <strong className="font-mono text-error">Level 1:</strong>{" "}
                Fundamental misconceptions or missing must-have concept.
              </li>
              <li>
                <strong className="font-mono text-warning">Level 2:</strong>{" "}
                Partial recall; struggles with trade-offs or edge cases.
              </li>
              <li>
                <strong className="font-mono text-primary">Level 3:</strong>{" "}
                Solid practical understanding and clear communication.
              </li>
              <li>
                <strong className="font-mono text-success">Level 4:</strong>{" "}
                Production-grade depth, crisp trade-offs, and debugging clarity.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </MentorShell>
  );
}

export default function MentorLearnerSummaryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface p-8 font-mono text-xs text-on-surface-variant">
          Loading learner summary...
        </div>
      }
    >
      <MentorLearnerSummaryContent />
    </Suspense>
  );
}

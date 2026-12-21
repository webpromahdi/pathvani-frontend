"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import type { DiagnosticReportResponse } from "@/types/api";

export default function DiagnosticReportPage() {
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEnrollmentId(params.get("enrollmentId"));
  }, []);

  const reportQuery = useQuery({
    queryKey: ["diagnose-report", enrollmentId],
    enabled: Boolean(enrollmentId),
    queryFn: async () => {
      const res = await apiRequest<DiagnosticReportResponse>(
        `/diagnose/enrollments/${enrollmentId}/report`,
      );
      return res.data;
    },
  });

  const report = reportQuery.data;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              AI Skill-Gap Report &amp; Initial Skill Map
            </h1>
            <p className="text-xs text-on-surface-variant">
              Personalized baseline assessment and priority recommendations.
            </p>
          </div>
          {report ? (
            <div className="rounded-lg border border-primary/40 bg-primary-container px-4 py-2 text-right">
              <span className="block font-mono text-[11px] text-on-primary-container">
                Baseline Score
              </span>
              <span className="font-mono text-2xl font-bold text-primary tabular-nums">
                {report.score} / 100
              </span>
            </div>
          ) : null}
        </header>

        {reportQuery.isLoading ? (
          <div className="rounded-lg border border-outline bg-surface-container p-8 text-center font-mono text-xs text-on-surface-variant">
            Loading AI Skill-Gap Report...
          </div>
        ) : !report ? (
          <div className="rounded-lg border border-outline bg-surface-container p-8 text-center">
            <p className="text-sm text-on-surface-variant">
              No evaluated diagnostic report found for this enrollment yet.
            </p>
            <Link
              href={
                enrollmentId
                  ? `/diagnose?enrollmentId=${enrollmentId}`
                  : "/diagnose"
              }
              className="mt-4 inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
            >
              Return to Diagnose Hub
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Summary */}
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <article className="rounded-lg border border-success/40 bg-surface-container p-5">
                <span className="font-mono text-xs text-success">
                  Key Strength
                </span>
                <p className="mt-2 text-sm text-on-surface">
                  {report.strength}
                </p>
              </article>
              <article className="rounded-lg border border-warning/40 bg-surface-container p-5">
                <span className="font-mono text-xs text-warning">
                  Primary Improvement Point
                </span>
                <p className="mt-2 text-sm text-on-surface">
                  {report.improvementPoint}
                </p>
              </article>
            </section>

            {/* 4-Quadrant Skill-Gap Breakdown */}
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <article className="rounded-lg border border-outline bg-surface-container p-5">
                <h2 className="font-headline text-base font-semibold text-success">
                  Verified Strengths
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-xs text-on-surface-variant">
                  {report.skillGapReport.strengths.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="rounded-lg border border-outline bg-surface-container p-5">
                <h2 className="font-headline text-base font-semibold text-warning">
                  Weak Concepts
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-xs text-on-surface-variant">
                  {report.skillGapReport.weakConcepts.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </article>

              <article className="rounded-lg border border-outline bg-surface-container p-5">
                <h2 className="font-headline text-base font-semibold text-error">
                  Missing Knowledge
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-xs text-on-surface-variant">
                  {report.skillGapReport.missingKnowledge.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </article>

              <article className="rounded-lg border border-outline bg-surface-container p-5">
                <h2 className="font-headline text-base font-semibold text-primary">
                  Recommended Priorities
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-xs text-on-surface-variant">
                  {report.skillGapReport.recommendedPriorities.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </article>
            </section>

            {/* Conversion Banner */}
            <section className="flex flex-col items-start justify-between gap-4 rounded-lg border border-secondary/50 bg-surface-container p-6 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-secondary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Next Stage: 02 Train
                </span>
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Unlock Your Personalized Weekly Sprint &amp; Career Quest
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Upgrade to the 3-Month Pass for Weekly Sprints, AI Coach,
                  Peer Squads, and live Mentor Mock Interviews.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
                >
                  <span>Go to Learner Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </div>
        )}
      </div>
    </LearnerShell>
  );
}

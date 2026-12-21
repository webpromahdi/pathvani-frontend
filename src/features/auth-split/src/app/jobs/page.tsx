"use client";

import { useQuery } from "@tanstack/react-query";
import { Briefcase, Lock, MapPin, Unlock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import type { Enrollment, ReadinessBreakdownResponse } from "@/types/api";

const MOCK_JOBS = [
  {
    id: "job-1",
    company: "Pathao Tech",
    title: "Junior Backend Engineer (Node.js & PostgreSQL)",
    employmentType: "full_time",
    workMode: "hybrid",
    location: "Dhaka, Bangladesh",
    salaryMinBdt: 55000,
    salaryMaxBdt: 80000,
    deadline: "2027-01-15",
    requiredSkills: ["Node.js", "PostgreSQL", "REST APIs", "Redis"],
  },
  {
    id: "job-2",
    company: "bKash Engineering",
    title: "Associate Platform Engineer",
    employmentType: "full_time",
    workMode: "onsite",
    location: "Dhaka, Bangladesh",
    salaryMinBdt: 65000,
    salaryMaxBdt: 95000,
    deadline: "2027-01-25",
    requiredSkills: ["TypeScript", "SQL Indexing", "Distributed Systems"],
  },
];

export default function VerifiedJobsPage() {
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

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

  const unlocked = readinessQuery.data?.gates.verifiedJobsUnlocked ?? false;
  const readiness = readinessQuery.data?.readinessScore ?? 0;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Verified Jobs &amp; Applications
            </h1>
            <p className="text-xs text-on-surface-variant">
              Verified Jobs are always free for qualified candidates (95
              Readiness Score to unlock, 90 to maintain).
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
            Readiness: {readiness.toFixed(1)} / 95 req
          </span>
        </header>

        {!unlocked ? (
          <section className="flex flex-col items-center gap-4 rounded-lg border border-warning/40 bg-surface-container p-8 text-center">
            <Lock className="h-8 w-8 text-warning" />
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Verified Jobs Gate Not Met
            </h2>
            <p className="max-w-md text-sm text-on-surface-variant">
              Reach a Readiness Score of{" "}
              <strong className="font-mono text-on-surface">95 / 100</strong>{" "}
              with at least 3 qualifying mentor mock interviews to unlock direct
              1-click Passport applications.
            </p>
            <div className="flex gap-3">
              <Link
                href="/readiness"
                className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
              >
                View Readiness Breakdown
              </Link>
              <Link
                href="/passport"
                className="rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface"
              >
                Preview Passport
              </Link>
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {MOCK_JOBS.map((job) => {
              const applied = appliedIds.includes(job.id);
              return (
                <article
                  key={job.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-6"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-primary">
                        <Briefcase className="h-3.5 w-3.5" />
                        {job.company} · Verified
                      </span>
                      <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 font-mono text-[11px] text-on-surface-variant">
                        {job.workMode} · {job.employmentType}
                      </span>
                    </div>
                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                      {job.title}
                    </h2>
                    <p className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </p>
                    <p className="font-mono text-xs text-success">
                      ৳{job.salaryMinBdt.toLocaleString()} – ৳
                      {job.salaryMaxBdt.toLocaleString()} BDT
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.requiredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded border border-outline bg-surface px-2 py-0.5 font-mono text-[11px] text-on-surface-variant"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={applied}
                    onClick={() => setAppliedIds((prev) => [...prev, job.id])}
                    className={`rounded px-4 py-2.5 text-sm font-semibold ${
                      applied
                        ? "bg-success-container text-on-success-container"
                        : "bg-primary text-on-primary hover:bg-primary/90"
                    }`}
                  >
                    {applied
                      ? "Applied with Readiness Passport ✓"
                      : "Apply with Readiness Passport"}
                  </button>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </LearnerShell>
  );
}

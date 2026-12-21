"use client";

import { useQuery } from "@tanstack/react-query";
import { Award, Lock, Unlock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import type {
  Enrollment,
  LedgerEventType,
  ReadinessBreakdownResponse,
  ScoreLedgerItem,
} from "@/types/api";

const EVENT_TYPES: LedgerEventType[] = [
  "diagnostic",
  "quest_mission",
  "chapter_checkpoint",
  "daily_quest",
  "active_day",
  "peer_scorecard",
  "mentor_scorecard",
  "scorecard_correction",
  "freshness_decay",
  "freshness_restore",
];

export default function ReadinessLedgerPage() {
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [eventFilter, setEventFilter] = useState<LedgerEventType | "">("");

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
        `/scoring/enrollments/${activeEnrollmentId}/readiness?historyLimit=30`,
      );
      return res.data;
    },
  });

  const ledgerQuery = useQuery({
    queryKey: ["score-ledger", activeEnrollmentId, eventFilter],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const q = eventFilter ? `&eventType=${eventFilter}` : "";
      const res = await apiRequest<ScoreLedgerItem[]>(
        `/scoring/enrollments/${activeEnrollmentId}/ledger?page=1&limit=25${q}`,
      );
      return res.data ?? [];
    },
  });

  const r = readinessQuery.data;
  const practiceScore = r?.components?.practiceScore ?? 0;
  const peerScore = r?.components?.peerScore ?? 0;
  const mentorScore = r?.components?.mentorScore ?? 0;
  const preMentor = r?.preMentorScore ?? 0;
  const total = r?.readinessScore ?? 0;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Readiness Score &amp; Append-Only Ledger
            </h1>
            <p className="text-xs text-on-surface-variant">
              Track your weighted Readiness breakdown, unlock gates, and score
              history.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary-container px-4 py-2">
            <Award className="h-5 w-5 text-primary" />
            <span className="font-mono text-xl font-bold text-primary tabular-nums">
              {total.toFixed(1)} / 100
            </span>
          </div>
        </header>

        {/* Formula Bar & Gates */}
        <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-headline text-base font-semibold text-on-surface">
              Weighted Breakdown (45% Practice + 15% Peer + 40% Mentor)
            </span>
            <span className="font-mono text-xs text-on-surface-variant">
              Pre-Mentor: {preMentor.toFixed(1)} / 60
            </span>
          </div>

          <div className="flex h-3.5 w-full overflow-hidden rounded-full border border-outline bg-surface-container-high">
            <div
              className="h-full bg-primary"
              style={{ width: `${Math.min(45, practiceScore)}%` }}
            />
            <div
              className="h-full bg-secondary"
              style={{ width: `${Math.min(15, peerScore)}%` }}
            />
            <div
              className="h-full bg-success"
              style={{ width: `${Math.min(40, mentorScore ?? 0)}%` }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between rounded-md border border-outline bg-surface p-4">
              <div>
                <span className="font-mono text-xs text-on-surface-variant">
                  Gate 1 · Mentor Mock Interviews
                </span>
                <p className="mt-1 text-sm font-semibold text-on-surface">
                  Requires 51 / 60 Pre-Mentor + All Checkpoints
                </p>
              </div>
              <Link
                href={
                  activeEnrollmentId
                    ? `/mentor-interviews?enrollmentId=${activeEnrollmentId}`
                    : "/mentor-interviews"
                }
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs ${
                  r?.gates.mockInterviewUnlocked
                    ? "bg-success-container text-on-success-container"
                    : "bg-warning-container text-on-warning-container"
                }`}
              >
                {r?.gates.mockInterviewUnlocked ? (
                  <Unlock className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                {r?.gates.mockInterviewUnlocked ? "Book Mentor" : "Locked"}
              </Link>
            </div>

            <div className="flex items-center justify-between rounded-md border border-outline bg-surface p-4">
              <div>
                <span className="font-mono text-xs text-on-surface-variant">
                  Gate 2 · Verified Jobs
                </span>
                <p className="mt-1 text-sm font-semibold text-on-surface">
                  95 Initial Unlock / 90 Continued Retention
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs ${
                  r?.gates.verifiedJobsUnlocked
                    ? "bg-success-container text-on-success-container"
                    : "border border-outline bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {r?.gates.verifiedJobsUnlocked ? (
                  <Unlock className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                {r?.gates.verifiedJobsUnlocked ? "Unlocked" : "Locked"}
              </span>
            </div>
          </div>
        </section>

        {/* Append-Only Score Ledger */}
        <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Append-Only Score Ledger
              </h2>
              <p className="text-xs text-on-surface-variant">
                Immutable audit trail — corrections are appended as new{" "}
                <span className="font-mono">scorecard_correction</span> entries.
              </p>
            </div>

            <select
              aria-label="Filter by ledger event type"
              value={eventFilter}
              onChange={(e) =>
                setEventFilter(e.target.value as LedgerEventType | "")
              }
              className="rounded border border-outline-variant bg-surface-container-high px-3 py-1.5 font-mono text-xs text-on-surface"
            >
              <option value="">All Event Types</option>
              {EVENT_TYPES.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-outline text-on-surface-variant">
                  <th className="py-2.5 pr-4">Timestamp</th>
                  <th className="py-2.5 pr-4">Event Type</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5 pr-4">Delta</th>
                  <th className="py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody>
                {(ledgerQuery.data ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-on-surface-variant"
                    >
                      No ledger entries recorded yet for this filter.
                    </td>
                  </tr>
                ) : (
                  (ledgerQuery.data ?? []).map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-outline/60 text-on-surface"
                    >
                      <td className="py-2.5 pr-4 text-on-surface-variant">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded bg-surface-container-high px-2 py-0.5 text-primary">
                          {entry.eventType}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {entry.normalizedScore}
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums text-success">
                        {Number(entry.pointsDelta) >= 0
                          ? `+${entry.pointsDelta}`
                          : entry.pointsDelta}
                      </td>
                      <td className="py-2.5 text-on-surface-variant">
                        {entry.evidence?.summary ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </LearnerShell>
  );
}

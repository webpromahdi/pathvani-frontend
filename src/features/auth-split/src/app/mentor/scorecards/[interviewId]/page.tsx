"use client";

import { AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MentorShell } from "@/components/mentor-shell";

const CRITERIA = [
  { key: "architecture", name: "System & API Design", weight: 0.4 },
  { key: "data", name: "Data Modeling & Indexing", weight: 0.35 },
  { key: "communication", name: "Technical Explanation", weight: 0.25 },
];

function MentorScorecardContent() {
  const params = useParams<{ interviewId: string }>();
  const [levels, setLevels] = useState<Record<string, 1 | 2 | 3 | 4>>({
    architecture: 3,
    data: 3,
    communication: 4,
  });
  const [strength, setStrength] = useState("");
  const [improvementPoint, setImprovementPoint] = useState("");
  const [assessmentNote, setAssessmentNote] = useState("");
  const [privateDeliveryFeedback, setPrivateDeliveryFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [correctionReason, setCorrectionReason] = useState("");
  const [corrected, setCorrected] = useState(false);

  const overallNormalized = CRITERIA.reduce((acc, c) => {
    const lvl = levels[c.key] ?? 3;
    return acc + (lvl / 4) * 100 * c.weight;
  }, 0);

  return (
    <MentorShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Mentor Scorecard Submission
            </h1>
            <p className="font-mono text-xs text-on-surface-variant">
              Interview: {params.interviewId} · Append-only once submitted
            </p>
          </div>
          <div className="rounded-lg border border-primary/40 bg-primary-container px-4 py-2 font-mono text-lg font-bold text-primary tabular-nums">
            {overallNormalized.toFixed(1)} / 100
          </div>
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex flex-col gap-5 rounded-lg border border-outline bg-surface-container p-6"
        >
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Criteria Rubric (Levels 1–4)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {CRITERIA.map((c) => (
              <div
                key={c.key}
                className="flex flex-col gap-2 rounded border border-outline bg-surface p-4"
              >
                <span className="text-xs font-semibold text-on-surface">
                  {c.name}
                </span>
                <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
                  {([1, 2, 3, 4] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        setLevels((prev) => ({ ...prev, [c.key]: lvl }))
                      }
                      className={`rounded border py-1.5 ${
                        levels[c.key] === lvl
                          ? "border-primary bg-primary text-on-primary font-bold"
                          : "border-outline-variant bg-surface-container-high text-on-surface-variant"
                      }`}
                    >
                      L{lvl}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">Strength</span>
              <input
                type="text"
                required
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="Strong grasp of transactional boundaries"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Improvement Point
              </span>
              <input
                type="text"
                required
                value={improvementPoint}
                onChange={(e) => setImprovementPoint(e.target.value)}
                placeholder="Clarify failure recovery under network partitions"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs text-on-surface-variant">
              Assessment Note (Included in Evidence)
            </span>
            <textarea
              rows={2}
              required
              value={assessmentNote}
              onChange={(e) => setAssessmentNote(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-high p-3 text-sm text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs text-warning">
              Private Delivery Feedback (Candidate-only — never shown to
              recruiters)
            </span>
            <textarea
              rows={2}
              value={privateDeliveryFeedback}
              onChange={(e) => setPrivateDeliveryFeedback(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-high p-3 text-sm text-on-surface"
            />
          </label>

          <div className="flex items-center justify-between gap-4 border-t border-outline pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-warning">
              <AlertTriangle className="h-4 w-4" />
              Append-only once submitted.
            </span>
            <button
              type="submit"
              className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
            >
              Submit Scorecard
            </button>
          </div>
        </form>

        {submitted ? (
          <section className="flex flex-col gap-4 rounded-lg border border-success/40 bg-surface-container p-6">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-mono text-sm font-semibold">
                Scorecard Recorded (Append-Only)
              </span>
            </div>

            <div className="flex flex-wrap items-end gap-3 border-t border-outline pt-4">
              <label className="flex flex-1 flex-col gap-1 min-w-[220px]">
                <span className="text-xs text-on-surface-variant">
                  Issue Audit-Logged Scorecard Correction (`supersedesId`)
                </span>
                <input
                  type="text"
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  placeholder="Mandatory correctionReason..."
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-xs text-on-surface"
                />
              </label>
              <button
                type="button"
                disabled={correctionReason.trim().length < 5}
                onClick={() => setCorrected(true)}
                className="rounded bg-warning px-4 py-2 text-xs font-semibold text-on-warning disabled:opacity-50"
              >
                Append Correction
              </button>
            </div>

            {corrected ? (
              <p className="font-mono text-xs text-on-success-container">
                New scorecard correction appended (`supersedesId` linked,
                audit-logged).
              </p>
            ) : null}
          </section>
        ) : null}
      </div>
    </MentorShell>
  );
}

export default function MentorScorecardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface p-8 font-mono text-xs text-on-surface-variant">
          Loading scorecard...
        </div>
      }
    >
      <MentorScorecardContent />
    </Suspense>
  );
}

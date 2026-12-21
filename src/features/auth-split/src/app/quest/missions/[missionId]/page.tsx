"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import { MOCK_QUEST_MISSIONS } from "@/lib/mock-quest";

type MissionStage = "brief" | "discover" | "challenge" | "feedback" | "next";

function QuestMissionRunnerContent() {
  const params = useParams<{ missionId: string }>();
  const router = useRouter();
  const mission =
    MOCK_QUEST_MISSIONS.find((m) => m.id === params.missionId) ??
    MOCK_QUEST_MISSIONS[0];

  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [stage, setStage] = useState<MissionStage>("brief");
  const [answer, setAnswer] = useState("");
  const [usedHint, setUsedHint] = useState(false);
  const [usedWorkedExample, setUsedWorkedExample] = useState(false);
  const [evaluated, setEvaluated] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setEnrollmentId(q.get("enrollmentId"));
  }, []);

  const logActivityMutation = useMutation({
    mutationFn: async () => {
      if (!enrollmentId) return null;
      return apiRequest(`/sprints/enrollments/${enrollmentId}/activity`, {
        method: "POST",
        body: JSON.stringify({
          focusedMinutesDelta: 15,
          completedTaskType:
            mission.missionType === "standard"
              ? "quest_mission"
              : mission.missionType === "review"
                ? "targeted_review"
                : mission.missionType,
          completedTaskTitle: mission.title,
        }),
      });
    },
    onSuccess: () => {
      router.push(
        enrollmentId ? `/quest?enrollmentId=${enrollmentId}` : "/quest",
      );
    },
  });

  const isIndependent = !usedHint && !usedWorkedExample;
  const challenge = mission.content.challenges[0];

  const handleEvaluate = () => {
    setEvaluated(true);
    setStage("feedback");
  };

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-secondary-container px-2.5 py-0.5 font-mono text-[11px] text-on-secondary-container">
                {mission.missionType} · v{mission.contentVersion}
              </span>
              <span className="font-mono text-xs text-primary">
                +{mission.maxXp} XP
              </span>
            </div>
            <h1 className="font-headline text-2xl font-bold text-on-surface">
              {mission.title}
            </h1>
          </div>

          <Link
            href={enrollmentId ? `/quest?enrollmentId=${enrollmentId}` : "/quest"}
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-high px-3.5 py-2 text-xs font-semibold text-on-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Quest Map
          </Link>
        </header>

        {/* 5-Stage Stepper */}
        <div className="grid grid-cols-5 gap-1 rounded-md border border-outline bg-surface-container-high p-1 font-mono text-xs">
          {(
            [
              { id: "brief", label: "1. Brief" },
              { id: "discover", label: "2. Discover" },
              { id: "challenge", label: "3. Challenge" },
              { id: "feedback", label: "4. Feedback" },
              { id: "next", label: "5. Next" },
            ] as Array<{ id: MissionStage; label: string }>
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStage(s.id)}
              className={`rounded px-2 py-2 text-center transition-colors ${
                stage === s.id
                  ? "bg-primary text-on-primary font-semibold"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {!isIndependent ? (
          <div className="flex items-center gap-2.5 rounded-md border border-warning/40 bg-warning-container/40 p-3 text-xs text-on-warning-container">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Hint or worked example viewed (<span className="font-mono">isIndependent: false</span>) — this attempt is excluded from Mastery scoring.
            </span>
          </div>
        ) : null}

        {stage === "brief" ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              A. Mission Brief
            </h2>
            <p className="text-sm text-on-surface-variant">
              {mission.content.missionBrief}
            </p>
            <div>
              <button
                type="button"
                onClick={() =>
                  setStage(mission.content.discoverStage ? "discover" : "challenge")
                }
                className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
              >
                Continue
              </button>
            </div>
          </section>
        ) : null}

        {stage === "discover" && mission.content.discoverStage ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-secondary" />
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                B. Discover the Concept
              </h2>
            </div>
            <p className="text-sm text-on-surface">
              {mission.content.discoverStage.definition}
            </p>
            <ul className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
              {mission.content.discoverStage.keyPrinciples.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
            {mission.content.discoverStage.example ? (
              <pre className="overflow-x-auto rounded border border-outline bg-surface p-3 font-mono text-xs text-primary">
                {mission.content.discoverStage.example}
              </pre>
            ) : null}
            <div>
              <button
                type="button"
                onClick={() => setStage("challenge")}
                className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
              >
                Proceed to Challenge
              </button>
            </div>
          </section>
        ) : null}

        {stage === "challenge" && challenge ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-primary">
                C. Interactive Challenge · {challenge.challengeType}
              </span>
            </div>
            <p className="text-sm font-medium text-on-surface">
              {challenge.prompt}
            </p>

            <textarea
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your technical explanation..."
              className="w-full rounded border border-outline-variant bg-surface-container-high p-3 font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-3">
              {challenge.hint ? (
                <button
                  type="button"
                  onClick={() => setUsedHint(true)}
                  className="inline-flex items-center gap-1.5 rounded border border-warning/40 bg-warning-container/40 px-3 py-2 text-xs font-medium text-on-warning-container"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Use Hint
                </button>
              ) : null}
              {challenge.workedExample ? (
                <button
                  type="button"
                  onClick={() => setUsedWorkedExample(true)}
                  className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-xs font-medium text-on-surface-variant"
                >
                  View Worked Example
                </button>
              ) : null}
              <button
                type="button"
                disabled={answer.trim().length < 5}
                onClick={handleEvaluate}
                className="ml-auto inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                Submit for AI Feedback
              </button>
            </div>

            {usedHint && challenge.hint ? (
              <div className="rounded border border-warning/30 bg-surface p-3 text-xs text-on-warning-container">
                <strong>Hint:</strong> {challenge.hint}
              </div>
            ) : null}
            {usedWorkedExample && challenge.workedExample ? (
              <div className="rounded border border-outline bg-surface p-3 text-xs text-on-surface-variant">
                <strong>Worked Example:</strong> {challenge.workedExample}
              </div>
            ) : null}
          </section>
        ) : null}

        {stage === "feedback" ? (
          <section className="flex flex-col gap-4 rounded-lg border border-success/40 bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                D. Immediate AI Feedback
              </h2>
              <span className="font-mono text-xl font-bold text-success">
                {evaluated ? "88 / 100" : "Preview"}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded border border-success/30 bg-surface p-3 text-xs">
                <span className="font-mono text-success">
                  Correctly Explained
                </span>
                <p className="mt-1 text-on-surface-variant">
                  Clear reasoning around equality-first filtering and server-side
                  enforcement.
                </p>
              </div>
              <div className="rounded border border-warning/30 bg-surface p-3 text-xs">
                <span className="font-mono text-warning">Improvement Point</span>
                <p className="mt-1 text-on-surface-variant">
                  Include concrete edge-case trade-offs and cardinality notes.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="font-mono text-xs text-on-surface-variant">
                XP Earned: {isIndependent ? mission.maxXp : 0}
              </span>
              <button
                type="button"
                onClick={() => setStage("next")}
                className="rounded bg-primary px-5 py-2 text-sm font-semibold text-on-primary"
              >
                Continue to Next Step
              </button>
            </div>
          </section>
        ) : null}

        {stage === "next" ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                E. Progress &amp; Next Step
              </h2>
            </div>
            <p className="text-sm text-on-surface-variant">
              Log this mission to your active Weekly Sprint to increment your
              focused minutes and daily streak.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => logActivityMutation.mutate()}
                disabled={logActivityMutation.isPending}
                className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
              >
                {logActivityMutation.isPending
                  ? "Logging..."
                  : "Complete & Log Sprint Activity"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnswer("");
                  setEvaluated(false);
                  setStage("challenge");
                }}
                className="rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface"
              >
                Retry Challenge
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </LearnerShell>
  );
}

export default function QuestMissionRunnerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface p-8 font-mono text-xs text-on-surface-variant">
          Loading mission...
        </div>
      }
    >
      <QuestMissionRunnerContent />
    </Suspense>
  );
}

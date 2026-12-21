"use client";

import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Save, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type { DiagnosticStatusResponse } from "@/types/api";

type Stage = "brief" | "challenge" | "review";

export default function DiagnosticRunnerPage() {
  const router = useRouter();
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("brief");
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [cvText, setCvText] = useState("");
  const [sessionData, setSessionData] =
    useState<DiagnosticStatusResponse | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const startMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest<DiagnosticStatusResponse>(
        `/diagnose/enrollments/${id}/start`,
        { method: "POST" },
      );
      return res.data;
    },
    onSuccess: (data) => {
      if (data) {
        setSessionData(data);
        if (data.attempt?.responses) {
          setResponses(data.attempt.responses);
        }
        if (data.attempt?.currentStage) {
          setStage(data.attempt.currentStage);
        }
      }
      setErrorMsg(null);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Failed to start diagnostic.",
      );
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("enrollmentId");
    if (id) {
      setEnrollmentId(id);
      startMutation.mutate(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draftMutation = useMutation({
    mutationFn: async () => {
      if (!enrollmentId) throw new Error("Missing enrollmentId");
      return apiRequest(`/diagnose/enrollments/${enrollmentId}/draft`, {
        method: "PATCH",
        body: JSON.stringify({
          responses,
          currentStage: stage,
        }),
      });
    },
    onSuccess: () => {
      setStatusNotice(`Draft saved · stage: ${stage}`);
      setErrorMsg(null);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Failed to save draft.",
      );
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!enrollmentId) throw new Error("Missing enrollmentId");
      return apiRequest(`/diagnose/enrollments/${enrollmentId}/submit`, {
        method: "POST",
        body: JSON.stringify({
          responses,
          ...(cvText.trim().length >= 10 ? { cvText: cvText.trim() } : {}),
        }),
      });
    },
    onSuccess: () => {
      router.push(`/diagnose/report?enrollmentId=${enrollmentId}`);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Submission failed.",
      );
    },
  });

  const challenges = sessionData?.mission?.content?.challenges ?? [];
  const missionBrief =
    sessionData?.mission?.content?.missionBrief ??
    "Answer each challenge concisely. Focus on explaining trade-offs and core concepts clearly.";

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface">
              {sessionData?.mission?.title ?? "Diagnostic Assessment Runner"}
            </h1>
            <p className="text-xs text-on-surface-variant">
              Your progress is saved as you work through each stage.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(["brief", "challenge", "review"] as Stage[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStage(s)}
                className={`rounded-md border px-3 py-1.5 font-mono text-xs capitalize ${
                  stage === s
                    ? "border-primary/50 bg-primary-container text-on-primary-container"
                    : "border-outline bg-surface-container text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </header>

        {statusNotice ? (
          <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success-container px-3.5 py-2 font-mono text-xs text-on-success-container">
            <CheckCircle2 className="h-4 w-4" />
            <span>{statusNotice}</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-md border border-error/40 bg-error-container p-3 font-mono text-xs text-on-error-container"
          >
            {errorMsg}
          </div>
        ) : null}

        {startMutation.isPending ? (
          <div className="rounded-lg border border-outline bg-surface-container p-8 text-center font-mono text-xs text-on-surface-variant">
            Loading diagnostic mission...
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {stage === "brief" ? (
              <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Mission Brief
                </h2>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  {missionBrief}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setStage("challenge")}
                    className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
                  >
                    Begin Challenges ({challenges.length})
                  </button>
                </div>
              </section>
            ) : null}

            {stage === "challenge" ? (
              <section className="flex flex-col gap-5">
                {challenges.map((ch, idx) => (
                  <article
                    key={ch.id}
                    className="flex flex-col gap-3 rounded-lg border border-outline bg-surface-container p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-primary">
                        Challenge {idx + 1} · {ch.challengeType}
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">
                        maxPoints: {ch.maxPoints}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-on-surface">
                      {ch.prompt}
                    </p>

                    {ch.options && ch.options.length > 0 ? (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {ch.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setResponses((prev) => ({
                                ...prev,
                                [ch.id]: opt,
                              }))
                            }
                            className={`rounded-md border p-3 text-left text-xs transition-colors ${
                              responses[ch.id] === opt
                                ? "border-primary bg-primary-container text-on-primary-container"
                                : "border-outline bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        maxLength={4000}
                        value={responses[ch.id] ?? ""}
                        onChange={(e) =>
                          setResponses((prev) => ({
                            ...prev,
                            [ch.id]: e.target.value,
                          }))
                        }
                        placeholder="Write your technical explanation or code analysis..."
                        className="w-full rounded border border-outline-variant bg-surface-container-high p-3 font-mono text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    )}
                  </article>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={
                      draftMutation.isPending ||
                      Object.keys(responses).length === 0
                    }
                    onClick={() => draftMutation.mutate()}
                    className="inline-flex items-center gap-2 rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface hover:border-primary/60 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>
                      {draftMutation.isPending ? "Saving..." : "Save Draft"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStage("review")}
                    className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
                  >
                    Continue to Review &amp; Submit
                  </button>
                </div>
              </section>
            ) : null}

            {stage === "review" ? (
              <section className="flex flex-col gap-5 rounded-lg border border-outline bg-surface-container p-6">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Review &amp; Optional CV Text
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Answered {Object.keys(responses).length} of{" "}
                  {challenges.length} challenges. Optionally paste CV summary text
                  below for AI skill-gap correlation.
                </p>

                <textarea
                  rows={5}
                  maxLength={20000}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Optional: paste CV / experience summary text (min 10 chars if provided)..."
                  className="w-full rounded border border-outline-variant bg-surface-container-high p-3 font-mono text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStage("challenge")}
                    className="rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface"
                  >
                    Back to Challenges
                  </button>

                  <button
                    type="button"
                    disabled={submitMutation.isPending}
                    onClick={() => submitMutation.mutate()}
                    className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {submitMutation.isPending
                        ? "Evaluating against Role Knowledge Pack..."
                        : "Submit Diagnostic for AI Evaluation"}
                    </span>
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </LearnerShell>
  );
}

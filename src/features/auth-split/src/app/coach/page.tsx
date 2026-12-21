"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Bot, FileText, Send, Sparkles, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import type { AiUsageResponse, Enrollment } from "@/types/api";

interface CoachMessage {
  id: string;
  sender: "user" | "coach";
  text: string;
  suggestedActions?: string[];
}

export default function AiCoachAndCvStudioPage() {
  const [tab, setTab] = useState<"coach" | "cv">("coach");
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: "init",
      sender: "coach",
      text: "Ask me about your weak skill nodes, interview framing, or how to adjust this week's Sprint.",
      suggestedActions: [
        "Practice PostgreSQL composite indexing",
        "Review Chapter Checkpoint: Auth & RBAC",
      ],
    },
  ]);
  const [cvAnalyzed, setCvAnalyzed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEnrollmentId(params.get("enrollmentId"));
  }, []);

  const enrollmentsQuery = useQuery({
    queryKey: ["my-enrollments"],
    queryFn: async () => {
      const res = await apiRequest<Enrollment[]>("/enrollments/me");
      return res.data ?? [];
    },
  });

  const activeEnrollment =
    enrollmentsQuery.data?.find((e) => e.id === enrollmentId) ??
    enrollmentsQuery.data?.[0] ??
    null;
  const activeEnrollmentId = activeEnrollment?.id ?? null;

  const usageQuery = useQuery({
    queryKey: ["ai-usage", activeEnrollment?.careerTrackId],
    enabled: Boolean(activeEnrollment?.careerTrackId),
    queryFn: async () => {
      const res = await apiRequest<AiUsageResponse>(
        `/ai-gateway/usage?careerTrackId=${activeEnrollment?.careerTrackId}`,
      );
      return res.data;
    },
  });

  const uploadCvMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!activeEnrollmentId) throw new Error("No enrollment");
      const form = new FormData();
      form.append("cv", file);
      return apiRequest(`/diagnose/enrollments/${activeEnrollmentId}/cv`, {
        method: "POST",
        body: form,
      });
    },
  });

  const handleSendCoach = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    const userMsg: CoachMessage = {
      id: String(Date.now()),
      sender: "user",
      text: prompt.trim(),
    };
    const coachReply: CoachMessage = {
      id: String(Date.now() + 1),
      sender: "coach",
      text: `Focus on explaining trade-offs aloud first, then tie back to your target Career Track's Role Knowledge Pack.`,
      suggestedActions: [
        "Launch Daily Quest",
        "Adjust Sprint study days",
      ],
    };
    setMessages((prev) => [...prev, userMsg, coachReply]);
    setPrompt("");
  };

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              AI Coach &amp; CV Studio
            </h1>
            <p className="text-xs text-on-surface-variant">
              Role-grounded coaching and ATS-friendly CV feedback.
            </p>
          </div>

          <div className="rounded-lg border border-outline bg-surface-container px-4 py-2 font-mono text-xs">
            Daily AI Requests:{" "}
            <strong className="text-primary tabular-nums">
              {usageQuery.data
                ? `${usageQuery.data.dailyUsed} / ${usageQuery.data.dailyLimit}`
                : "0 / 50"}
            </strong>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-1 rounded-md border border-outline bg-surface-container-high p-1">
          <button
            type="button"
            onClick={() => setTab("coach")}
            className={`rounded px-3 py-2 text-xs font-semibold ${
              tab === "coach"
                ? "bg-secondary text-on-surface"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            AI Coach Workspace
          </button>
          <button
            type="button"
            onClick={() => setTab("cv")}
            className={`rounded px-3 py-2 text-xs font-semibold ${
              tab === "cv"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            CV Studio
          </button>
        </div>

        {tab === "coach" ? (
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex flex-col gap-3 max-h-96 overflow-y-auto">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col gap-2 rounded-lg border p-4 text-sm ${
                    m.sender === "coach"
                      ? "border-secondary/40 bg-surface"
                      : "ml-auto max-w-xl border-primary/40 bg-primary-container/30"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-secondary">
                    <Bot className="h-3.5 w-3.5" />
                    {m.sender === "coach" ? "Pathvani AI Coach" : "You"}
                  </span>
                  <p className="text-on-surface">{m.text}</p>
                  {m.suggestedActions ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.suggestedActions.map((act) => (
                        <Link
                          key={act}
                          href="/sprint"
                          className="rounded-full border border-outline-variant bg-surface-container-high px-2.5 py-1 font-mono text-[11px] text-primary hover:border-primary"
                        >
                          {act}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendCoach} className="flex gap-2 border-t border-outline pt-4">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask AI Coach about your skill gaps or interview prep..."
                className="flex-1 rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 text-sm text-on-surface focus:border-secondary focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded bg-secondary px-4 py-2.5 text-sm font-semibold text-on-surface"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Temporary CV Upload
              </h2>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant bg-surface-container-high p-8 text-center hover:border-primary/60">
                <UploadCloud className="h-8 w-8 text-primary" />
                <span className="text-sm font-medium text-on-surface">
                  {uploadCvMutation.isPending
                    ? "Uploading..."
                    : "Upload or Replace CV (PDF/DOCX)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadCvMutation.mutate(f);
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setCvAnalyzed(true)}
                className="inline-flex items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
              >
                <Sparkles className="h-4 w-4" />
                Analyze CV Against Career Track
              </button>
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-outline bg-surface-container p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  CV Analysis Output
                </h2>
                <FileText className="h-5 w-5 text-primary" />
              </div>
              {cvAnalyzed ? (
                <div className="flex flex-col gap-3 text-xs">
                  <div className="rounded border border-success/30 bg-surface p-3">
                    <span className="font-mono text-success">
                      Track Grounding Passed
                    </span>
                    <p className="mt-1 text-on-surface-variant">
                      Strong REST API &amp; TypeScript project bullets; add
                      quantified latency/throughput metrics.
                    </p>
                  </div>
                  <div className="rounded border border-warning/30 bg-surface p-3">
                    <span className="font-mono text-warning">
                      Gaps Against Track
                    </span>
                    <p className="mt-1 text-on-surface-variant">
                      Missing explicit PostgreSQL indexing and Redis caching
                      outcomes.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  Click &quot;Analyze CV Against Career Track&quot; to preview
                  extracted skills, track gaps, and ATS compatibility notes.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </LearnerShell>
  );
}

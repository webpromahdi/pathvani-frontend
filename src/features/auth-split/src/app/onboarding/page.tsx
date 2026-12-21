"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type {
  CareerTrackSummary,
  Enrollment,
  PreferredPace,
} from "@/types/api";

const PACE_OPTIONS: Array<{
  value: PreferredPace;
  label: string;
  desc: string;
}> = [
  { value: "relaxed", label: "Relaxed", desc: "30–45 min / study day" },
  { value: "standard", label: "Standard", desc: "60–90 min / study day" },
  { value: "intensive", label: "Intensive", desc: "120+ min / study day" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null);

  const [targetRole, setTargetRole] = useState("");
  const [weeklyStudyDays, setWeeklyStudyDays] = useState(5);
  const [preferredPace, setPreferredPace] = useState<PreferredPace>("standard");
  const [skillInput, setSkillInput] = useState("");
  const [selfReportedSkills, setSelfReportedSkills] = useState<string[]>([]);
  const [goals, setGoals] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tracksQuery = useQuery({
    queryKey: ["onboarding-career-tracks"],
    queryFn: async () => {
      const res = await apiRequest<CareerTrackSummary[]>("/career-tracks");
      return res.data ?? [];
    },
  });

  const trackDetailQuery = useQuery({
    queryKey: ["onboarding-track-detail", expandedTrackId],
    enabled: Boolean(expandedTrackId),
    queryFn: async () => {
      const res = await apiRequest<CareerTrackSummary>(
        `/career-tracks/${expandedTrackId}`,
      );
      return res.data;
    },
  });

  const enrollMutation = useMutation({
    mutationFn: async () => {
      if (!selectedTrackId) {
        throw new ApiError("Please select a Career Track first.", 400);
      }
      const res = await apiRequest<Enrollment>("/enrollments", {
        method: "POST",
        body: JSON.stringify({
          careerTrackId: selectedTrackId,
          intakeProfile: {
            ...(targetRole.trim() ? { targetRole: targetRole.trim() } : {}),
            weeklyStudyDays,
            preferredPace,
            selfReportedSkills,
            ...(goals.trim() ? { goals: goals.trim() } : {}),
          },
        }),
      });
      return res.data;
    },
    onSuccess: (enrollment) => {
      setErrorMsg(null);
      if (enrollment?.id) {
        router.push(`/diagnose?enrollmentId=${enrollment.id}`);
      } else {
        router.push("/diagnose");
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMsg(`${err.code}: ${err.message}`);
      } else {
        setErrorMsg("Failed to create enrollment. Ensure you are signed in.");
      }
    },
  });

  const addSkillTag = () => {
    const clean = skillInput.trim();
    if (
      clean &&
      selfReportedSkills.length < 30 &&
      !selfReportedSkills.includes(clean)
    ) {
      setSelfReportedSkills((prev) => [...prev, clean]);
      setSkillInput("");
    }
  };

  const tracks = tracksQuery.data ?? [];
  const selectedTrack = tracks.find((t) => t.id === selectedTrackId);

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        {/* Header & Stepper */}
        <header className="flex flex-col gap-4 border-b border-outline pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold tracking-tight text-on-surface md:text-3xl">
              Career Track &amp; Intake Setup
            </h1>
            <p className="text-sm text-on-surface-variant">
              Select your target engineering track and weekly study cadence to
              unlock your free baseline diagnostic.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-md border px-3 py-1.5 font-mono text-xs ${
                step === 1
                  ? "border-primary/50 bg-primary-container text-on-primary-container"
                  : "border-success/40 bg-success-container text-on-success-container"
              }`}
            >
              01 Track
            </span>
            <ArrowRight
              className="h-3.5 w-3.5 text-on-surface-variant"
              aria-hidden="true"
            />
            <span
              className={`rounded-md border px-3 py-1.5 font-mono text-xs ${
                step === 2
                  ? "border-primary/50 bg-primary-container text-on-primary-container"
                  : "border-outline bg-surface-container text-on-surface-variant"
              }`}
            >
              02 Intake Profile
            </span>
          </div>
        </header>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-md border border-error/40 bg-error-container p-3 font-mono text-xs text-on-error-container"
          >
            {errorMsg}
          </div>
        ) : null}

        {step === 1 ? (
          <section className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">
                Available Career Tracks
              </span>
              {selectedTrack ? (
                <span className="font-mono text-xs text-primary">
                  Selected: {selectedTrack.name}
                </span>
              ) : null}
            </div>

            {tracksQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-48 animate-pulse rounded-lg border border-outline bg-surface-container"
                  />
                ))}
              </div>
            ) : tracks.length === 0 ? (
              <div className="rounded-lg border border-outline bg-surface-container p-8 text-center">
                <p className="text-sm text-on-surface-variant">
                  No active Career Tracks returned from backend yet. Start the
                  backend server and seed tracks (`foundation.seed.ts` /
                  `career-tracks.seed.ts`).
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {tracks.map((track) => {
                  const isSelected = selectedTrackId === track.id;
                  const isExpanded = expandedTrackId === track.id;
                  return (
                    <article
                      key={track.id}
                      className={`flex flex-col justify-between gap-4 rounded-lg border p-6 transition-colors ${
                        isSelected
                          ? "border-primary bg-surface-container-high"
                          : "border-outline bg-surface-container hover:border-outline-variant"
                      }`}
                    >
                      <div className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-primary">
                            {track.category}
                          </span>
                          {isSelected ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-0.5 font-mono text-xs text-on-primary-container">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Selected
                            </span>
                          ) : null}
                        </div>
                        <h2 className="font-headline text-lg font-semibold text-on-surface">
                          {track.name}
                        </h2>
                        <p className="text-sm text-on-surface-variant">
                          {track.description}
                        </p>

                        {isExpanded ? (
                          <div className="mt-2 rounded-md border border-outline bg-surface p-3">
                            <p className="mb-2 font-mono text-xs text-on-surface-variant">
                              Skill Tree Preview
                            </p>
                            {trackDetailQuery.isLoading ? (
                              <p className="font-mono text-xs text-on-surface-variant">
                                Loading skill tree...
                              </p>
                            ) : (
                              <ul className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                                {(trackDetailQuery.data?.skillNodes ?? []).map(
                                  (node) => (
                                    <li
                                      key={node.id}
                                      className="flex items-center justify-between gap-2 text-xs"
                                    >
                                      <span className="text-on-surface">
                                        <span className="font-mono text-on-surface-variant">
                                          [{node.nodeType}]
                                        </span>{" "}
                                        {node.name}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        {node.isMustHave ? (
                                          <span className="rounded bg-error-container px-1.5 py-0.5 font-mono text-[10px] text-on-error-container">
                                            must-have
                                          </span>
                                        ) : null}
                                        {node.isCheckpointRequired ? (
                                          <span className="rounded bg-secondary-container px-1.5 py-0.5 font-mono text-[10px] text-on-secondary-container">
                                            checkpoint
                                          </span>
                                        ) : null}
                                      </div>
                                    </li>
                                  ),
                                )}
                              </ul>
                            )}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-outline pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTrackId(isExpanded ? null : track.id)
                          }
                          className="inline-flex items-center gap-1 font-mono text-xs text-on-surface-variant hover:text-primary"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              Hide Skill Tree
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              Preview Skill Tree
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedTrackId(track.id)}
                          className={`rounded px-4 py-2 text-xs font-semibold transition-colors ${
                            isSelected
                              ? "bg-primary text-on-primary"
                              : "border border-outline-variant bg-surface-container-high text-on-surface hover:border-primary/60"
                          }`}
                        >
                          {isSelected ? "Selected" : "Choose Track"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={!selectedTrackId}
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-50"
              >
                <span>Continue to Intake Profile</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              enrollMutation.mutate();
            }}
            className="flex flex-col gap-6 rounded-lg border border-outline bg-surface-container p-6 md:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
              <div>
                <h2 className="font-headline text-xl font-semibold text-on-surface">
                  Step 2 · Learner Intake Profile
                </h2>
                <p className="font-mono text-xs text-on-surface-variant">
                  Track: {selectedTrack?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change Track
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  Target Role (optional)
                </span>
                <input
                  type="text"
                  maxLength={160}
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Junior Backend Engineer"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-on-surface">
                    Weekly Study Days
                  </span>
                  <span className="font-mono text-xs text-primary tabular-nums">
                    {weeklyStudyDays} days / week
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={7}
                  value={weeklyStudyDays}
                  onChange={(e) => setWeeklyStudyDays(Number(e.target.value))}
                  className="mt-2 w-full cursor-pointer accent-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-on-surface">
                Preferred Preparation Pace
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PACE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreferredPace(opt.value)}
                    className={`flex flex-col items-start gap-1 rounded-md border p-3.5 text-left transition-colors ${
                      preferredPace === opt.value
                        ? "border-primary bg-primary-container/50 text-on-surface"
                        : "border-outline bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span className="text-sm font-semibold">{opt.label}</span>
                    <span className="font-mono text-xs">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-on-surface">
                Self-Reported Skills ({selfReportedSkills.length} / 30)
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkillTag();
                    }
                  }}
                  placeholder="Add skill (e.g. TypeScript, PostgreSQL, REST)"
                  className="flex-1 rounded border border-outline-variant bg-surface-container-high px-3.5 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={addSkillTag}
                  className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-container-high px-4 py-2 text-xs font-semibold text-on-surface hover:border-primary/60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              {selfReportedSkills.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {selfReportedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-container px-2.5 py-1 font-mono text-xs text-on-primary-container"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() =>
                          setSelfReportedSkills((prev) =>
                            prev.filter((s) => s !== skill),
                          )
                        }
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface">
                Preparation Goals (optional)
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="Land a backend engineering role within 3 months and strengthen system design..."
                className="w-full rounded border border-outline-variant bg-surface-container-high p-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-outline pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                <ShieldAlert className="h-4 w-4 text-primary" />
                Free Diagnose tier starts immediately after enrollment.
              </span>
              <button
                type="submit"
                disabled={enrollMutation.isPending}
                className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
              >
                {enrollMutation.isPending
                  ? "Creating Enrollment..."
                  : "Enroll & Go to Diagnose Hub"}
              </button>
            </div>
          </form>
        )}
      </div>
    </LearnerShell>
  );
}

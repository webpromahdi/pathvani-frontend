"use client";

import {
  BadgeCheck,
  Copy,
  ExternalLink,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LearnerShell } from "@/components/learner-shell";

interface ShareLink {
  token: string;
  label: string;
  includeWorkSamples: boolean;
  includeAchievements: boolean;
  createdAt: string;
}

const MOCK_PASSPORT = {
  verificationCode: "PV-2026-BKD-8F3A9C",
  status: "active" as const,
  assessmentLevel: "job_ready" as const,
  mentorScoreSnapshot: "36.50",
  completedInterviewsCount: 3,
  issuedAt: "2026-12-15",
  expiresAt: "2027-12-15",
  digitalSignature: "ed25519:7c9e2a4b...91d0f3",
  evidenceSnapshot: {
    candidateFullName: "Tanvir Hasan",
    careerTrackName: "Backend Engineer (Node.js & Postgres)",
    skillAssessments: [
      {
        skillName: "Relational Indexing & Query Plans",
        score: 92,
        evidenceSource: "mentor_verified",
      },
      {
        skillName: "REST API Reliability & Idempotency",
        score: 89,
        evidenceSource: "mentor_verified",
      },
      {
        skillName: "Auth, RBAC & Data Isolation",
        score: 94,
        evidenceSource: "ai_assessed",
      },
    ],
    mentorCredentials: [
      {
        mentorName: "Rafiqul Islam",
        credentialsSummary: "Staff Backend Engineer · 9 yrs",
        calibrationStatus: "calibrated",
      },
    ],
    verifiedAchievements: [
      "Pre-Mentor Gate Cleared (51/60)",
      "3x Qualifying Mentor Mock Interviews",
    ],
  },
};

export default function ReadinessPassportPage() {
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([
    {
      token: "shr_91a4c2d8",
      label: "Default Recruiter Share",
      includeWorkSamples: true,
      includeAchievements: true,
      createdAt: "2026-12-16",
    },
  ]);
  const [labelInput, setLabelInput] = useState("");
  const [includeWorkSamples, setIncludeWorkSamples] = useState(true);
  const [includeAchievements, setIncludeAchievements] = useState(true);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const handleCreateLink = (e: React.FormEvent) => {
    e.preventDefault();
    const token = `shr_${Math.random().toString(36).slice(2, 10)}`;
    setShareLinks((prev) => [
      {
        token,
        label: labelInput.trim() || "Recruiter Share Link",
        includeWorkSamples,
        includeAchievements,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setLabelInput("");
  };

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
                Readiness Passport
              </h1>
            </div>
            <p className="font-mono text-xs text-on-surface-variant">
              Cryptographically signed evidence snapshot (no audio/video
              recordings stored).
            </p>
          </div>
          <Link
            href={`/verify?code=${MOCK_PASSPORT.verificationCode}`}
            className="inline-flex items-center gap-1.5 rounded border border-primary/50 bg-primary-container px-4 py-2 font-mono text-xs text-on-primary-container hover:bg-primary-container/80"
          >
            <span>Preview Public Verify</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </header>

        {/* Credential Card */}
        <section className="flex flex-col gap-5 rounded-lg border border-success/50 bg-surface-container p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline pb-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-success/40 bg-success-container text-success">
                <BadgeCheck className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  {MOCK_PASSPORT.evidenceSnapshot.candidateFullName}
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {MOCK_PASSPORT.evidenceSnapshot.careerTrackName}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1 font-mono text-xs">
              <span className="rounded-full bg-success-container px-3 py-0.5 text-on-success-container">
                status: {MOCK_PASSPORT.status} · {MOCK_PASSPORT.assessmentLevel}
              </span>
              <span className="text-primary">
                {MOCK_PASSPORT.verificationCode}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 font-mono text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[11px] text-on-surface-variant">
                Mentor Score
              </span>
              <span className="text-on-surface">
                {MOCK_PASSPORT.mentorScoreSnapshot} / 40
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-on-surface-variant">
                Qualifying Interviews
              </span>
              <span className="text-on-surface">
                {MOCK_PASSPORT.completedInterviewsCount}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-on-surface-variant">
                Issued / Expires
              </span>
              <span className="text-on-surface">
                {MOCK_PASSPORT.issuedAt} → {MOCK_PASSPORT.expiresAt}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-on-surface-variant">
                Signature
              </span>
              <span className="text-success">
                {MOCK_PASSPORT.digitalSignature}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-outline pt-4 md:grid-cols-3">
            {MOCK_PASSPORT.evidenceSnapshot.skillAssessments.map((s) => (
              <div
                key={s.skillName}
                className="rounded border border-outline bg-surface p-3"
              >
                <span className="font-mono text-[10px] text-primary">
                  {s.evidenceSource}
                </span>
                <p className="mt-1 text-xs font-semibold text-on-surface">
                  {s.skillName}
                </p>
                <span className="mt-1 block font-mono text-sm font-bold text-success">
                  {s.score} / 100
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Share Link Manager */}
        <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Scoped Share Links
            </h2>
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>

          <form
            onSubmit={handleCreateLink}
            className="flex flex-wrap items-end gap-3"
          >
            <label className="flex flex-1 flex-col gap-1 min-w-[200px]">
              <span className="text-xs text-on-surface-variant">
                Share Link Label
              </span>
              <input
                type="text"
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="e.g. Pathao Backend Application"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-on-surface">
              <input
                type="checkbox"
                checked={includeWorkSamples}
                onChange={(e) => setIncludeWorkSamples(e.target.checked)}
              />
              Work Samples
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-on-surface">
              <input
                type="checkbox"
                checked={includeAchievements}
                onChange={(e) => setIncludeAchievements(e.target.checked)}
              />
              Achievements
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Share Link
            </button>
          </form>

          <div className="flex flex-col gap-2">
            {shareLinks.map((link) => (
              <div
                key={link.token}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-outline bg-surface px-4 py-2.5 font-mono text-xs"
              >
                <div>
                  <span className="text-on-surface font-semibold">
                    {link.label}
                  </span>
                  <span className="ml-2 text-primary">{link.token}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        `${window.location.origin}/verify?code=${MOCK_PASSPORT.verificationCode}&token=${link.token}`,
                      );
                      setCopiedToken(link.token);
                    }}
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedToken === link.token ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setShareLinks((prev) =>
                        prev.filter((l) => l.token !== link.token),
                      )
                    }
                    className="text-error hover:underline"
                    aria-label={`Revoke ${link.label}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </LearnerShell>
  );
}

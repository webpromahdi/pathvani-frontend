"use client";

import { BadgeCheck, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthNavbar } from "@/components/auth-navbar";

const MOCK_RECORDS: Record<
  string,
  {
    status: "active" | "expired" | "revoked";
    candidateFullName: string;
    careerTrackName: string;
    assessmentLevel: string;
    mentorScoreSnapshot: string;
    verifiedContactChannel: string;
    revocationReason?: string;
    skills: Array<{ name: string; score: number; source: string }>;
  }
> = {
  "PV-2026-BKD-8F3A9C": {
    status: "active",
    candidateFullName: "Tanvir Hasan",
    careerTrackName: "Backend Engineer (Node.js & Postgres)",
    assessmentLevel: "job_ready",
    mentorScoreSnapshot: "36.50 / 40",
    verifiedContactChannel: "both",
    skills: [
      {
        name: "Relational Indexing & Query Plans",
        score: 92,
        source: "mentor_verified",
      },
      {
        name: "REST API Reliability & Idempotency",
        score: 89,
        source: "mentor_verified",
      },
      {
        name: "Auth, RBAC & Data Isolation",
        score: 94,
        source: "ai_assessed",
      },
    ],
  },
  "PV-2026-REV-0001": {
    status: "revoked",
    candidateFullName: "Sample Revoked Credential",
    careerTrackName: "Backend Engineer (Node.js & Postgres)",
    assessmentLevel: "proficient",
    mentorScoreSnapshot: "29.00 / 40",
    verifiedContactChannel: "email",
    revocationReason: "Assessment integrity review — credential superseded.",
    skills: [],
  },
};

export default function PublicPassportVerifyPage() {
  const [code, setCode] = useState("PV-2026-BKD-8F3A9C");
  const [activeCode, setActiveCode] = useState("PV-2026-BKD-8F3A9C");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("code");
    if (q) {
      setCode(q);
      setActiveCode(q);
    }
  }, []);

  const record = MOCK_RECORDS[activeCode.trim()] ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AuthNavbar
        rightAction={{ href: "/login", label: "Sign In" }}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
            Public Readiness Passport Verification
          </h1>
          <p className="text-sm text-on-surface-variant">
            Verify a candidate&apos;s Pathvani Readiness Passport without
            logging in. No interview audio or video recordings are ever stored.
          </p>
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveCode(code);
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter verificationCode (e.g. PV-2026-BKD-8F3A9C)"
            className="flex-1 rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary"
          >
            <Search className="h-4 w-4" />
            Verify
          </button>
        </form>

        {!record ? (
          <div className="rounded-lg border border-outline bg-surface-container p-8 text-center text-sm text-on-surface-variant">
            No Readiness Passport matched verification code{" "}
            <span className="font-mono text-on-surface">{activeCode}</span>.
          </div>
        ) : (
          <section className="flex flex-col gap-5 rounded-lg border border-outline bg-surface-container p-6">
            <div
              className={`flex items-center justify-between rounded-md border p-4 ${
                record.status === "active"
                  ? "border-success/40 bg-success-container/40 text-on-success-container"
                  : "border-error/40 bg-error-container/40 text-on-error-container"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {record.status === "active" ? (
                  <ShieldCheck className="h-5 w-5" />
                ) : (
                  <ShieldAlert className="h-5 w-5" />
                )}
                <span className="font-mono text-sm font-bold uppercase">
                  {record.status === "active"
                    ? "VERIFIED · ACTIVE CREDENTIAL"
                    : `CREDENTIAL ${record.status}`}
                </span>
              </div>
              <span className="font-mono text-xs">{activeCode}</span>
            </div>

            {record.revocationReason ? (
              <p className="font-mono text-xs text-error">
                Revocation Reason: {record.revocationReason}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-4">
              <div>
                <h2 className="font-headline text-xl font-bold text-on-surface">
                  {record.candidateFullName}
                </h2>
                <p className="text-xs text-on-surface-variant">
                  {record.careerTrackName}
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                <BadgeCheck className="h-4 w-4 text-primary" />
                <span>Level: {record.assessmentLevel}</span>
                <span>·</span>
                <span>Mentor: {record.mentorScoreSnapshot}</span>
              </div>
            </div>

            {record.skills.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {record.skills.map((s) => (
                  <div
                    key={s.name}
                    className="rounded border border-outline bg-surface p-3"
                  >
                    <span className="font-mono text-[10px] text-primary">
                      {s.source}
                    </span>
                    <p className="mt-1 text-xs font-semibold text-on-surface">
                      {s.name}
                    </p>
                    <span className="mt-1 block font-mono text-sm font-bold text-success">
                      {s.score} / 100
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        )}
      </main>
    </div>
  );
}

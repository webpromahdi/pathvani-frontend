"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Rocket,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import type { CareerTrackSummary, PassPlanResponse } from "@/types/api";

const FALLBACK_TRACKS: CareerTrackSummary[] = [
  {
    id: "backend-node-postgres",
    name: "Backend Engineer (Node.js & Postgres)",
    slug: "backend-engineer",
    category: "Backend Engineering",
    description:
      "REST API architecture, relational schema design, query indexing, Redis caching, and production debugging.",
    isActive: true,
    skillNodesCount: 18,
  },
  {
    id: "frontend-react-ts",
    name: "Frontend Engineer (React & TypeScript)",
    slug: "frontend-engineer",
    category: "Frontend Engineering",
    description:
      "Component state architecture, accessible DOM patterns, Core Web Vitals optimization, and type-safe API integration.",
    isActive: true,
    skillNodesCount: 16,
  },
  {
    id: "fullstack-nextjs-cloud",
    name: "Full-Stack Engineer (Next.js & Cloud)",
    slug: "fullstack-engineer",
    category: "Full-Stack Product",
    description:
      "End-to-end authentication, server rendering, database migrations, CI/CD pipelines, and observability.",
    isActive: true,
    skillNodesCount: 22,
  },
];

const PIPELINE_STAGES = [
  "01 Diagnose",
  "02 Train",
  "03 Verify",
  "04 Prove",
  "05 Place",
];

export default function PublicLandingPage() {
  const [practice, setPractice] = useState(39);
  const [peer, setPeer] = useState(13);
  const [mentor, setMentor] = useState(34);

  const preMentor = practice + peer;
  const totalScore = preMentor + mentor;
  const mentorUnlocked = preMentor >= 51;
  const jobsUnlocked = totalScore >= 95;

  const tracksQuery = useQuery({
    queryKey: ["public-career-tracks"],
    queryFn: async () => {
      const res = await apiRequest<CareerTrackSummary[]>("/career-tracks");
      return res.data ?? [];
    },
  });

  const plansQuery = useQuery({
    queryKey: ["public-pass-plans"],
    queryFn: async () => {
      const res = await apiRequest<PassPlanResponse>("/payments/plans");
      return res.data;
    },
  });

  const tracks =
    tracksQuery.data && tracksQuery.data.length > 0
      ? tracksQuery.data
      : FALLBACK_TRACKS;

  const passPlan = plansQuery.data?.threeMonthPass ?? {
    durationDays: 90,
    pricePoisha: 299900,
    currency: "BDT",
    maxProInterviewsTotal: 13,
    maxProInterviewsPerWeek: 1,
    interviewDurationMinutes: 10,
    refundCutoffCompletedProInterviews: 3,
  };

  const formattedPriceBdt = Math.round(passPlan.pricePoisha / 100).toLocaleString(
    "en-US",
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-outline bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded border border-primary/40 bg-primary-container text-primary">
              <Terminal className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-headline text-lg font-semibold tracking-tight text-on-surface">
              Pathvani
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            <a
              href="#career-tracks"
              className="text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
            >
              Career Tracks
            </a>
            <a
              href="#readiness-formula"
              className="text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
            >
              How Readiness Works
            </a>
            <a
              href="#pricing-plans"
              className="text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
            >
              3-Month Pass
            </a>
            <Link
              href="/verify"
              className="text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface"
            >
              Verify Passport
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded border border-outline-variant bg-surface-container-high px-4 py-2 text-sm font-semibold text-on-surface transition-colors hover:border-primary/60 hover:text-primary"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded bg-primary px-5 py-2 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90"
            >
              Start Free Diagnose
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="readiness-formula"
          className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 py-12 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-container px-3 py-1 font-mono text-xs font-medium text-on-primary-container">
                AI-Grounded + Mentor-Verified Career Readiness
              </span>
            </div>

            <h1 className="font-headline text-3xl font-bold tracking-tight text-on-surface md:text-5xl md:leading-[54px]">
              Train with AI. Get verified by experts. Prove you&apos;re
              job-ready.
            </h1>

            <p className="max-w-prose text-base leading-relaxed text-on-surface-variant">
              Benchmark your engineering skills with a free diagnostic, close
              gaps through Career Quest sprints, pass live 10-minute mentor
              mock interviews, and earn a cryptographically verifiable Readiness
              Passport.
            </p>

            {/* 5-Stage Pipeline Pills */}
            <div
              className="flex flex-wrap items-center gap-2"
              aria-label="5-stage readiness pipeline"
            >
              {PIPELINE_STAGES.map((stage, idx) => (
                <div key={stage} className="flex items-center gap-2">
                  <span
                    className={
                      idx === 0
                        ? "inline-flex items-center rounded-md border border-primary/50 bg-surface-container px-3 py-1.5 font-mono text-xs font-medium text-primary"
                        : "inline-flex items-center rounded-md border border-outline bg-surface-container px-3 py-1.5 font-mono text-xs font-medium text-on-surface"
                    }
                  >
                    {stage}
                  </span>
                  {idx < PIPELINE_STAGES.length - 1 ? (
                    <ArrowRight
                      className="h-4 w-4 text-on-surface-variant"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90"
              >
                <Rocket className="h-4 w-4" aria-hidden="true" />
                <span>Start Free Diagnose</span>
              </Link>
              <a
                href="#career-tracks"
                className="inline-flex items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-high px-5 py-3 text-sm font-semibold text-on-surface transition-colors hover:border-primary/60 hover:text-primary"
              >
                Explore Career Tracks
              </a>
            </div>
          </div>

          {/* Interactive Readiness Score Preview Card */}
          <div className="lg:col-span-5">
            <article className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
              <header className="flex items-start justify-between gap-4 border-b border-outline pb-4">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    Interactive Readiness Preview
                  </h2>
                  <p className="font-mono text-xs text-on-surface-variant">
                    Formula: 45% Practice + 15% Peer + 40% Mentor
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-2xl font-bold text-primary tabular-nums">
                    {totalScore}
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant">
                    {" "}
                    / 100
                  </span>
                </div>
              </header>

              {/* Stacked Formula Bar */}
              <div className="flex flex-col gap-3">
                <div className="flex h-3 w-full overflow-hidden rounded-full border border-outline bg-surface-container-high">
                  <div
                    className="h-full bg-primary transition-all duration-150"
                    style={{ width: `${practice}%` }}
                  />
                  <div
                    className="h-full bg-secondary transition-all duration-150"
                    style={{ width: `${peer}%` }}
                  />
                  <div
                    className="h-full bg-success transition-all duration-150"
                    style={{ width: `${mentor}%` }}
                  />
                </div>

                {/* Sliders */}
                <div className="grid grid-cols-1 gap-2.5 pt-1">
                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-on-surface">
                        Practice Mastery &amp; Consistency (max 45)
                      </span>
                      <span className="font-mono text-xs text-primary tabular-nums">
                        {practice} / 45
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={45}
                      value={practice}
                      onChange={(e) => setPractice(Number(e.target.value))}
                      className="w-full cursor-pointer accent-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-on-surface">
                        Peer Mock Squads (max 15)
                      </span>
                      <span className="font-mono text-xs text-on-secondary-container tabular-nums">
                        {peer} / 15
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={15}
                      value={peer}
                      onChange={(e) => setPeer(Number(e.target.value))}
                      className="w-full cursor-pointer accent-secondary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-on-surface">
                        Mentor Verification (max 40)
                      </span>
                      <span className="font-mono text-xs text-success tabular-nums">
                        {mentor} / 40
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={mentor}
                      onChange={(e) => setMentor(Number(e.target.value))}
                      className="w-full cursor-pointer accent-success"
                    />
                  </label>
                </div>
              </div>

              {/* Unlock Gates */}
              <div className="grid grid-cols-1 gap-2.5 border-t border-outline pt-3 sm:grid-cols-2">
                <div
                  className={`flex flex-col gap-1 rounded-md border p-3 ${
                    mentorUnlocked
                      ? "border-success/40 bg-success-container/40"
                      : "border-warning/40 bg-warning-container/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-on-surface">
                      Mentor Mocks
                    </span>
                    <span
                      className={`font-mono text-xs ${
                        mentorUnlocked
                          ? "text-on-success-container"
                          : "text-on-warning-container"
                      }`}
                    >
                      {mentorUnlocked ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    {mentorUnlocked
                      ? `Pre-Mentor: ${preMentor} / 51 req`
                      : `Need ${51 - preMentor} more Pre-Mentor pts`}
                  </span>
                </div>

                <div
                  className={`flex flex-col gap-1 rounded-md border p-3 ${
                    jobsUnlocked
                      ? "border-success/40 bg-success-container/40"
                      : "border-warning/40 bg-warning-container/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-on-surface">
                      Verified Jobs
                    </span>
                    <span
                      className={`font-mono text-xs ${
                        jobsUnlocked
                          ? "text-on-success-container"
                          : "text-on-warning-container"
                      }`}
                    >
                      {jobsUnlocked ? "UNLOCKED" : "LOCKED"}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    {jobsUnlocked
                      ? `Readiness: ${totalScore} / 95 req`
                      : `Need 95 / 100 (+${95 - totalScore} pts)`}
                  </span>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Career Tracks Showcase Grid */}
        <section
          id="career-tracks"
          className="border-t border-outline bg-surface-container/30"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-headline text-2xl font-bold tracking-tight text-on-surface md:text-3xl">
                    Career Tracks
                  </h2>
                </div>
                <p className="text-sm text-on-surface-variant">
                  Select a track to take your free baseline diagnostic and
                  generate an AI Skill-Gap Map.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
              {tracks.map((track) => (
                <article
                  key={track.id}
                  className="flex h-full flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-6"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-primary">
                        {track.category}
                      </span>
                      <span className="rounded-full bg-success-container px-2.5 py-0.5 font-mono text-xs text-on-success-container">
                        {track.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <h3 className="font-headline text-lg font-semibold text-on-surface">
                      {track.name}
                    </h3>
                    <p className="text-sm text-on-surface-variant">
                      {track.description}
                    </p>
                  </div>
                  <footer className="flex items-center justify-between gap-3 border-t border-outline pt-4">
                    <span className="font-mono text-xs text-on-surface-variant">
                      {track.skillNodesCount
                        ? `${track.skillNodesCount} Skill Nodes`
                        : track.slug}
                    </span>
                    <Link
                      href={`/register?track=${encodeURIComponent(track.slug)}`}
                      className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90"
                    >
                      Start Diagnostic
                    </Link>
                  </footer>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing & Refund Transparency Section */}
        <section id="pricing-plans" className="border-t border-outline">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-12">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-headline text-2xl font-bold tracking-tight text-on-surface md:text-3xl">
                  Pricing &amp; Refund Transparency
                </h2>
              </div>
              <p className="text-sm text-on-surface-variant">
                Start with a free diagnostic. Upgrade only when you are ready
                for Weekly Sprints and live mentor verification.
              </p>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
              {/* Free Diagnose Tier */}
              <article className="flex h-full flex-col justify-between gap-6 rounded-lg border border-outline bg-surface-container p-6">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="font-headline text-2xl font-semibold text-on-surface">
                      Free Diagnose
                    </span>
                    <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                      ৳0 BDT
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Full baseline diagnostic assessment, temporary CV gap check,
                    and initial Skill-Gap Report.
                  </p>
                  <ul className="flex flex-col gap-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>1 Career Track enrollment &amp; intake profile</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>AI Skill-Gap Report &amp; Initial Skill Map</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>Temporary CV upload with auto-expiry</span>
                    </li>
                  </ul>
                </div>
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center rounded border border-outline-variant bg-surface-container-high px-5 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:border-primary/60 hover:text-primary"
                >
                  Start Free Diagnose
                </Link>
              </article>

              {/* 3-Month Pass Tier */}
              <article className="flex h-full flex-col justify-between gap-6 rounded-lg border border-primary/50 bg-surface-container p-6">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-headline text-2xl font-semibold text-on-surface">
                        3-Month Pass
                      </span>
                      <span className="rounded-full bg-primary-container px-2.5 py-0.5 font-mono text-xs text-on-primary-container">
                        {passPlan.durationDays} Days
                      </span>
                    </div>
                    <span className="font-mono text-2xl font-bold text-primary tabular-nums">
                      ৳{formattedPriceBdt} {passPlan.currency}
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Full Weekly Sprint Planner, Career Quest missions, AI Coach,
                    Peer Squads, and live Mentor Mock Interviews.
                  </p>
                  <ul className="flex flex-col gap-2.5 text-sm text-on-surface-variant">
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="font-mono text-on-surface">
                          {passPlan.maxProInterviewsTotal} Mentor Mock
                          Interviews
                        </strong>{" "}
                        ({passPlan.maxProInterviewsPerWeek} per week,{" "}
                        {passPlan.interviewDurationMinutes} min live)
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>
                        Readiness Scores &amp; Skill Maps preserved after expiry
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck
                        className="h-4 w-4 shrink-0 text-warning"
                        aria-hidden="true"
                      />
                      <span>
                        Refund cutoff: eligible before{" "}
                        <strong className="font-mono text-on-surface">
                          {passPlan.refundCutoffCompletedProInterviews}
                        </strong>{" "}
                        completed mentor interviews
                      </span>
                    </li>
                  </ul>
                </div>
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90"
                >
                  Register &amp; Unlock 3-Month Pass
                </Link>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-outline bg-surface-container">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 py-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className="h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="text-sm text-on-surface-variant">
              Hiring or verifying a candidate? Check their cryptographic
              Readiness Passport without logging in.
            </span>
          </div>
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 rounded border border-outline-variant bg-surface-container-high px-4 py-2 font-mono text-xs text-primary hover:border-primary/60"
          >
            <span>Verify a Readiness Passport</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </div>
  );
}

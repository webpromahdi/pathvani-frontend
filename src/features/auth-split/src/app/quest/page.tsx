"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Flame,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Swords,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { apiRequest } from "@/lib/api";
import { MOCK_QUEST_MISSIONS } from "@/lib/mock-quest";
import type {
  CareerTrackSummary,
  Enrollment,
  ProgressSkillMapResponse,
} from "@/types/api";

type QuestTab = "road" | "skill-map" | "review" | "daily";

export default function CareerQuestMapPage() {
  const [tab, setTab] = useState<QuestTab>("road");
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("enrollmentId");
    if (id) setEnrollmentId(id);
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

  const progressQuery = useQuery({
    queryKey: ["scoring-progress", activeEnrollmentId],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const res = await apiRequest<ProgressSkillMapResponse>(
        `/scoring/enrollments/${activeEnrollmentId}/progress`,
      );
      return res.data;
    },
  });

  const trackQuery = useQuery({
    queryKey: ["track-tree", activeEnrollment?.careerTrackId],
    enabled: Boolean(activeEnrollment?.careerTrackId),
    queryFn: async () => {
      const res = await apiRequest<CareerTrackSummary>(
        `/career-tracks/${activeEnrollment?.careerTrackId}`,
      );
      return res.data;
    },
  });

  const xpTotal = progressQuery.data?.xpTotal ?? activeEnrollment?.xpTotal ?? 0;
  const level = Math.floor(xpTotal / 250) + 1;
  const skillMap = progressQuery.data?.skillMap ?? activeEnrollment?.skillMap ?? {};
  const skillNodes = trackQuery.data?.skillNodes ?? [];

  const dailyMission = MOCK_QUEST_MISSIONS.find(
    (m) => m.missionType === "daily_quest",
  );
  const roadMissions = MOCK_QUEST_MISSIONS.filter(
    (m) => m.missionType === "standard" || m.missionType === "chapter_checkpoint",
  );
  const reviewMissions = MOCK_QUEST_MISSIONS.filter(
    (m) => m.missionType === "review",
  );

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        {/* Gamification Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
                Career Quest &amp; Skill Map
              </h1>
            </div>
            <p className="text-sm text-on-surface-variant">
              Master concepts through 5-stage missions, pass Chapter
              Checkpoints, and clear your spaced-repetition queue.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-outline bg-surface-container px-4 py-2.5 font-mono text-xs">
            <span className="text-secondary font-bold">LVL {level}</span>
            <span className="text-on-surface-variant">|</span>
            <span className="text-primary tabular-nums">{xpTotal} XP</span>
            <span className="text-on-surface-variant">|</span>
            <span className="inline-flex items-center gap-1 text-warning tabular-nums">
              <Flame className="h-3.5 w-3.5" />
              Cap: 300/day
            </span>
          </div>
        </header>

        {/* Tabs */}
        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 rounded-md border border-outline bg-surface-container-high p-1 sm:grid-cols-4"
        >
          {(
            [
              { id: "road", label: "Career Road" },
              { id: "skill-map", label: "Skill Map" },
              { id: "review", label: "Review Queue" },
              { id: "daily", label: "Daily Quest" },
            ] as Array<{ id: QuestTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded px-3 py-2 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? "bg-secondary text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Career Road */}
        {tab === "road" ? (
          <section className="flex flex-col gap-4">
            {dailyMission ? (
              <article className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-secondary/50 bg-surface-container p-5">
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-secondary">
                    <Sparkles className="h-3.5 w-3.5" />
                    TODAY&apos;S DAILY QUEST · +{dailyMission.maxXp} XP
                  </span>
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    {dailyMission.title}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    {dailyMission.content.missionBrief}
                  </p>
                </div>
                <Link
                  href={`/quest/missions/${dailyMission.id}${activeEnrollmentId ? `?enrollmentId=${activeEnrollmentId}` : ""}`}
                  className="inline-flex items-center gap-1.5 rounded bg-secondary px-4 py-2.5 text-xs font-semibold text-on-surface hover:bg-secondary/90"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Launch Daily Quest</span>
                </Link>
              </article>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {roadMissions.map((m) => (
                <article
                  key={m.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-outline bg-surface-container p-5"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                          m.missionType === "chapter_checkpoint"
                            ? "bg-warning-container text-on-warning-container"
                            : "bg-primary-container text-on-primary-container"
                        }`}
                      >
                        {m.missionType === "chapter_checkpoint" ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <Swords className="h-3 w-3" />
                        )}
                        {m.missionType}
                      </span>
                      <span className="font-mono text-xs text-secondary">
                        +{m.maxXp} XP · {m.difficulty}
                      </span>
                    </div>
                    <h3 className="font-headline text-base font-semibold text-on-surface">
                      {m.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      {m.content.missionBrief}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-outline pt-3">
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      v{m.contentVersion} · {m.skillNodeName}
                    </span>
                    <Link
                      href={`/quest/missions/${m.id}${activeEnrollmentId ? `?enrollmentId=${activeEnrollmentId}` : ""}`}
                      className="rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary/90"
                    >
                      Start Mission
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* Live Skill Map */}
        {tab === "skill-map" ? (
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">
                Your Skill Mastery Map
              </span>
              <span className="font-mono text-xs text-on-surface-variant">
                {skillNodes.length} Skill Nodes
              </span>
            </div>

            {skillNodes.length === 0 ? (
              <div className="rounded-lg border border-outline bg-surface-container p-6 text-center text-sm text-on-surface-variant">
                Enroll in a Career Track to view your live Skill Map.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {skillNodes.map((node) => {
                  const entry = skillMap[node.id];
                  const score = entry?.masteryScore ?? 0;
                  const freshness = entry?.freshnessFactor ?? 1;
                  return (
                    <article
                      key={node.id}
                      className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-container p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-primary">
                          {node.nodeType}
                        </span>
                        <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-mono text-[11px] text-on-surface-variant">
                          {entry?.status ?? "not_assessed"}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-on-surface">
                        {node.name}
                      </h3>
                      <div className="flex items-center justify-between font-mono text-xs text-on-surface-variant">
                        <span>Mastery: {score.toFixed(0)}/100</span>
                        <span>Freshness: {(freshness * 100).toFixed(0)}%</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}

        {/* Review Queue */}
        {tab === "review" ? (
          <section className="flex flex-col gap-4">
            {reviewMissions.map((m) => (
              <article
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-outline bg-surface-container p-5"
              >
                <div className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-warning">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Spaced Repetition Due · +{m.maxXp} XP
                  </span>
                  <h3 className="font-headline text-base font-semibold text-on-surface">
                    {m.title}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {m.content.missionBrief}
                  </p>
                </div>
                <Link
                  href={`/quest/missions/${m.id}${activeEnrollmentId ? `?enrollmentId=${activeEnrollmentId}` : ""}`}
                  className="rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
                >
                  Start Review Mission
                </Link>
              </article>
            ))}
          </section>
        ) : null}

        {/* Daily Quest */}
        {tab === "daily" && dailyMission ? (
          <article className="flex flex-col gap-4 rounded-lg border border-secondary/50 bg-surface-container p-6">
            <span className="font-mono text-xs text-secondary">
              Quest Date: {dailyMission.questDate} · +{dailyMission.maxXp} XP
            </span>
            <h2 className="font-headline text-xl font-bold text-on-surface">
              {dailyMission.title}
            </h2>
            <p className="text-sm text-on-surface-variant">
              {dailyMission.content.missionBrief}
            </p>
            <div>
              <Link
                href={`/quest/missions/${dailyMission.id}${activeEnrollmentId ? `?enrollmentId=${activeEnrollmentId}` : ""}`}
                className="inline-flex items-center gap-2 rounded bg-secondary px-5 py-2.5 text-sm font-semibold text-on-surface"
              >
                <Play className="h-4 w-4" />
                <span>Launch Daily Quest</span>
              </Link>
            </div>
          </article>
        ) : null}
      </div>
    </LearnerShell>
  );
}

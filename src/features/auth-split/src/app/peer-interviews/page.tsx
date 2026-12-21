"use client";

import { AlertTriangle, ShieldCheck, Users, Video } from "lucide-react";
import { useState } from "react";
import { LearnerShell } from "@/components/learner-shell";

const MOCK_SQUAD = {
  name: "Dhaka-Backend-Alpha",
  status: "open",
  maxMembers: 6,
  members: ["Tanvir H.", "Nadia R.", "Fahim K.", "Sadia M."],
};

export default function PeerSquadMocksPage() {
  const [peerFormat, setPeerFormat] = useState<
    "candidate_only" | "interviewer_only" | "role_swap"
  >("role_swap");
  const [scheduledSlot, setScheduledSlot] = useState("2026-12-20T15:00");
  const [booked, setBooked] = useState(false);

  // Scorecard drawer state
  const [strength, setStrength] = useState("");
  const [improvementPoint, setImprovementPoint] = useState("");
  const [privateDeliveryFeedback, setPrivateDeliveryFeedback] = useState("");
  const [scorecardSubmitted, setScorecardSubmitted] = useState(false);

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
                Squad Room &amp; Peer Mock Interviews
              </h1>
            </div>
            <p className="font-mono text-xs text-on-surface-variant">
              Squad: {MOCK_SQUAD.name} ({MOCK_SQUAD.members.length}/
              {MOCK_SQUAD.maxMembers} members · {MOCK_SQUAD.status})
            </p>
          </div>

          <div className="rounded-lg border border-outline bg-surface-container px-4 py-2 font-mono text-xs">
            Practice Credits:{" "}
            <strong className="text-primary tabular-nums">3 / 5</strong>
          </div>
        </header>

        <div className="flex items-center gap-2.5 rounded-md border border-primary/40 bg-primary-container/30 p-3.5 text-xs text-on-primary-container">
          <Video className="h-4 w-4 shrink-0 text-primary" />
          <span>
            Live interviews only — no audio or video recordings are ever stored.
            Max 2 scored interviews with the same partner in 28 days.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Squad & Booking */}
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Squad Roster &amp; Peer Booking
              </h2>
              <Users className="h-5 w-5 text-secondary" />
            </div>

            <div className="flex flex-wrap gap-2">
              {MOCK_SQUAD.members.map((m) => (
                <span
                  key={m}
                  className="rounded-full border border-outline bg-surface-container-high px-3 py-1 font-mono text-xs text-on-surface"
                >
                  {m}
                </span>
              ))}
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Peer Format
              </span>
              <select
                value={peerFormat}
                onChange={(e) =>
                  setPeerFormat(
                    e.target.value as
                      | "candidate_only"
                      | "interviewer_only"
                      | "role_swap",
                  )
                }
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              >
                <option value="role_swap">Role Swap (10+10 min)</option>
                <option value="candidate_only">Candidate Only</option>
                <option value="interviewer_only">Interviewer Only</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Schedule Start (Asia/Dhaka)
              </span>
              <input
                type="datetime-local"
                value={scheduledSlot}
                onChange={(e) => setScheduledSlot(e.target.value)}
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
              />
            </label>

            <button
              type="button"
              onClick={() => setBooked(true)}
              className="rounded bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
            >
              Book Peer Interview (Uses 1 Credit)
            </button>

            {booked ? (
              <div className="rounded-md border border-success/40 bg-success-container/40 p-3 font-mono text-xs text-on-success-container">
                Scheduled ({peerFormat}) · Live Meeting Room Ready (No
                Recording)
              </div>
            ) : null}
          </section>

          {/* Peer Scorecard Submission */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setScorecardSubmitted(true);
            }}
            className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Peer Scorecard &amp; AI Quality Check
              </h2>
              <ShieldCheck className="h-5 w-5 text-success" />
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Observed Strength
              </span>
              <input
                type="text"
                required
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="Clear explanation of PostgreSQL B-Tree scan trade-offs"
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
                placeholder="Quantify latency impact when discussing indexing"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-on-surface-variant">
                Private Speaking Delivery Feedback (Candidate-only)
              </span>
              <textarea
                rows={2}
                value={privateDeliveryFeedback}
                onChange={(e) => setPrivateDeliveryFeedback(e.target.value)}
                placeholder="Slow down slightly during system diagram walkthrough..."
                className="rounded border border-outline-variant bg-surface-container-high p-3 text-sm text-on-surface"
              />
            </label>

            <div className="flex items-center gap-2 text-xs text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Scorecards are append-only once submitted and checked for
                specificity by AI.
              </span>
            </div>

            <button
              type="submit"
              className="rounded bg-secondary px-4 py-2.5 text-sm font-semibold text-on-surface hover:bg-secondary/90"
            >
              Submit Peer Scorecard
            </button>

            {scorecardSubmitted ? (
              <div className="rounded-md border border-success/40 bg-success-container/40 p-3 font-mono text-xs text-on-success-container">
                AI Quality Check: isSpecific=true · isConstructive=true ·
                contributionScore=92
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </LearnerShell>
  );
}

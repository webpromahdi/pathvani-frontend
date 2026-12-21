"use client";

import { CalendarPlus, Video } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MentorShell } from "@/components/mentor-shell";

interface SlotItem {
  id: string;
  window: string;
  status:
    | "slot_open"
    | "scheduled"
    | "completed"
    | "no_show_candidate"
    | "tech_failure_redo";
  candidate?: string;
}

export default function MentorSchedulePage() {
  const [slots, setSlots] = useState<SlotItem[]>([
    {
      id: "demo-interview-1",
      window: "2026-12-20 20:00–20:10 BDT",
      status: "scheduled",
      candidate: "Tanvir Hasan",
    },
    {
      id: "slot-open-2",
      window: "2026-12-21 21:00–21:10 BDT",
      status: "slot_open",
    },
  ]);
  const [startAt, setStartAt] = useState("2026-12-22T20:00");

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setSlots((prev) => [
      {
        id: `slot-${Date.now()}`,
        window: `${startAt.replace("T", " ")} (10 min)`,
        status: "slot_open",
      },
      ...prev,
    ]);
  };

  return (
    <MentorShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Availability &amp; Interview Queue
            </h1>
            <p className="font-mono text-xs text-on-surface-variant">
              Live 10-minute interviews only — no audio/video recordings stored.
            </p>
          </div>
        </header>

        <form
          onSubmit={handleAddSlot}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-outline bg-surface-container p-5"
        >
          <label className="flex flex-col gap-1">
            <span className="text-xs text-on-surface-variant">
              Publish 10-Min Availability Slot (Asia/Dhaka)
            </span>
            <input
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
          >
            <CalendarPlus className="h-4 w-4" />
            Publish Slot
          </button>
        </form>

        <section className="flex flex-col gap-3">
          {slots.map((slot) => (
            <article
              key={slot.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-outline bg-surface-container p-4 font-mono text-xs"
            >
              <div>
                <span className="text-on-surface font-semibold">
                  {slot.window}
                </span>
                {slot.candidate ? (
                  <span className="ml-2 text-primary">· {slot.candidate}</span>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-on-surface-variant">
                  {slot.status}
                </span>
                {slot.status === "scheduled" ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded border border-primary/40 px-2.5 py-1 text-primary">
                      <Video className="h-3.5 w-3.5" />
                      Live Room
                    </span>
                    <Link
                      href={`/mentor/scorecards/${slot.id}`}
                      className="rounded bg-secondary px-3 py-1 text-on-surface"
                    >
                      Grade
                    </Link>
                  </>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      </div>
    </MentorShell>
  );
}

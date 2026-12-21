"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell } from "@/components/admin-shell";
import { apiRequest } from "@/lib/api";
import type { ExtendedPauseRequest } from "@/types/api";

interface BatchItem {
  id: string;
  name: string;
  code: string;
  capacity: number;
  status: string;
  startDate: string;
}

export default function AdminOperationsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"batches" | "pauses">("batches");

  const batchesQuery = useQuery({
    queryKey: ["admin-batches"],
    queryFn: async () => {
      const res = await apiRequest<BatchItem[]>("/batches");
      return res.data ?? [];
    },
  });

  const pausesQuery = useQuery({
    queryKey: ["admin-extended-pauses"],
    queryFn: async () => {
      const res = await apiRequest<ExtendedPauseRequest[]>(
        "/sprints/admin/extended-pauses",
      );
      return res.data ?? [];
    },
  });

  const reviewPauseMutation = useMutation({
    mutationFn: async ({
      id,
      decision,
    }: {
      id: string;
      decision: "approved" | "rejected";
    }) =>
      apiRequest(`/sprints/admin/extended-pauses/${id}/review`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          resolutionNote: `Reviewed via Platform Admin Operations (${decision})`,
        }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin-extended-pauses"],
      });
    },
  });

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <header className="border-b border-outline pb-5">
          <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
            Batches, Enrollments &amp; Extended Pause Queue
          </h1>
          <p className="text-xs text-on-surface-variant">
            Manage cohort batches and review learner extended pause requests.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-1 rounded-md border border-outline bg-surface-container-high p-1">
          <button
            type="button"
            onClick={() => setTab("batches")}
            className={`rounded px-3 py-2 text-xs font-semibold ${
              tab === "batches"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant"
            }`}
          >
            Batches ({batchesQuery.data?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setTab("pauses")}
            className={`rounded px-3 py-2 text-xs font-semibold ${
              tab === "pauses"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant"
            }`}
          >
            Extended Pause Queue ({pausesQuery.data?.length ?? 0})
          </button>
        </div>

        {tab === "batches" ? (
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(batchesQuery.data ?? []).map((b) => (
              <article
                key={b.id}
                className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-container p-5 font-mono text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-primary">{b.code}</span>
                  <span className="rounded-full bg-surface-container-high px-2 py-0.5">
                    {b.status}
                  </span>
                </div>
                <h2 className="font-headline text-base font-semibold text-on-surface">
                  {b.name}
                </h2>
                <span className="text-on-surface-variant">
                  Capacity: {b.capacity} · Start: {b.startDate}
                </span>
              </article>
            ))}
            {(batchesQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No batches loaded.
              </p>
            ) : null}
          </section>
        ) : (
          <section className="flex flex-col gap-3">
            {(pausesQuery.data ?? []).map((req) => (
              <article
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-outline bg-surface-container p-4 text-xs"
              >
                <div>
                  <span className="font-mono text-primary">{req.status}</span>
                  <p className="mt-1 text-on-surface">{req.reason}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      reviewPauseMutation.mutate({
                        id: req.id,
                        decision: "approved",
                      })
                    }
                    className="rounded bg-success px-3 py-1.5 font-semibold text-on-success"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reviewPauseMutation.mutate({
                        id: req.id,
                        decision: "rejected",
                      })
                    }
                    className="rounded bg-error px-3 py-1.5 font-semibold text-on-error"
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
            {(pausesQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No extended pause requests in queue.
              </p>
            ) : null}
          </section>
        )}
      </div>
    </AdminShell>
  );
}

"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell } from "@/components/admin-shell";
import { apiRequest } from "@/lib/api";
import type { CareerTrackSummary } from "@/types/api";

export default function AdminTracksPage() {
  const [selectedTrackId, setSelectedTrackId] = useState<string>("");
  const [queryText, setQueryText] = useState("PostgreSQL indexing");
  const [ragResult, setRagResult] = useState<string | null>(null);

  const tracksQuery = useQuery({
    queryKey: ["admin-tracks"],
    queryFn: async () => {
      const res = await apiRequest<CareerTrackSummary[]>(
        "/career-tracks?includeInactive=true",
      );
      return res.data ?? [];
    },
  });

  const aiStatusQuery = useQuery({
    queryKey: ["admin-ai-status"],
    queryFn: async () => {
      const res = await apiRequest<Record<string, unknown>>("/ai-gateway/status");
      return res.data;
    },
  });

  const ragMutation = useMutation({
    mutationFn: async () => {
      const trackId = selectedTrackId || tracksQuery.data?.[0]?.id;
      if (!trackId) throw new Error("No track");
      const res = await apiRequest<Record<string, unknown>>(
        "/ai-gateway/rag-preview",
        {
          method: "POST",
          body: JSON.stringify({
            careerTrackId: trackId,
            queryText,
          }),
        },
      );
      return res.data;
    },
    onSuccess: (data) => {
      setRagResult(JSON.stringify(data, null, 2));
    },
  });

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <header className="border-b border-outline pb-5">
          <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
            Career Tracks, Knowledge Packs &amp; AI Gateway
          </h1>
          <p className="text-xs text-on-surface-variant">
            Manage career tracks, Role Knowledge Packs, and AI retrieval
            diagnostics.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(tracksQuery.data ?? []).map((t) => (
            <article
              key={t.id}
              className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-container p-5"
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-primary">{t.category}</span>
                <span>{t.isActive ? "active" : "inactive"}</span>
              </div>
              <h2 className="font-headline text-base font-semibold text-on-surface">
                {t.name}
              </h2>
              <p className="text-xs text-on-surface-variant">{t.description}</p>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              AI Gateway &amp; RAG Context Preview
            </h2>
            <span className="font-mono text-xs text-success">
              {aiStatusQuery.data ? "Gateway Ready" : "Checking..."}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={selectedTrackId}
              onChange={(e) => setSelectedTrackId(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
            >
              {(tracksQuery.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="flex-1 rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
            />
            <button
              type="button"
              onClick={() => ragMutation.mutate()}
              className="rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
            >
              Preview RAG
            </button>
          </div>

          {ragResult ? (
            <pre className="max-h-60 overflow-auto rounded border border-outline bg-surface p-3 font-mono text-[11px] text-primary">
              {ragResult}
            </pre>
          ) : null}
        </section>
      </div>
    </AdminShell>
  );
}

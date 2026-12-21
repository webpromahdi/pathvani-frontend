"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Clock,
  FileText,
  Play,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LearnerShell } from "@/components/learner-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type { DiagnosticStatusResponse, Enrollment } from "@/types/api";

export default function DiagnoseHubPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("enrollmentId");
    if (id) setEnrollmentId(id);
  }, []);

  const enrollmentsQuery = useQuery({
    queryKey: ["my-enrollments"],
    enabled: !enrollmentId,
    queryFn: async () => {
      const res = await apiRequest<Enrollment[]>("/enrollments/me");
      return res.data ?? [];
    },
  });

  const activeEnrollmentId =
    enrollmentId ?? enrollmentsQuery.data?.[0]?.id ?? null;

  const statusQuery = useQuery({
    queryKey: ["diagnose-status", activeEnrollmentId],
    enabled: Boolean(activeEnrollmentId),
    queryFn: async () => {
      const res = await apiRequest<DiagnosticStatusResponse>(
        `/diagnose/enrollments/${activeEnrollmentId}/status`,
      );
      return res.data;
    },
  });

  const uploadCvMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!activeEnrollmentId) throw new Error("No active enrollment.");
      const formData = new FormData();
      formData.append("cv", file);
      return apiRequest(`/diagnose/enrollments/${activeEnrollmentId}/cv`, {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: () => {
      setUploadError(null);
      void queryClient.invalidateQueries({
        queryKey: ["diagnose-status", activeEnrollmentId],
      });
    },
    onError: (err) => {
      setUploadError(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Upload failed",
      );
    },
  });

  const statusData = statusQuery.data;
  const diagStatus = statusData?.status ?? "not_started";
  const cvAsset = statusData?.cvAsset;

  return (
    <LearnerShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-bold tracking-tight text-on-surface md:text-3xl">
              Diagnose Hub &amp; Temporary CV Upload
            </h1>
            <p className="text-xs text-on-surface-variant">
              Assess your current readiness and optionally upload a CV for
              personalized gap analysis.
            </p>
          </div>
          {activeEnrollmentId ? (
            <span className="rounded-full border border-primary/40 bg-primary-container px-3 py-1 font-mono text-xs text-on-primary-container">
              Status: {diagStatus}
            </span>
          ) : null}
        </header>

        {!activeEnrollmentId && !enrollmentsQuery.isLoading ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-outline bg-surface-container p-8 text-center">
            <p className="text-sm text-on-surface-variant">
              You don&apos;t have an active Career Track enrollment yet.
            </p>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
            >
              <span>Select Career Track</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Temporary CV Upload Card */}
            <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Temporary CV Upload (Optional)
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning-container px-2.5 py-0.5 font-mono text-xs text-on-warning-container">
                  <Clock className="h-3 w-3" />
                  Auto-Expires
                </span>
              </div>

              <p className="text-xs text-on-surface-variant">
                Uploaded CVs include a mandatory expiry timestamp for automatic
                cleanup.
              </p>

              {uploadError ? (
                <div
                  role="alert"
                  className="rounded border border-error/40 bg-error-container p-3 font-mono text-xs text-on-error-container"
                >
                  {uploadError}
                </div>
              ) : null}

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant bg-surface-container-high p-8 text-center transition-colors hover:border-primary/60">
                <UploadCloud className="h-8 w-8 text-primary" />
                <span className="text-sm font-medium text-on-surface">
                  {uploadCvMutation.isPending
                    ? "Uploading CV..."
                    : "Click to upload PDF or DOCX"}
                </span>
                <span className="font-mono text-xs text-on-surface-variant">
                  PDF or DOCX up to 5 MB
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadCvMutation.mutate(file);
                  }}
                />
              </label>

              {cvAsset ? (
                <div className="flex items-center justify-between gap-3 rounded-md border border-outline bg-surface p-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate text-xs font-semibold text-on-surface">
                        {cvAsset.fileName}
                      </span>
                      <span className="font-mono text-[11px] text-warning">
                        Expires: {new Date(cvAsset.expiresAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-success-container px-2 py-0.5 font-mono text-[11px] text-on-success-container">
                    Attached
                  </span>
                </div>
              ) : null}
            </section>

            {/* Diagnostic Launch Card */}
            <section className="flex flex-col justify-between gap-6 rounded-lg border border-primary/40 bg-surface-container p-6 lg:col-span-6">
              <div className="flex flex-col gap-3">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Baseline Skill Diagnostic
                </h2>
                <p className="text-sm text-on-surface-variant">
                  Complete a short multi-stage technical assessment grounded in
                  your Career Track&apos;s active Role Knowledge Pack. Your
                  answers are auto-saved as drafts and evaluated by AI to build
                  your initial Skill Map.
                </p>
                <div className="rounded-md border border-outline bg-surface p-3 font-mono text-xs text-on-surface-variant">
                  Stage 01 Diagnose · Free Tier · Draft auto-save enabled
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {diagStatus === "evaluated" ? (
                  <Link
                    href={`/diagnose/report?enrollmentId=${activeEnrollmentId}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded bg-success px-5 py-3 text-sm font-semibold text-on-success hover:bg-success/90"
                  >
                    <span>View AI Skill-Gap Report</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/diagnose/assessment?enrollmentId=${activeEnrollmentId}`,
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-5 py-3 text-sm font-semibold text-on-primary hover:bg-primary/90"
                  >
                    <Play className="h-4 w-4" />
                    <span>
                      {diagStatus === "in_progress"
                        ? "Resume Diagnostic Draft"
                        : "Start Diagnostic Assessment"}
                    </span>
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </LearnerShell>
  );
}

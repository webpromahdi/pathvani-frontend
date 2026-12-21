"use client";

import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/admin-shell";

const MOCK_QUEUE = [
  {
    id: "rr-1",
    requestType: "mentor_screening",
    target: "Dr. Farhana Kabir",
    status: "open",
  },
  {
    id: "rr-2",
    requestType: "score_dispute",
    target: "Interview #demo-interview-1",
    status: "in_review",
  },
  {
    id: "rr-3",
    requestType: "job_approval",
    target: "Pathao Tech — Junior Backend Engineer",
    status: "open",
  },
];

export default function AdminTrustSafetyPage() {
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);
  const [revokeCode, setRevokeCode] = useState("PV-2026-BKD-8F3A9C");
  const [revokeReason, setRevokeReason] = useState("");
  const [revoked, setRevoked] = useState(false);

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <header className="border-b border-outline pb-5">
          <div className="flex items-center gap-2">
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Trust, Moderation, Disputes &amp; Passport Revocation
            </h1>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex flex-col gap-3 rounded-lg border border-outline bg-surface-container p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Unified Review Requests Queue
              </h2>
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>

            {MOCK_QUEUE.map((item) => {
              const done = resolvedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-outline bg-surface p-3.5 text-xs"
                >
                  <div>
                    <span className="font-mono text-primary">
                      {item.requestType}
                    </span>
                    <p className="mt-0.5 text-on-surface">{item.target}</p>
                  </div>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => setResolvedIds((prev) => [...prev, item.id])}
                    className={`rounded px-3 py-1.5 font-semibold ${
                      done
                        ? "bg-success-container text-on-success-container"
                        : "bg-primary text-on-primary"
                    }`}
                  >
                    {done ? "Resolved ✓" : "Approve / Resolve"}
                  </button>
                </div>
              );
            })}
          </section>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setRevoked(true);
            }}
            className="flex flex-col gap-4 rounded-lg border border-error/40 bg-surface-container p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Readiness Passport Revocation
              </h2>
              <ShieldAlert className="h-5 w-5 text-error" />
            </div>
            <p className="text-xs text-on-surface-variant">
              Passports are revoked, never deleted. Revocation is permanently
              audit-logged.
            </p>
            <input
              type="text"
              required
              value={revokeCode}
              onChange={(e) => setRevokeCode(e.target.value)}
              className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
            />
            <textarea
              rows={3}
              required
              minLength={10}
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="Mandatory revocationReason..."
              className="rounded border border-outline-variant bg-surface-container-high p-3 text-xs text-on-surface"
            />
            <button
              type="submit"
              className="rounded bg-error px-4 py-2.5 text-xs font-semibold text-on-error"
            >
              Revoke Passport
            </button>
            {revoked ? (
              <p className="font-mono text-xs text-error">
                Passport {revokeCode} marked revoked (audit-logged).
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </AdminShell>
  );
}

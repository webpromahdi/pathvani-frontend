"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AdminShell } from "@/components/admin-shell";
import { apiRequest } from "@/lib/api";
import type { PaymentRecord } from "@/types/api";

interface ConfigItem {
  id: string;
  configType: string;
  version: number;
  isActive: boolean;
}

interface AuditLogItem {
  id: string;
  category: string;
  action: string;
  targetType: string;
  createdAt: string;
}

export default function AdminGovernancePage() {
  const [tab, setTab] = useState<"payments" | "configs" | "audits">("payments");

  const paymentsQuery = useQuery({
    queryKey: ["admin-payments"],
    queryFn: async () => {
      const res = await apiRequest<PaymentRecord[]>("/payments");
      return res.data ?? [];
    },
  });

  const configsQuery = useQuery({
    queryKey: ["admin-configs"],
    queryFn: async () => {
      const res = await apiRequest<ConfigItem[]>("/configurations");
      return res.data ?? [];
    },
  });

  const auditsQuery = useQuery({
    queryKey: ["admin-audits"],
    queryFn: async () => {
      const res = await apiRequest<AuditLogItem[]>("/audit-logs");
      return res.data ?? [];
    },
  });

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <header className="border-b border-outline pb-5">
          <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
            Payments, Versioned Configs &amp; Audit Logs
          </h1>
          <p className="text-xs text-on-surface-variant">
            Review transactions, versioned platform configurations, and audit
            trails.
          </p>
        </header>

        <div className="grid grid-cols-3 gap-1 rounded-md border border-outline bg-surface-container-high p-1">
          {(["payments", "configs", "audits"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded px-3 py-2 text-xs font-semibold capitalize ${
                tab === t
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "payments" ? (
          <section className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-container p-5 font-mono text-xs">
            {(paymentsQuery.data ?? []).map((p) => (
              <div
                key={p.id}
                className="flex justify-between rounded border border-outline bg-surface px-3 py-2"
              >
                <span>
                  ৳{Math.round(p.amountPoisha / 100)} · {p.provider}
                </span>
                <span className="text-primary">{p.status}</span>
              </div>
            ))}
            {(paymentsQuery.data ?? []).length === 0 ? (
              <p className="text-on-surface-variant">No payments found.</p>
            ) : null}
          </section>
        ) : null}

        {tab === "configs" ? (
          <section className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-container p-5 font-mono text-xs">
            {(configsQuery.data ?? []).map((c) => (
              <div
                key={c.id}
                className="flex justify-between rounded border border-outline bg-surface px-3 py-2"
              >
                <span>
                  {c.configType} · v{c.version}
                </span>
                <span
                  className={
                    c.isActive ? "text-success" : "text-on-surface-variant"
                  }
                >
                  {c.isActive ? "active" : "archived"}
                </span>
              </div>
            ))}
          </section>
        ) : null}

        {tab === "audits" ? (
          <section className="flex flex-col gap-2 rounded-lg border border-outline bg-surface-container p-5 font-mono text-xs">
            {(auditsQuery.data ?? []).map((a) => (
              <div
                key={a.id}
                className="flex justify-between rounded border border-outline bg-surface px-3 py-2"
              >
                <span>
                  [{a.category}] {a.action} ({a.targetType})
                </span>
                <span className="text-on-surface-variant">
                  {new Date(a.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </section>
        ) : null}
      </div>
    </AdminShell>
  );
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/admin-shell";
import { ApiError, apiRequest } from "@/lib/api";
import type { AuthUser, UserRole, UserStatus } from "@/types/api";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [search, setSearch] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"mentor" | "platform_admin" | "recruiter">(
    "mentor",
  );
  const [credentialsSummary, setCredentialsSummary] = useState("");
  const [banner, setBanner] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ["admin-users", roleFilter, search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: "1", limit: "25" });
      if (roleFilter) params.set("role", roleFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await apiRequest<AuthUser[]>(`/users?${params.toString()}`);
      return res.data ?? [];
    },
  });

  const provisionMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/users", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          role,
          ...(role === "mentor" && credentialsSummary.trim()
            ? {
                mentorProfile: {
                  expertiseTrackIds: [],
                  credentialsSummary: credentialsSummary.trim(),
                },
              }
            : {}),
        }),
      }),
    onSuccess: () => {
      setShowInvite(false);
      setFullName("");
      setEmail("");
      setCredentialsSummary("");
      setBanner("Account provisioned and email invite dispatched.");
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => {
      setBanner(
        err instanceof ApiError ? `${err.code}: ${err.message}` : "Failed to provision user.",
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: UserStatus;
    }) =>
      apiRequest(`/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          reason: "Updated via Platform Admin Users hub",
        }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
  });

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-outline pb-5">
          <div>
            <h1 className="font-headline text-2xl font-bold text-on-surface md:text-3xl">
              Users &amp; Role Provisioning
            </h1>
            <p className="text-xs text-on-surface-variant">
              Manage platform accounts, invite mentors and staff, and update
              account statuses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowInvite((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
          >
            <UserPlus className="h-4 w-4" />
            Invite Mentor / Staff
          </button>
        </header>

        {banner ? (
          <div className="rounded-md border border-primary/40 bg-primary-container/30 p-3 font-mono text-xs text-on-primary-container">
            {banner}
          </div>
        ) : null}

        {showInvite ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              provisionMutation.mutate();
            }}
            className="flex flex-col gap-4 rounded-lg border border-primary/40 bg-surface-container p-6"
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Provision Non-Learner Account
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
              <select
                value={role}
                onChange={(e) =>
                  setRole(
                    e.target.value as "mentor" | "platform_admin" | "recruiter",
                  )
                }
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              >
                <option value="mentor">Mentor</option>
                <option value="platform_admin">Platform Admin</option>
                <option value="recruiter">Recruiter</option>
              </select>
            </div>
            {role === "mentor" ? (
              <input
                type="text"
                value={credentialsSummary}
                onChange={(e) => setCredentialsSummary(e.target.value)}
                placeholder="Mentor credentials summary (optional)"
                className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
              />
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="rounded border border-outline-variant px-3 py-1.5 text-xs text-on-surface-variant"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={provisionMutation.isPending}
                className="rounded bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary"
              >
                Send Invite
              </button>
            </div>
          </form>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="flex-1 rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-sm text-on-surface"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
            className="rounded border border-outline-variant bg-surface-container-high px-3 py-2 font-mono text-xs text-on-surface"
          >
            <option value="">All Roles</option>
            <option value="learner">learner</option>
            <option value="mentor">mentor</option>
            <option value="platform_admin">platform_admin</option>
            <option value="recruiter">recruiter</option>
          </select>
        </div>

        <section className="overflow-x-auto rounded-lg border border-outline bg-surface-container p-4">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-outline text-on-surface-variant">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(usersQuery.data ?? []).map((u) => (
                <tr key={u.id} className="border-b border-outline/60">
                  <td className="py-2.5 pr-4 text-on-surface">{u.fullName}</td>
                  <td className="py-2.5 pr-4 text-on-surface-variant">
                    {u.email}
                  </td>
                  <td className="py-2.5 pr-4 text-primary">{u.role}</td>
                  <td className="py-2.5 pr-4">{u.status}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        statusMutation.mutate({
                          id: u.id,
                          status:
                            u.status === "suspended" ? "active" : "suspended",
                        })
                      }
                      className="text-warning hover:underline"
                    >
                      {u.status === "suspended" ? "Activate" : "Suspend"}
                    </button>
                  </td>
                </tr>
              ))}
              {(usersQuery.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 text-center text-on-surface-variant"
                  >
                    Sign in as Platform Admin to load live users.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>
      </div>
    </AdminShell>
  );
}

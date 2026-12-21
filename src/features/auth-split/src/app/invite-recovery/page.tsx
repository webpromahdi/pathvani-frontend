"use client";

import { useMutation } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthNavbar } from "@/components/auth-navbar";
import { ApiError, apiRequest } from "@/lib/api";

type SecurityTab = "invite" | "forgot" | "reset" | "change";

export default function InviteRecoveryPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SecurityTab>("invite");
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Accept Invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviteConfirm, setInviteConfirm] = useState("");

  // Forgot & Reset state
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [changeNewPassword, setChangeNewPassword] = useState("");

  useEffect(() => {
    const hash = window.location.hash.replace("#", "") as SecurityTab;
    if (["invite", "forgot", "reset", "change"].includes(hash)) {
      setActiveTab(hash);
    }
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");
    const emailParam = params.get("email");
    if (tokenParam) setInviteToken(tokenParam);
    if (emailParam) setInviteEmail(emailParam);
  }, []);

  const acceptInviteMutation = useMutation({
    mutationFn: async () => {
      if (invitePassword !== inviteConfirm) {
        throw new ApiError("Passwords do not match.", 400, "PASSWORD_MISMATCH");
      }
      return apiRequest("/auth/accept-invite", {
        method: "POST",
        body: JSON.stringify({
          email: inviteEmail.trim().toLowerCase(),
          inviteToken: inviteToken.trim(),
          password: invitePassword,
        }),
      });
    },
    onSuccess: () => {
      setStatusBanner({
        type: "success",
        text: "Invite accepted. Redirecting to Sign In...",
      });
      router.push("/login");
    },
    onError: (err) => {
      setStatusBanner({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to accept invite.",
      });
    },
  });

  const forgotMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: recoveryEmail.trim().toLowerCase() }),
      }),
    onSuccess: () => {
      setStatusBanner({
        type: "success",
        text: "If the account exists, a 6-digit reset OTP has been sent.",
      });
      setActiveTab("reset");
    },
    onError: (err) => {
      setStatusBanner({
        type: "error",
        text: err instanceof ApiError ? err.message : "Request failed.",
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: recoveryEmail.trim().toLowerCase(),
          otp: resetOtp.trim(),
          newPassword: resetNewPassword,
        }),
      }),
    onSuccess: () => {
      setStatusBanner({
        type: "success",
        text: "Password reset complete. Redirecting to Sign In...",
      });
      router.push("/login");
    },
    onError: (err) => {
      setStatusBanner({
        type: "error",
        text: err instanceof ApiError ? err.message : "Password reset failed.",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const body: { currentPassword?: string; newPassword: string } = {
        newPassword: changeNewPassword,
      };
      if (currentPassword.trim().length > 0) {
        body.currentPassword = currentPassword;
      }
      return apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      setStatusBanner({
        type: "success",
        text: "Password updated successfully.",
      });
      setCurrentPassword("");
      setChangeNewPassword("");
    },
    onError: (err) => {
      setStatusBanner({
        type: "error",
        text: err instanceof ApiError ? err.message : "Update failed.",
      });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/auth/logout-all", { method: "POST" }),
    onSuccess: () => {
      router.push("/login");
    },
  });

  const tabs: Array<{ id: SecurityTab; label: string }> = [
    { id: "invite", label: "Accept Invite" },
    { id: "forgot", label: "Forgot Password" },
    { id: "reset", label: "Reset Password" },
    { id: "change", label: "Change Password" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AuthNavbar
        rightAction={{ href: "/login", label: "Back to Sign In" }}
      />

      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <section className="flex w-full max-w-2xl flex-col gap-6 rounded-lg border border-outline bg-surface-container p-6 md:p-8">
          <header className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl font-semibold text-on-surface">
              Account Activation &amp; Security
            </h1>
            <p className="text-xs text-on-surface-variant">
              Accept an admin-provisioned invite, recover a forgotten password
              via 6-digit OTP, or update a forced temporary password.
            </p>
          </header>

          {statusBanner ? (
            <div
              role="status"
              className={`rounded-md border p-3 font-mono text-xs ${
                statusBanner.type === "success"
                  ? "border-success/40 bg-success-container text-on-success-container"
                  : "border-error/40 bg-error-container text-on-error-container"
              }`}
            >
              {statusBanner.text}
            </div>
          ) : null}

          <div
            role="tablist"
            aria-label="Account recovery options"
            className="grid grid-cols-2 gap-1 rounded-md border border-outline bg-surface-container-high p-1 sm:grid-cols-4"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusBanner(null);
                    setActiveTab(tab.id);
                  }}
                  className={`rounded px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "invite" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                acceptInviteMutation.mutate();
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-outline pb-2">
                <span className="font-headline text-lg font-semibold text-on-surface">
                  Accept Mentor / Admin Invite
                </span>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  Invited Email
                </span>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="mentor@pathvani.dev"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  Invite Token (from URL query)
                </span>
                <input
                  type="text"
                  required
                  minLength={16}
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="Paste invite token"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-primary focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface">
                    Set Password
                  </span>
                  <input
                    type="password"
                    required
                    value={invitePassword}
                    onChange={(e) => setInvitePassword(e.target.value)}
                    placeholder="Minimum 8 chars"
                    className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface">
                    Confirm Password
                  </span>
                  <input
                    type="password"
                    required
                    value={inviteConfirm}
                    onChange={(e) => setInviteConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={acceptInviteMutation.isPending}
                className="w-full rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
              >
                {acceptInviteMutation.isPending
                  ? "Activating..."
                  : "Activate Account & Sign In"}
              </button>
            </form>
          ) : null}

          {activeTab === "forgot" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                forgotMutation.mutate();
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-outline pb-2">
                <span className="font-headline text-lg font-semibold text-on-surface">
                  Request Password Reset OTP
                </span>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  Account Email
                </span>
                <input
                  type="email"
                  required
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="you@example.dev"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <button
                type="submit"
                disabled={forgotMutation.isPending}
                className="w-full rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
              >
                {forgotMutation.isPending
                  ? "Sending OTP..."
                  : "Send 6-Digit Reset OTP"}
              </button>
            </form>
          ) : null}

          {activeTab === "reset" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                resetMutation.mutate();
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-outline pb-2">
                <span className="font-headline text-lg font-semibold text-on-surface">
                  Reset Password with OTP
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface">
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="you@example.dev"
                    className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface">
                    6-Digit OTP
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={resetOtp}
                    onChange={(e) =>
                      setResetOtp(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="123456"
                    className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  New Password
                </span>
                <input
                  type="password"
                  required
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <button
                type="submit"
                disabled={resetMutation.isPending}
                className="w-full rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
              >
                {resetMutation.isPending
                  ? "Resetting..."
                  : "Reset Password & Return to Login"}
              </button>
            </form>
          ) : null}

          {activeTab === "change" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                changePasswordMutation.mutate();
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-outline pb-2">
                <span className="font-headline text-lg font-semibold text-on-surface">
                  Change Password
                </span>
              </div>

              <div className="rounded-md border border-warning/40 bg-warning-container/40 p-3 text-xs text-on-warning-container">
                If you are signing in with a temporary password, current
                password is optional.
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  Current Password{" "}
                  <span className="font-normal text-on-surface-variant">
                    (optional if temp-password forced)
                  </span>
                </span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  New Password
                </span>
                <input
                  type="password"
                  required
                  value={changeNewPassword}
                  onChange={(e) => setChangeNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="flex flex-col items-stretch justify-between gap-2 pt-2 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                  className="rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90 disabled:opacity-60"
                >
                  {changePasswordMutation.isPending
                    ? "Updating..."
                    : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={() => logoutAllMutation.mutate()}
                  disabled={logoutAllMutation.isPending}
                  className="inline-flex items-center justify-center gap-1.5 rounded border border-error/40 bg-error-container px-4 py-2.5 text-sm font-semibold text-on-error-container hover:bg-error-container/80"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Logout All Devices</span>
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </main>
    </div>
  );
}

"use client";

import { useMutation } from "@tanstack/react-query";
import { AlertCircle, KeyRound, Mail, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthNavbar } from "@/components/auth-navbar";
import { API_BASE_URL, ApiError, apiRequest } from "@/lib/api";
import type { AuthUser, LoginResult } from "@/types/api";

function getPostLoginRoute(user: AuthUser): string {
  if (user.mustChangePassword) {
    return "/invite-recovery#change";
  }
  if (user.role === "mentor") return "/mentor/dashboard";
  if (user.role === "platform_admin") return "/admin/users";
  return "/dashboard";
}

export default function SharedLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorState, setErrorState] = useState<{
    status: number;
    code: string;
    message: string;
  } | null>(null);

  const loginMutation = useMutation({
    mutationFn: async () => {
      await apiRequest<LoginResult>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const meRes = await apiRequest<{ user: AuthUser }>("/auth/me");
      return meRes.data?.user;
    },
    onSuccess: (user) => {
      setErrorState(null);
      if (user) {
        router.push(getPostLoginRoute(user));
      } else {
        router.push("/dashboard");
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorState({
          status: err.status,
          code: err.code,
          message: err.message,
        });
      } else {
        setErrorState({
          status: 500,
          code: "NETWORK_ERROR",
          message: "Unable to connect to Pathvani backend.",
        });
      }
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AuthNavbar
        rightAction={{ href: "/register", label: "Register as Learner" }}
      />

      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="flex w-full max-w-md flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-lg border border-outline bg-surface-container p-6 md:p-8">
            <header className="flex flex-col gap-1 border-b border-outline pb-4">
              <div className="flex items-center justify-between">
                <h1 className="font-headline text-2xl font-semibold text-on-surface">
                  Sign in to Pathvani
                </h1>
                <span className="font-mono text-xs text-on-surface-variant">
                  All Roles
                </span>
              </div>
              <p className="text-xs text-on-surface-variant">
                Shared authentication for Learners, Mentors, and Platform
                Admins.
              </p>
            </header>

            {errorState ? (
              <div
                role="alert"
                className={`flex items-start gap-2.5 rounded-md border p-3 ${
                  errorState.status === 429
                    ? "border-warning/40 bg-warning-container text-on-warning-container"
                    : "border-error/40 bg-error-container text-on-error-container"
                }`}
              >
                {errorState.status === 429 ? (
                  <Timer className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-xs font-medium">
                    {errorState.status} · {errorState.code}
                  </span>
                  <span className="text-xs">{errorState.message}</span>
                </div>
              </div>
            ) : null}

            <a
              href={`${API_BASE_URL}/auth/google`}
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:border-primary/60"
            >
              <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Continue with Google</span>
            </a>

            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-outline" />
              <span className="font-mono text-xs text-on-surface-variant">
                OR EMAIL &amp; PASSWORD
              </span>
              <div className="h-px flex-1 bg-outline" />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loginMutation.mutate();
              }}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-on-surface">
                  Email Address
                </span>
                <div className="relative flex items-center">
                  <Mail
                    className="pointer-events-none absolute left-3.5 h-4 w-4 text-on-surface-variant"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@pathvani.dev"
                    className="w-full rounded border border-outline-variant bg-surface-container-high py-2.5 pl-10 pr-3.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </label>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-medium text-on-surface"
                  >
                    Password
                  </label>
                  <Link
                    href="/invite-recovery#forgot"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="inline-flex w-full items-center justify-center rounded bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                {loginMutation.isPending ? "Signing In..." : "Sign In"}
              </button>
            </form>

            <footer className="flex flex-col gap-2 border-t border-outline pt-3 text-center">
              <Link
                href="/invite-recovery#invite"
                className="text-xs font-medium text-primary hover:underline"
              >
                Accept Admin Invite (Mentor / Staff)
              </Link>
              <p className="text-xs text-on-surface-variant">
                New Learner?{" "}
                <Link
                  href="/register"
                  className="font-medium text-primary hover:underline"
                >
                  Start Free Diagnose
                </Link>
              </p>
            </footer>
          </section>
        </div>
      </main>
    </div>
  );
}

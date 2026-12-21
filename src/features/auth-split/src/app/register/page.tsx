"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AuthNavbar } from "@/components/auth-navbar";
import { API_BASE_URL, ApiError, apiRequest } from "@/lib/api";

export default function LearnerRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [otpDigits, setOtpDigits] = useState<string[]>([
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  const [countdown, setCountdown] = useState(300);
  const [resendNotice, setResendNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 2 || countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [step, countdown]);

  const passwordChecks = useMemo(
    () => [
      { label: ">= 8 chars", ok: password.length >= 8 },
      { label: "Uppercase", ok: /[A-Z]/.test(password) },
      { label: "Lowercase", ok: /[a-z]/.test(password) },
      { label: "Number", ok: /[0-9]/.test(password) },
      { label: "Special", ok: /[^A-Za-z0-9]/.test(password) },
    ],
    [password],
  );

  const registerMutation = useMutation({
    mutationFn: async () => {
      const payload: {
        fullName: string;
        email: string;
        password: string;
        phone?: string;
      } = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      };
      if (phone.trim().length > 0) {
        payload.phone = phone.trim();
      }
      return apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      setErrorMsg(null);
      setCountdown(300);
      setStep(2);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMsg(`${err.code}: ${err.message}`);
      } else {
        setErrorMsg("Unable to register right now. Please try again.");
      }
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async () => {
      const otp = otpDigits.join("");
      return apiRequest("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
        }),
      });
    },
    onSuccess: () => {
      setErrorMsg(null);
      router.push("/login?verified=1");
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMsg(`${err.code}: ${err.message}`);
      } else {
        setErrorMsg("OTP verification failed.");
      }
    },
  });

  const resendOtpMutation = useMutation({
    mutationFn: async () =>
      apiRequest("/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      }),
    onSuccess: () => {
      setErrorMsg(null);
      setResendNotice(true);
      setCountdown(300);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMsg(`${err.code}: ${err.message}`);
      }
    },
  });

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const mm = String(Math.floor(countdown / 60)).padStart(2, "0");
  const ss = String(countdown % 60).padStart(2, "0");

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AuthNavbar
        rightAction={{ href: "/login", label: "Sign In" }}
      />

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-6 py-10 lg:grid-cols-12">
        {/* Left Context Panel */}
        <section className="flex flex-col gap-6 lg:col-span-5">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-primary/30 bg-primary-container px-3 py-1 font-mono text-xs text-on-primary-container">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Learner Self-Registration (Free Diagnose Included)</span>
          </div>

          <h1 className="font-headline text-3xl font-bold tracking-tight text-on-surface">
            Create your Pathvani Learner account
          </h1>

          <p className="text-sm leading-relaxed text-on-surface-variant">
            Only Learners self-register here. Mentors, Platform Admins, and
            Recruiters are provisioned by Platform Admin and activate via invite
            link.
          </p>

          <div className="flex flex-col gap-2.5 rounded-lg border border-outline bg-surface-container p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface">
                Registration Flow
              </span>
              <span className="font-mono text-xs text-primary">
                {step === 1
                  ? "Step 1 of 2 · Register"
                  : "Step 2 of 2 · Verify OTP"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`rounded border px-3 py-2 text-left font-mono text-xs ${
                  step === 1
                    ? "border-primary/40 bg-primary-container text-on-primary-container"
                    : "border-outline bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                }`}
              >
                01 Account Details
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className={`rounded border px-3 py-2 text-left font-mono text-xs ${
                  step === 2
                    ? "border-primary/40 bg-primary-container text-on-primary-container"
                    : "border-outline bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                }`}
              >
                02 Email Verification
              </button>
            </div>
          </div>

          <p className="text-xs text-on-surface-variant">
            Invited as a Mentor or Staff?{" "}
            <Link
              href="/invite-recovery#invite"
              className="font-medium text-primary hover:underline"
            >
              Accept Admin Invite →
            </Link>
          </p>
        </section>

        {/* Right Terminal Auth Card */}
        <section className="lg:col-span-7">
          <div className="rounded-lg border border-outline bg-surface-container p-6 md:p-8">
            {errorMsg ? (
              <div
                role="alert"
                className="mb-4 rounded-md border border-error/40 bg-error-container p-3 font-mono text-xs text-on-error-container"
              >
                {errorMsg}
              </div>
            ) : null}

            {step === 1 ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  registerMutation.mutate();
                }}
                className="flex flex-col gap-4"
              >
                <header className="flex flex-col gap-1 border-b border-outline pb-4">
                  <h2 className="font-headline text-2xl font-semibold text-on-surface">
                    Step 1 · Learner Details
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Enter your details to receive a 6-digit verification code.
                  </p>
                </header>

                <a
                  href={`${API_BASE_URL}/auth/google`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-high px-4 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:border-primary/60"
                >
                  <KeyRound
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>Continue with Google</span>
                </a>

                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-outline" />
                  <span className="font-mono text-xs text-on-surface-variant">
                    OR EMAIL + OTP
                  </span>
                  <div className="h-px flex-1 bg-outline" />
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-on-surface">
                    Full Name
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={160}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Tanvir Hasan"
                    className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <span className="text-xs text-on-surface-variant">
                    2–160 characters · displayed on your Readiness Passport
                  </span>
                </label>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                        placeholder="you@domain.com"
                        className="w-full rounded border border-outline-variant bg-surface-container-high py-2.5 pl-10 pr-3.5 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-on-surface">
                      Phone{" "}
                      <span className="font-normal text-on-surface-variant">
                        (optional, 7–32 chars)
                      </span>
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+8801XXXXXXXXX"
                      className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-on-surface">
                      Password
                    </span>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full rounded border border-outline-variant bg-surface-container-high px-3.5 py-2.5 font-mono text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <div
                    className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-5"
                    aria-label="Password strength checklist"
                  >
                    {passwordChecks.map((rule) => (
                      <span
                        key={rule.label}
                        className={`rounded px-2 py-1 text-center font-mono text-xs ${
                          rule.ok
                            ? "bg-success-container text-on-success-container"
                            : "border border-outline bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {rule.label}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={registerMutation.isPending}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  {registerMutation.isPending
                    ? "Creating Account..."
                    : "Create Learner Account & Send OTP"}
                </button>

                <p className="text-center text-xs text-on-surface-variant">
                  Already registered?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-primary hover:underline"
                  >
                    Sign in to your account
                  </Link>
                </p>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyOtpMutation.mutate();
                }}
                className="flex flex-col gap-4"
              >
                <header className="flex flex-col gap-1 border-b border-outline pb-4">
                  <h2 className="font-headline text-2xl font-semibold text-on-surface">
                    Step 2 · Verify Email OTP
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Enter the 6-digit code sent to your email.
                  </p>
                </header>

                <div className="flex items-center justify-between gap-4 rounded-md border border-outline bg-surface-container-high p-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-on-surface-variant">
                      6-digit code sent to
                    </span>
                    <span className="font-mono text-sm text-on-surface">
                      {email || "your email"}
                    </span>
                  </div>
                  <span className="rounded-full bg-warning-container px-3 py-1 font-mono text-xs text-on-warning-container tabular-nums">
                    {mm}:{ss}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-on-surface">
                    Enter 6-Digit Numeric OTP
                  </span>
                  <div className="grid grid-cols-6 gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        maxLength={1}
                        inputMode="numeric"
                        aria-label={`OTP digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="h-12 rounded border border-primary/60 bg-surface-container-high text-center font-mono text-xl font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={resendOtpMutation.isPending}
                    onClick={() => resendOtpMutation.mutate()}
                    className="font-mono text-xs text-primary hover:underline"
                  >
                    Resend OTP
                  </button>
                  {resendNotice ? (
                    <span className="font-mono text-xs text-success">
                      New OTP dispatched
                    </span>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={
                    verifyOtpMutation.isPending ||
                    otpDigits.join("").length !== 6
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  {verifyOtpMutation.isPending
                    ? "Verifying..."
                    : "Verify & Continue to Sign In"}
                </button>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-on-surface-variant hover:text-on-surface"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit registration details</span>
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

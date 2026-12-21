"use client";

import {
  Award,
  BadgeCheck,
  Bot,
  Briefcase,
  CalendarDays,
  Compass,
  CreditCard,
  FileSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  PauseCircle,
  Swords,
  Terminal,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { apiRequest } from "@/lib/api";

interface LearnerShellProps {
  badge?: string;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Command Center", icon: LayoutDashboard },
  { href: "/onboarding", label: "Track & Intake", icon: Compass },
  { href: "/diagnose", label: "Diagnose Hub", icon: FileSearch },
  { href: "/sprint", label: "Weekly Sprint", icon: CalendarDays },
  { href: "/sprint/pauses", label: "Sprint Pauses", icon: PauseCircle },
  { href: "/quest", label: "Career Quest", icon: Swords },
  { href: "/coach", label: "AI Coach & CV", icon: Bot },
  { href: "/readiness", label: "Readiness & Ledger", icon: Award },
  { href: "/peer-interviews", label: "Peer Squads", icon: Users },
  { href: "/mentor-interviews", label: "Mentor Mocks", icon: UserCheck },
  { href: "/passport", label: "Readiness Passport", icon: BadgeCheck },
  { href: "/jobs", label: "Verified Jobs", icon: Briefcase },
  { href: "/billing", label: "Billing & Pass", icon: CreditCard },
];

export function LearnerShell({ badge, children }: LearnerShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    }
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-outline bg-surface-container md:flex">
        <div className="flex flex-col gap-6 p-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded border border-primary/40 bg-primary-container text-primary">
              <Terminal className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-base font-semibold text-on-surface">
                Pathvani
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                Learner Portal
              </span>
            </div>
          </Link>

          <nav aria-label="Learner navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "border border-primary/40 bg-primary-container text-on-primary-container"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-outline p-5">
          <span className="rounded-full border border-primary/30 bg-primary-container px-2.5 py-1 text-center font-mono text-xs text-on-primary-container">
            Role: Learner
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-xs font-medium text-on-surface-variant hover:border-error/50 hover:text-on-error-container"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-outline bg-surface px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="rounded border border-outline-variant bg-surface-container p-1.5 text-on-surface md:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            {badge ? (
              <span className="rounded-full border border-primary/30 bg-primary-container px-3 py-1 font-mono text-xs font-medium text-on-primary-container">
                {badge}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/invite-recovery#change"
              className="font-mono text-xs text-on-surface-variant hover:text-primary"
            >
              Security
            </Link>
          </div>
        </header>

        {mobileOpen ? (
          <nav className="flex flex-col gap-1 border-b border-outline bg-surface-container p-4 md:hidden">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded px-3 py-2 text-sm text-on-surface hover:bg-surface-container-high"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

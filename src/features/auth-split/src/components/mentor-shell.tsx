"use client";

import {
  CalendarClock,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Terminal,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { apiRequest } from "@/lib/api";

const MENTOR_NAV = [
  { href: "/mentor/dashboard", label: "Mentor Dashboard", icon: LayoutDashboard },
  { href: "/mentor/schedule", label: "Availability & Queue", icon: CalendarClock },
  {
    href: "/mentor/learners/demo-enrollment-1",
    label: "Learner Summary",
    icon: Users,
  },
  {
    href: "/mentor/scorecards/demo-interview-1",
    label: "Scorecard & Rubric",
    icon: ClipboardCheck,
  },
];

export function MentorShell({
  badge,
  children,
}: {
  badge?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-outline bg-surface-container md:flex">
        <div className="flex flex-col gap-6 p-5">
          <Link href="/mentor/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded border border-secondary/40 bg-secondary-container text-secondary">
              <Terminal className="h-5 w-5" />
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-base font-semibold text-on-surface">
                Pathvani
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                Mentor Portal
              </span>
            </div>
          </Link>

          <nav aria-label="Mentor navigation" className="flex flex-col gap-1.5">
            {MENTOR_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href.split("/").slice(0, 3).join("/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "border border-secondary/40 bg-secondary-container text-on-secondary-container"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-outline p-5">
          <span className="rounded-full border border-secondary/30 bg-secondary-container px-2.5 py-1 text-center font-mono text-xs text-on-secondary-container">
            Role: Mentor
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-high px-3 py-2 text-xs font-medium text-on-surface-variant hover:border-error/50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-outline bg-surface px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded border border-outline-variant bg-surface-container p-1.5 text-on-surface md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            {badge ? (
              <span className="rounded-full border border-secondary/40 bg-secondary-container px-3 py-1 font-mono text-xs font-medium text-on-secondary-container">
                {badge}
              </span>
            ) : null}
          </div>
          <Link
            href="/invite-recovery#change"
            className="font-mono text-xs text-on-surface-variant hover:text-primary"
          >
            Security
          </Link>
        </header>

        {mobileOpen ? (
          <nav className="flex flex-col gap-1 border-b border-outline bg-surface-container p-4 md:hidden">
            {MENTOR_NAV.map((item) => (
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

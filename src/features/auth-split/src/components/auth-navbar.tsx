import Link from "next/link";
import { Terminal } from "lucide-react";

interface AuthNavbarProps {
  badge?: string;
  rightAction?: {
    href: string;
    label: string;
  };
}

export function AuthNavbar({ badge, rightAction }: AuthNavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-surface">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
        <Link
          href="/"
          className="flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded border border-primary/40 bg-primary-container text-primary">
            <Terminal className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-headline text-lg font-semibold tracking-tight text-on-surface">
            Pathvani
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {badge ? (
            <span className="rounded-full border border-success/30 bg-success-container px-3 py-1 font-mono text-xs font-medium text-on-success-container">
              {badge}
            </span>
          ) : null}
          {rightAction ? (
            <Link
              href={rightAction.href}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {rightAction.label}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}

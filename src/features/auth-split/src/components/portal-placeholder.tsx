import Link from "next/link";
import { AuthNavbar } from "@/components/auth-navbar";

export function PortalPlaceholder({
  badge,
  title,
  description,
}: {
  badge: string;
  title: string;
  description: string;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AuthNavbar
        badge={badge}
        rightAction={{ href: "/login", label: "Switch Account" }}
      />
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <section className="flex w-full max-w-lg flex-col gap-4 rounded-lg border border-outline bg-surface-container p-8 text-center">
          <span className="mx-auto rounded-full border border-primary/40 bg-primary-container px-3 py-1 font-mono text-xs text-on-primary-container">
            {badge}
          </span>
          <h1 className="font-headline text-2xl font-bold text-on-surface">
            {title}
          </h1>
          <p className="text-sm text-on-surface-variant">{description}</p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary/90"
            >
              Back to Landing
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

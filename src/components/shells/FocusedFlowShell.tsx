import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FocusedFlowShellProps {
	homeHref: string;
	homeLabel: string;
	exitHref: string;
	exitLabel: string;
	headerCenter?: ReactNode;
	mobileProgress?: ReactNode;
	footer?: ReactNode;
	maxWidthClassName?: string;
	mainClassName?: string;
	children: ReactNode;
}

/** Distraction-free focused flow shell (used for Onboarding, Checkout, etc.). */
export default function FocusedFlowShell({
	homeHref,
	homeLabel,
	exitHref,
	exitLabel,
	headerCenter,
	mobileProgress,
	footer,
	maxWidthClassName = "max-w-5xl",
	mainClassName = "px-4 py-8 sm:px-6 sm:py-12",
	children,
}: FocusedFlowShellProps) {
	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="sticky top-0 z-30 border-b bg-background">
				<div className="mx-auto flex h-(--header-height) w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
					<AppLink href={homeHref} aria-label={homeLabel}>
						<BrandLogo size="sm" />
					</AppLink>
					{headerCenter}
					<Button
						asChild
						variant="outline"
						size="lg"
						className="h-9 px-3 text-[13px]"
					>
						<AppLink href={exitHref}>{exitLabel}</AppLink>
					</Button>
				</div>
			</header>
			<main id="main" className={cn("flex-1", mainClassName)}>
				<div className={cn("mx-auto w-full", maxWidthClassName)}>
					{mobileProgress}
					{children}
				</div>
			</main>
			{footer}
		</div>
	);
}

"use client";

import { CheckIcon, ShieldCheckIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";

const CHECKOUT_STEPS = [
	{ id: "checkout", label: "Review & Terms", href: LEARNER_ROUTES.checkout },
	{
		id: "payment",
		label: "Sandbox Payment",
		href: LEARNER_ROUTES.checkoutPayment,
	},
	{ id: "status", label: "Verification", href: LEARNER_ROUTES.checkoutStatus },
] as const;

function resolveStepIndex(pathname: string): number {
	if (pathname.startsWith(LEARNER_ROUTES.checkoutStatus)) return 2;
	if (pathname.startsWith(LEARNER_ROUTES.checkoutPayment)) return 1;
	return 0;
}

/** Focused checkout shell without the dashboard sidebar. */
export default function CheckoutLayout({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const activeIndex = resolveStepIndex(pathname);

	return (
		<div className="flex min-h-svh flex-col bg-background">
			<header className="sticky top-0 z-30 border-b bg-background">
				<div className="mx-auto flex h-(--header-height) w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
					<AppLink
						href={LEARNER_ROUTES.home}
						aria-label="Pathvani learner overview"
					>
						<BrandLogo size="sm" />
					</AppLink>

					<nav
						aria-label="Checkout progress"
						className="hidden items-center gap-6 md:flex"
					>
						{CHECKOUT_STEPS.map((step, index) => {
							const done = index < activeIndex;
							const current = index === activeIndex;
							return (
								<div
									key={step.id}
									aria-current={current ? "step" : undefined}
									className="flex items-center gap-2 text-xs"
								>
									<span
										className={cn(
											"inline-flex size-5 items-center justify-center border font-mono text-[11px]",
											done
												? "border-primary bg-primary text-primary-foreground"
												: current
													? "border-primary text-primary font-semibold"
													: "border-border text-muted-foreground",
										)}
									>
										{done ? (
											<CheckIcon className="size-3" aria-hidden="true" />
										) : (
											index + 1
										)}
									</span>
									<span
										className={cn(
											current
												? "font-medium text-foreground"
												: done
													? "text-foreground"
													: "text-muted-foreground",
										)}
									>
										{step.label}
									</span>
								</div>
							);
						})}
					</nav>

					<Button
						asChild
						variant="outline"
						size="lg"
						className="h-9 px-3 text-[13px]"
					>
						<AppLink href={LEARNER_ROUTES.account}>Exit Checkout</AppLink>
					</Button>
				</div>
			</header>

			<main id="main" className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
				<div className="mx-auto w-full max-w-5xl">
					<div className="mb-6 flex items-center justify-between border-b pb-3 text-xs text-muted-foreground md:hidden">
						<span className="font-mono uppercase tracking-wider text-primary">
							Step {activeIndex + 1} of {CHECKOUT_STEPS.length}
						</span>
						<span className="font-medium text-foreground">
							{CHECKOUT_STEPS[activeIndex]?.label}
						</span>
					</div>
					{children}
				</div>
			</main>

			<footer className="border-t bg-surface px-4 py-4 text-xs text-muted-foreground sm:px-6">
				<div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
					<span className="inline-flex items-center gap-1.5">
						<ShieldCheckIcon
							className="size-3.5 text-primary"
							aria-hidden="true"
						/>
						Sandbox prototype checkout · No real payment credentials are
						requested or charged.
					</span>
					<span className="font-mono">One-time BDT · No auto-renewal</span>
				</div>
			</footer>
		</div>
	);
}

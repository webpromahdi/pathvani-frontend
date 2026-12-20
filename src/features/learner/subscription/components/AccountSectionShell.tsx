"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import AppLink from "@/components/shared/AppLink";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

const ACCOUNT_TABS = [
	{ label: "Subscription", href: LEARNER_ROUTES.subscription, exact: true },
	{
		label: "Payment History",
		href: LEARNER_ROUTES.accountPayments,
		exact: false,
	},
	{ label: "My Batch", href: LEARNER_ROUTES.accountBatch, exact: false },
] as const;

type AccountSectionShellProps = {
	title?: string;
	description?: string;
	actions?: ReactNode;
	children: ReactNode;
};

/** Shared route-based section header and tab bar for Account and Pass screens. */
export default function AccountSectionShell({
	title = "Account and Pass",
	description = "Review your 3-Month Pass status, payment records, refund eligibility, and assigned Batch.",
	actions,
	children,
}: AccountSectionShellProps) {
	const pathname = usePathname();

	return (
		<div className="flex flex-col gap-8">
			<WorkspacePageHeader
				eyebrow="Account"
				title={title}
				description={description}
				actions={actions}
			/>

			<nav
				aria-label="Account sections"
				className="flex gap-6 overflow-x-auto border-b"
			>
				{ACCOUNT_TABS.map((tab) => {
					const active = tab.exact
						? pathname === tab.href
						: pathname === tab.href || pathname.startsWith(`${tab.href}/`);
					return (
						<AppLink
							key={tab.href}
							href={tab.href}
							aria-current={active ? "page" : undefined}
							className={cn(
								"relative inline-flex h-11 shrink-0 items-center text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring",
								active
									? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							{tab.label}
						</AppLink>
					);
				})}
			</nav>

			{children}
		</div>
	);
}

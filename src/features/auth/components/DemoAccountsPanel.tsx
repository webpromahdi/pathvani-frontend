"use client";

import { FlaskConicalIcon } from "lucide-react";
import { type DemoAccount, getAuthDemoHints } from "@/api/clients/auth.client";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";

/** Prototype helper that fills the login form with fictional demo credentials. */
export default function DemoAccountsPanel({
	onSelect,
}: {
	onSelect: (account: DemoAccount) => void;
}) {
	const hints = getAuthDemoHints();
	if (!hints) return null;

	return (
		<Accordion
			type="single"
			collapsible
			className="border border-dashed border-input bg-surface"
		>
			<AccordionItem value="demo">
				<AccordionTrigger className="items-center px-3.5 py-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground hover:no-underline">
					<span className="flex items-center gap-2">
						<FlaskConicalIcon
							className="size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>Prototype demo accounts</span>
					</span>
				</AccordionTrigger>
				<AccordionContent className="px-3 pb-3">
					<ul className="max-h-56 divide-y overflow-y-auto overscroll-contain border border-border bg-background [scrollbar-gutter:stable] sm:max-h-64">
						{hints.demoAccounts.map((account) => (
							<li key={account.email}>
								<button
									type="button"
									onClick={() => onSelect(account)}
									className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors outline-none hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
								>
									<span className="min-w-0">
										<span className="block text-xs font-medium text-foreground">
											{account.label}
										</span>
										<span className="block truncate font-mono text-[11px] text-muted-foreground">
											{account.email}
										</span>
									</span>
									<span className="shrink-0 text-[11px] text-muted-foreground">
										{account.description}
									</span>
								</button>
							</li>
						))}
					</ul>
				</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}

"use client";

import { CheckIcon, FlaskConicalIcon } from "lucide-react";
import type { DemoAccountOption } from "@/api/contracts/auth";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

/**
 * Local development helper populated strictly from server-configured seeded accounts.
 * Renders nothing in production or when `ENABLE_DEMO_ACCOUNTS` is not enabled.
 */
export default function DemoAccountsPanel({
	accounts,
	selectedEmail,
	onSelect,
}: {
	accounts: DemoAccountOption[];
	selectedEmail?: string | null;
	onSelect: (account: DemoAccountOption) => void;
}) {
	if (accounts.length === 0) return null;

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
						<span>Demo Accounts</span>
					</span>
				</AccordionTrigger>
				<AccordionContent className="px-3 pb-3">
					<ul className="max-h-56 divide-y overflow-y-auto overscroll-contain border border-border bg-background [scrollbar-gutter:stable] sm:max-h-64">
						{accounts.map((account) => {
							const isSelected =
								selectedEmail?.toLowerCase() === account.email.toLowerCase();
							return (
								<li key={account.email}>
									<button
										type="button"
										aria-pressed={isSelected}
										onClick={() => onSelect(account)}
										className={cn(
											"flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors outline-none hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
											isSelected && "bg-secondary/80",
										)}
									>
										<span className="min-w-0">
											<span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
												<span>{account.label}</span>
												{isSelected ? (
													<CheckIcon
														className="size-3.5 shrink-0 text-success"
														aria-hidden="true"
													/>
												) : null}
											</span>
											<span className="block truncate font-mono text-[11px] text-muted-foreground">
												{account.email}
											</span>
										</span>
										<span className="shrink-0 text-[11px] text-muted-foreground">
											{isSelected ? "Password ready" : account.description}
										</span>
									</button>
								</li>
							);
						})}
					</ul>
				</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}

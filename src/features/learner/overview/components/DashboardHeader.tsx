"use client";

import { CalendarIcon } from "lucide-react";
import type { DashboardWelcomeModel } from "@/features/learner/overview/lib/dashboard-selectors";

interface DashboardHeaderProps {
	model: DashboardWelcomeModel;
}

/** Personalized greeting row with weekly preparation progress and Asia/Dhaka date. */
export default function DashboardHeader({ model }: DashboardHeaderProps) {
	return (
		<header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
			<div className="min-w-0">
				<h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[2rem]/tight">
					Welcome back, {model.firstName}
				</h1>
				<p className="mt-1.5 text-sm/relaxed text-muted-foreground sm:text-[15px]/relaxed">
					{model.subtitle}
				</p>
			</div>

			{model.dateLabel ? (
				<time
					dateTime={model.calendarDate || undefined}
					className="inline-flex shrink-0 items-center gap-2 pt-0.5 text-sm font-medium text-muted-foreground sm:pt-2"
				>
					<CalendarIcon
						className="size-4 shrink-0 text-muted-foreground/85"
						aria-hidden="true"
					/>
					<span className="sr-only">Today in Bangladesh time: </span>
					<span className="tabular-nums">{model.dateLabel}</span>
				</time>
			) : null}
		</header>
	);
}

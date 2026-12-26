"use client";

import {
	ArrowRightIcon,
	AwardIcon,
	CalendarClockIcon,
	CheckCircle2Icon,
	ClockIcon,
	CompassIcon,
	FileTextIcon,
	InfoIcon,
	LayersIcon,
	LayoutGridIcon,
	LockIcon,
	RefreshCwIcon,
	UsersIcon,
	ZapIcon,
} from "lucide-react";
import { useState } from "react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import type {
	DashboardActivityCategory,
	DashboardActivityItem,
	DashboardTodayActivitiesModel,
} from "@/features/learner/overview/lib/dashboard-selectors";
import { cn } from "@/lib/utils";

interface TodayActivitiesCardProps {
	model: DashboardTodayActivitiesModel;
	isSprintError?: boolean;
	onRetrySprint?: () => void;
}

function getCategoryIconAndTone(item: DashboardActivityItem) {
	if (item.category === "mission" && item.status === "in_progress") {
		return {
			Icon: ZapIcon,
			tileClass: "bg-primary/10 text-primary dark:bg-primary/18",
		};
	}

	const map: Record<
		DashboardActivityCategory,
		{ Icon: typeof LayoutGridIcon; tileClass: string }
	> = {
		mission: {
			Icon: LayoutGridIcon,
			tileClass: "bg-primary/10 text-primary dark:bg-primary/18",
		},
		review: {
			Icon: LayersIcon,
			tileClass: "bg-success/12 text-success dark:bg-success/18",
		},
		checkpoint: {
			Icon: AwardIcon,
			tileClass: "bg-highlight/12 text-highlight-strong dark:bg-highlight/20",
		},
		daily_quest: {
			Icon: ZapIcon,
			tileClass: "bg-primary/10 text-primary dark:bg-primary/18",
		},
		interview: {
			Icon: UsersIcon,
			tileClass: "bg-muted text-muted-foreground",
		},
		setup: {
			Icon: CompassIcon,
			tileClass: "bg-secondary text-primary",
		},
		diagnostic: {
			Icon: CompassIcon,
			tileClass: "bg-primary/10 text-primary dark:bg-primary/18",
		},
		record: {
			Icon: FileTextIcon,
			tileClass: "bg-muted text-muted-foreground",
		},
	};

	return map[item.category];
}

function ActivityStatusReadout({ item }: { item: DashboardActivityItem }) {
	switch (item.status) {
		case "completed":
			return (
				<span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-success sm:text-sm">
					<CheckCircle2Icon className="size-4 shrink-0" aria-hidden="true" />
					<span>{item.statusLabel}</span>
				</span>
			);
		case "in_progress":
			return (
				<span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
					<span
						aria-hidden="true"
						className="size-2 shrink-0 rounded-full bg-primary"
					/>
					<span>{item.statusLabel}</span>
				</span>
			);
		case "scheduled":
			return (
				<span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
					<ClockIcon className="size-3.5 shrink-0" aria-hidden="true" />
					<span>{item.statusLabel}</span>
				</span>
			);
		case "due":
			return (
				<span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-highlight-strong sm:text-sm">
					<span
						aria-hidden="true"
						className="size-2 shrink-0 rounded-full bg-highlight"
					/>
					<span>{item.statusLabel}</span>
				</span>
			);
		case "locked":
			return (
				<span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
					<LockIcon className="size-3.5 shrink-0" aria-hidden="true" />
					<span>{item.statusLabel}</span>
				</span>
			);
		case "ready":
		case "readonly":
			return (
				<span className="inline-flex shrink-0 items-center text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
					{item.statusLabel}
				</span>
			);
	}
}

function ActivityRowContent({ item }: { item: DashboardActivityItem }) {
	const { Icon, tileClass } = getCategoryIconAndTone(item);
	return (
		<>
			<span
				aria-hidden="true"
				className={cn(
					"flex size-9 shrink-0 items-center justify-center",
					tileClass,
				)}
			>
				<Icon className="size-[18px] stroke-[1.8]" />
			</span>

			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
					{item.title}
				</p>
				<p className="mt-0.5 truncate text-xs text-muted-foreground">
					{item.subtitle}
				</p>
			</div>

			<ActivityStatusReadout item={item} />
		</>
	);
}

/**
 * Today's activities list with completion status and contextual navigation.
 * Adapts smoothly across active Sprint days, rest/pause days, onboarding, and expired states.
 */
export default function TodayActivitiesCard({
	model,
	isSprintError = false,
	onRetrySprint,
}: TodayActivitiesCardProps) {
	const [inspectedItem, setInspectedItem] =
		useState<DashboardActivityItem | null>(null);

	return (
		<>
			<section
				aria-labelledby="today-activities-heading"
				className="flex flex-col border border-border bg-card"
			>
				<div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-4 sm:px-6">
					<h2
						id="today-activities-heading"
						className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
					>
						{model.heading}
					</h2>
					{model.summaryLabel ? (
						<span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
							{model.summaryLabel}
						</span>
					) : null}
				</div>

				{isSprintError ? (
					<div
						role="alert"
						className="mx-5 mb-4 flex flex-wrap items-center justify-between gap-3 border-l-2 border-destructive bg-surface px-4 py-3 text-xs sm:mx-6"
					>
						<p className="text-muted-foreground">
							Could not load today&apos;s Sprint schedule. Showing available
							activities below.
						</p>
						{onRetrySprint ? (
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={onRetrySprint}
								className="shrink-0"
							>
								<RefreshCwIcon className="size-3.5" aria-hidden="true" />
								Retry
							</Button>
						) : null}
					</div>
				) : null}

				{model.dayNotice ? (
					<div
						role="status"
						className={cn(
							"mx-5 mb-4 flex items-start gap-3 border-l-2 bg-surface px-4 py-3 text-xs/relaxed sm:mx-6",
							model.dayNotice.tone === "paused" ||
								model.dayNotice.tone === "pending_pause"
								? "border-warning"
								: "border-primary",
						)}
					>
						<CalendarClockIcon
							className={cn(
								"mt-0.5 size-4 shrink-0",
								model.dayNotice.tone === "paused" ||
									model.dayNotice.tone === "pending_pause"
									? "text-warning"
									: "text-primary",
							)}
							aria-hidden="true"
						/>
						<div className="min-w-0">
							<p className="font-semibold text-foreground">
								{model.dayNotice.title}
							</p>
							<p className="mt-0.5 text-muted-foreground">
								{model.dayNotice.detail}
							</p>
						</div>
					</div>
				) : null}

				{model.items.length > 0 ? (
					<ul className="divide-y divide-border/80 border-t border-border/80 px-5 sm:px-6">
						{model.items.map((item) => {
							const rowBaseClass =
								"flex w-full items-center justify-between gap-3.5 py-3.5 text-left";

							if (item.href) {
								return (
									<li key={item.id}>
										<AppLink
											href={item.href}
											className={cn(
												rowBaseClass,
												"-mx-5 w-[calc(100%+2.5rem)] px-5 transition-colors hover:bg-surface/80 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6",
											)}
										>
											<ActivityRowContent item={item} />
										</AppLink>
									</li>
								);
							}

							if (item.availabilityNote || item.prerequisiteNote) {
								return (
									<li key={item.id}>
										<button
											type="button"
											onClick={() => setInspectedItem(item)}
											className={cn(
												rowBaseClass,
												"-mx-5 w-[calc(100%+2.5rem)] px-5 transition-colors hover:bg-surface/80 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6",
											)}
										>
											<ActivityRowContent item={item} />
										</button>
									</li>
								);
							}

							return (
								<li key={item.id} className={rowBaseClass}>
									<ActivityRowContent item={item} />
								</li>
							);
						})}
					</ul>
				) : model.emptyMessage ? (
					<p className="border-t border-border/80 px-5 py-5 text-sm/relaxed text-muted-foreground sm:px-6">
						{model.emptyMessage}
					</p>
				) : null}

				<div className="border-t border-border/80 px-5 py-3.5 sm:px-6">
					<AppLink
						href={model.footerLink.href}
						className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
					>
						<span>{model.footerLink.label}</span>
						<ArrowRightIcon className="size-4" aria-hidden="true" />
					</AppLink>
				</div>
			</section>

			<Dialog
				open={Boolean(inspectedItem)}
				onOpenChange={(open) => {
					if (!open) setInspectedItem(null);
				}}
			>
				<DialogContent className="sm:max-w-md">
					{inspectedItem ? (
						<>
							<DialogHeader>
								<DialogTitle className="text-base font-bold">
									{inspectedItem.title}
								</DialogTitle>
								<DialogDescription className="text-xs">
									{inspectedItem.subtitle}
									{inspectedItem.estimatedMinutes
										? ` · ~${inspectedItem.estimatedMinutes} min`
										: ""}
								</DialogDescription>
							</DialogHeader>
							<div className="flex flex-col gap-3 text-sm/relaxed text-muted-foreground">
								{inspectedItem.availabilityNote ? (
									<p>{inspectedItem.availabilityNote}</p>
								) : null}
								{inspectedItem.prerequisiteNote ? (
									<div className="flex items-start gap-2.5 border-l-2 border-primary bg-surface px-3 py-2 text-xs text-foreground">
										<InfoIcon
											className="mt-0.5 size-3.5 shrink-0 text-primary"
											aria-hidden="true"
										/>
										<p>{inspectedItem.prerequisiteNote}</p>
									</div>
								) : null}
							</div>
							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									size="lg"
									onClick={() => setInspectedItem(null)}
								>
									Close
								</Button>
							</DialogFooter>
						</>
					) : null}
				</DialogContent>
			</Dialog>
		</>
	);
}

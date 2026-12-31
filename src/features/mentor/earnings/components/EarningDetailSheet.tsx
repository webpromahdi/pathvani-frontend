"use client";

import { ArrowRightIcon, InfoIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { MENTOR_ROUTES } from "@/config/routes";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatEarningDateTime } from "../../lib/schedule-utils";
import { useMentorStore } from "../../store/MentorStoreContext";
import type { InterviewEarningRecord } from "../../types";

interface EarningDetailSheetProps {
	record: InterviewEarningRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function EarningDetailSheet({
	record,
	open,
	onOpenChange,
}: EarningDetailSheetProps) {
	const { payouts } = useMentorStore();

	if (!record) return null;

	const linkedPayout = record.payoutId
		? (payouts.find((p) => p.id === record.payoutId) ?? null)
		: null;

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-bold tracking-tight">
						Interview earning details
					</SheetTitle>
					<SheetDescription>
						{formatEarningDateTime(record.date, record.startMinute)}
					</SheetDescription>
				</SheetHeader>

				<div className="flex flex-1 flex-col gap-5 p-6">
					<div className="flex items-center justify-between border bg-surface p-4">
						<div>
							<p className="text-xs text-muted-foreground">
								Illustrative amount
							</p>
							<p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
								{formatCurrency(record.amountBdt, "BDT")}
							</p>
						</div>
						<Badge
							variant="secondary"
							className={cn(
								"text-xs font-medium",
								record.status === "released"
									? "bg-success/15 text-success"
									: "bg-warning/15 text-warning",
							)}
						>
							{record.status === "released" ? "Released" : "Pending"}
						</Badge>
					</div>

					<dl className="divide-y border bg-card text-sm">
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">Career Track</dt>
							<dd className="font-medium text-foreground">
								{record.trackName}
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">
								Assigned candidate
							</dt>
							<dd className="font-medium text-foreground">
								{record.candidateName}
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">
								Scorecard status
							</dt>
							<dd className="font-medium text-foreground">
								{record.scorecardSubmitted
									? "Submitted & verified"
									: "Awaiting submission"}
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">Payout batch</dt>
							<dd className="font-mono text-xs text-foreground">
								{linkedPayout
									? `${linkedPayout.referenceCode} (${linkedPayout.periodLabel})`
									: "Scheduled for next weekly release"}
							</dd>
						</div>
					</dl>

					<div className="flex items-start gap-2 border bg-surface px-3.5 py-3 text-xs text-muted-foreground">
						<InfoIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							BDT figures are illustrative prototype values. Qualifying mentor
							earnings release after Scorecard submission.
						</span>
					</div>

					{record.interviewId ? (
						<Button asChild variant="outline" className="w-full gap-1.5">
							<AppLink
								href={MENTOR_ROUTES.scorecard(record.interviewId)}
								onClick={() => onOpenChange(false)}
							>
								{record.scorecardSubmitted
									? "View submitted scorecard"
									: "Complete scorecard"}
								<ArrowRightIcon className="size-4" aria-hidden="true" />
							</AppLink>
						</Button>
					) : null}
				</div>
			</SheetContent>
		</Sheet>
	);
}

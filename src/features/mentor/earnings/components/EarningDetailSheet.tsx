"use client";

import { ArrowRightIcon, InfoIcon } from "lucide-react";
import type {
	InterviewReleaseStage,
	MentorInterviewEarningItem,
} from "@/api/contracts/mentor";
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
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import {
	formatBdtAmountString,
	formatEarningIsoDhaka,
} from "../../lib/schedule-utils";

interface EarningDetailSheetProps {
	record: MentorInterviewEarningItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

function releaseStageLabel(stage: InterviewReleaseStage): string {
	switch (stage) {
		case "paid":
			return "Released";
		case "payout_pending":
			return "Payout pending";
		case "ready_for_release":
			return "Ready for release";
		case "in_hold_period":
			return "In hold period";
	}
}

export default function EarningDetailSheet({
	record,
	open,
	onOpenChange,
}: EarningDetailSheetProps) {
	if (!record) return null;

	const isReleased = record.releaseStage === "paid";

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
						{formatEarningIsoDhaka(record.completedAt)}
					</SheetDescription>
				</SheetHeader>

				<div className="flex flex-1 flex-col gap-5 p-6">
					<div className="flex items-center justify-between border bg-surface p-4">
						<div>
							<p className="text-xs text-muted-foreground">Net compensation</p>
							<p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
								{formatBdtAmountString(record.netBdt)}
							</p>
						</div>
						<Badge
							variant="secondary"
							className={cn(
								"text-xs font-medium",
								isReleased
									? "bg-success/15 text-success"
									: "bg-warning/15 text-warning",
							)}
						>
							{releaseStageLabel(record.releaseStage)}
						</Badge>
					</div>

					<dl className="divide-y border bg-card text-sm">
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">Career Track</dt>
							<dd className="font-medium text-foreground">
								{record.careerTrackName}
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
							<dt className="text-xs text-muted-foreground">Base rate</dt>
							<dd className="font-medium tabular-nums text-foreground">
								{formatBdtAmountString(record.basePoisha / 100)}
							</dd>
						</div>
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">
								Quality incentive
							</dt>
							<dd className="font-medium tabular-nums text-success">
								+{formatBdtAmountString(record.qualityBonusPoisha / 100)}
							</dd>
						</div>
						{record.penaltyDeductionPoisha > 0 ? (
							<div className="flex items-center justify-between gap-4 px-4 py-3">
								<dt className="text-xs text-muted-foreground">
									Dispute deduction
								</dt>
								<dd className="font-medium tabular-nums text-destructive">
									-{formatBdtAmountString(record.penaltyDeductionPoisha / 100)}
								</dd>
							</div>
						) : null}
						<div className="flex items-center justify-between gap-4 px-4 py-3">
							<dt className="text-xs text-muted-foreground">
								Release eligible date
							</dt>
							<dd className="font-medium text-foreground">
								{formatDhakaDateDayMonthYear(record.releaseEligibleDateDhaka)}
							</dd>
						</div>
					</dl>

					<div className="flex items-start gap-2 border bg-surface px-3.5 py-3 text-xs text-muted-foreground">
						<InfoIcon
							className="mt-0.5 size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<span>
							Compensation follows the active Pathvani staged-release policy and
							qualifying Scorecard quality rules.
						</span>
					</div>

					<Button asChild variant="outline" className="w-full gap-1.5">
						<AppLink
							href={MENTOR_ROUTES.scorecard(record.interviewId)}
							onClick={() => onOpenChange(false)}
						>
							View submitted scorecard
							<ArrowRightIcon className="size-4" aria-hidden="true" />
						</AppLink>
					</Button>
				</div>
			</SheetContent>
		</Sheet>
	);
}

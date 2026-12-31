"use client";

import { Building2Icon, CheckCircle2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { MentorPayoutProvider } from "@/api/contracts/mentor";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";
import { formatBdtAmountString } from "../../lib/schedule-utils";
import {
	useMentorPaymentDetail,
	useMentorProfile,
	useUpdateMentorProfile,
} from "../../shared/hooks/use-mentor-queries";

interface PayoutDetailSheetProps {
	paymentId: string | null;
	mode: "batch" | "settings";
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

const PROVIDER_LABELS: Record<MentorPayoutProvider, string> = {
	bank: "Bangladesh Bank Transfer (BEFTN)",
	bkash: "bKash Wallet",
	nagad: "Nagad Wallet",
};

export default function PayoutDetailSheet({
	paymentId,
	mode,
	open,
	onOpenChange,
}: PayoutDetailSheetProps) {
	const paymentDetailQuery = useMentorPaymentDetail(
		open && mode === "batch" ? paymentId : null,
	);
	const profileQuery = useMentorProfile();
	const updateProfileMutation = useUpdateMentorProfile();

	const currentPayoutMethod = profileQuery.data?.profile.payoutMethod ?? null;

	const [provider, setProvider] = useState<MentorPayoutProvider>(
		currentPayoutMethod?.provider ?? "bank",
	);
	const [accountMasked, setAccountMasked] = useState(
		currentPayoutMethod?.accountMasked ?? "",
	);

	useEffect(() => {
		if (!open || mode !== "settings") return;
		setProvider(currentPayoutMethod?.provider ?? "bank");
		setAccountMasked(currentPayoutMethod?.accountMasked ?? "");
	}, [
		currentPayoutMethod?.accountMasked,
		currentPayoutMethod?.provider,
		mode,
		open,
	]);

	const handleSavePayoutDetails = async (e: React.FormEvent) => {
		e.preventDefault();
		if (accountMasked.trim().length < 4) {
			toast.error(
				"Enter a masked account or wallet identifier (at least 4 characters).",
			);
			return;
		}
		try {
			await updateProfileMutation.mutateAsync({
				payoutMethod: {
					provider,
					accountMasked: accountMasked.trim(),
				},
			});
			toast.success("Payout details saved.");
			onOpenChange(false);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const detail = paymentDetailQuery.data;

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-bold tracking-tight">
						{mode === "batch"
							? `Payout ${detail?.providerRef ?? detail?.id.slice(0, 8) ?? "details"}`
							: "Payout details"}
					</SheetTitle>
					<SheetDescription>
						{mode === "batch"
							? "Settlement breakdown and covered interviews (Asia/Dhaka)."
							: "Configure your BDT payout destination for weekly releases."}
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{mode === "batch" ? (
							paymentDetailQuery.isPending ? (
								<LoadingState label="Loading payout details" />
							) : paymentDetailQuery.isError || !detail ? (
								<ErrorState
									description={getErrorMessage(paymentDetailQuery.error)}
									onRetry={() => void paymentDetailQuery.refetch()}
								/>
							) : (
								<>
									<div className="flex items-center justify-between border bg-surface p-4">
										<div>
											<p className="text-xs text-muted-foreground">
												Total payout
											</p>
											<p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
												{formatBdtAmountString(detail.amountBdt)}
											</p>
										</div>
										<Badge
											variant="secondary"
											className={cn(
												"gap-1 text-xs font-medium",
												detail.status === "completed"
													? "bg-success/15 text-success"
													: "bg-warning/15 text-warning",
											)}
										>
											<CheckCircle2Icon
												className="size-3.5"
												aria-hidden="true"
											/>
											{detail.status === "completed"
												? "Paid"
												: detail.status.replaceAll("_", " ")}
										</Badge>
									</div>

									<dl className="divide-y border bg-card text-sm">
										<div className="flex items-center justify-between gap-4 px-4 py-3">
											<dt className="text-xs text-muted-foreground">
												Settlement date
											</dt>
											<dd className="font-medium text-foreground">
												{detail.settledAt
													? formatDhakaDateDayMonthYear(detail.settledAt)
													: "Pending settlement"}
											</dd>
										</div>
										<div className="flex items-center justify-between gap-4 px-4 py-3">
											<dt className="text-xs text-muted-foreground">
												Qualifying interviews
											</dt>
											<dd className="font-medium tabular-nums text-foreground">
												{detail.breakdown.interviewsCount}
											</dd>
										</div>
										<div className="flex items-center justify-between gap-4 px-4 py-3">
											<dt className="text-xs text-muted-foreground">
												Base subtotal
											</dt>
											<dd className="font-medium tabular-nums text-foreground">
												{formatBdtAmountString(
													detail.breakdown.baseTotalPoisha / 100,
												)}
											</dd>
										</div>
										<div className="flex items-center justify-between gap-4 px-4 py-3">
											<dt className="text-xs text-muted-foreground">
												Quality bonuses
											</dt>
											<dd className="font-medium tabular-nums text-success">
												+
												{formatBdtAmountString(
													detail.breakdown.qualityBonusTotalPoisha / 100,
												)}
											</dd>
										</div>
										{detail.breakdown.penaltyDeductionTotalPoisha > 0 ? (
											<div className="flex items-center justify-between gap-4 px-4 py-3">
												<dt className="text-xs text-muted-foreground">
													Deductions
												</dt>
												<dd className="font-medium tabular-nums text-destructive">
													-
													{formatBdtAmountString(
														detail.breakdown.penaltyDeductionTotalPoisha / 100,
													)}
												</dd>
											</div>
										) : null}
										<div className="flex items-center justify-between gap-4 px-4 py-3">
											<dt className="text-xs text-muted-foreground">
												Reference
											</dt>
											<dd className="font-mono text-xs text-foreground">
												{detail.providerRef ?? detail.id.slice(0, 12)}
											</dd>
										</div>
									</dl>

									{detail.coveredInterviews.length > 0 ? (
										<section className="flex flex-col gap-2">
											<h3 className="text-xs font-semibold text-foreground">
												Covered interviews ({detail.coveredInterviews.length})
											</h3>
											<ul className="divide-y border bg-card text-xs">
												{detail.coveredInterviews.map((item) => (
													<li
														key={item.interviewId}
														className="flex items-center justify-between gap-3 px-4 py-2.5"
													>
														<span className="font-medium text-foreground">
															{item.careerTrackName}
														</span>
														<span className="font-mono text-[11px] text-muted-foreground">
															{formatDhakaDateDayMonthYear(
																item.scheduledStartAt,
															)}
														</span>
													</li>
												))}
											</ul>
										</section>
									) : null}
								</>
							)
						) : (
							<form
								onSubmit={(e) => void handleSavePayoutDetails(e)}
								className="flex flex-col gap-4"
								noValidate
							>
								<div className="flex items-start gap-3 border bg-surface p-4">
									<Building2Icon
										className="mt-0.5 size-5 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<div className="text-xs leading-relaxed text-muted-foreground">
										<p className="font-semibold text-foreground">
											{currentPayoutMethod
												? `${PROVIDER_LABELS[currentPayoutMethod.provider]} (${currentPayoutMethod.accountMasked})`
												: "No payout method configured yet"}
										</p>
										<p className="mt-0.5">
											Qualifying earnings are settled in BDT after the staged
											release hold period.
										</p>
									</div>
								</div>

								<Separator />

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-method">Payout provider</Label>
									<Select
										value={provider}
										onValueChange={(val) =>
											setProvider(val as MentorPayoutProvider)
										}
									>
										<SelectTrigger id="payout-method">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="bank">
												Bangladesh Bank Transfer (BEFTN)
											</SelectItem>
											<SelectItem value="bkash">bKash Wallet</SelectItem>
											<SelectItem value="nagad">Nagad Wallet</SelectItem>
										</SelectContent>
									</Select>
								</div>

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-mask">
										Masked account / wallet number
									</Label>
									<Input
										id="payout-mask"
										value={accountMasked}
										onChange={(e) => setAccountMasked(e.target.value)}
										placeholder="e.g. DBBL •••• 4821 or 017••••1234"
									/>
								</div>

								<div className="flex justify-end gap-2 pt-2">
									<Button
										type="button"
										variant="outline"
										onClick={() => onOpenChange(false)}
									>
										Cancel
									</Button>
									<Button
										type="submit"
										disabled={updateProfileMutation.isPending}
									>
										{updateProfileMutation.isPending
											? "Saving..."
											: "Save payout details"}
									</Button>
								</div>
							</form>
						)}
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}

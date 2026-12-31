"use client";

import { Building2Icon, CheckCircle2Icon, InfoIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { formatCurrency } from "@/lib/format";
import { useMentorStore } from "../../store/MentorStoreContext";
import type { PayoutDetails, PayoutRecord } from "../../types";

interface PayoutDetailSheetProps {
	payout: PayoutRecord | null;
	mode: "batch" | "settings";
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function PayoutDetailSheet({
	payout,
	mode,
	open,
	onOpenChange,
}: PayoutDetailSheetProps) {
	const { payoutDetails, updatePayoutDetails } = useMentorStore();

	const [method, setMethod] = useState<PayoutDetails["method"]>(
		payoutDetails.method,
	);
	const [institutionName, setInstitutionName] = useState(
		payoutDetails.institutionName,
	);
	const [accountHolderName, setAccountHolderName] = useState(
		payoutDetails.accountHolderName,
	);
	const [accountMask, setAccountMask] = useState(payoutDetails.accountMask);
	const [routingNote, setRoutingNote] = useState(payoutDetails.routingNote);

	const handleSavePayoutDetails = (e: React.FormEvent) => {
		e.preventDefault();
		if (!institutionName.trim() || !accountHolderName.trim()) {
			toast.error("Please provide institution and account holder names.");
			return;
		}
		updatePayoutDetails({
			method,
			institutionName: institutionName.trim(),
			accountHolderName: accountHolderName.trim(),
			accountMask: accountMask.trim() || "•••• 4821",
			routingNote: routingNote.trim(),
		});
		toast.success("Payout details updated locally.");
		onOpenChange(false);
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
			>
				<SheetHeader className="border-b px-6 py-5">
					<SheetTitle className="text-lg font-bold tracking-tight">
						{mode === "batch" && payout
							? `Payout ${payout.referenceCode}`
							: "Payout details"}
					</SheetTitle>
					<SheetDescription>
						{mode === "batch" && payout
							? `Period ${payout.periodLabel} · Bangladesh time (UTC+6)`
							: "Illustrative BDT settlement destination and payout schedule."}
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="min-h-0 flex-1">
					<div className="flex flex-col gap-6 p-6">
						{mode === "batch" && payout ? (
							<>
								<div className="flex items-center justify-between border bg-surface p-4">
									<div>
										<p className="text-xs text-muted-foreground">
											Total payout (illustrative)
										</p>
										<p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
											{formatCurrency(payout.totalAmountBdt, "BDT")}
										</p>
									</div>
									<Badge
										variant="secondary"
										className="gap-1 bg-success/15 text-xs font-medium text-success"
									>
										<CheckCircle2Icon className="size-3.5" aria-hidden="true" />
										{payout.status === "paid" ? "Paid" : "Processing"}
									</Badge>
								</div>

								<dl className="divide-y border bg-card text-sm">
									<div className="flex items-center justify-between gap-4 px-4 py-3">
										<dt className="text-xs text-muted-foreground">
											Payout date
										</dt>
										<dd className="font-medium text-foreground">
											{formatDhakaDateDayMonthYear(payout.payoutDate)}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-4 px-4 py-3">
										<dt className="text-xs text-muted-foreground">
											Qualifying interviews
										</dt>
										<dd className="font-medium tabular-nums text-foreground">
											{payout.interviewCount} ×{" "}
											{formatCurrency(payout.ratePerInterviewBdt, "BDT")}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-4 px-4 py-3">
										<dt className="text-xs text-muted-foreground">
											Settlement account
										</dt>
										<dd className="font-medium text-foreground">
											{payout.methodLabel} ({payout.accountMask})
										</dd>
									</div>
									<div className="flex items-center justify-between gap-4 px-4 py-3">
										<dt className="text-xs text-muted-foreground">Reference</dt>
										<dd className="font-mono text-xs text-foreground">
											{payout.referenceCode}
										</dd>
									</div>
								</dl>
							</>
						) : (
							<form
								onSubmit={handleSavePayoutDetails}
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
											{payoutDetails.institutionName} (
											{payoutDetails.accountMask})
										</p>
										<p className="mt-0.5">{payoutDetails.scheduleNote}</p>
									</div>
								</div>

								<Separator />

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-method">Payout method</Label>
									<Select
										value={method}
										onValueChange={(val) =>
											setMethod(val as PayoutDetails["method"])
										}
									>
										<SelectTrigger id="payout-method">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="bank_transfer">
												Bangladesh Bank Transfer (BEFTN)
											</SelectItem>
											<SelectItem value="bkash">
												bKash Merchant / Personal
											</SelectItem>
											<SelectItem value="nagad">Nagad Wallet</SelectItem>
										</SelectContent>
									</Select>
								</div>

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-inst">Bank or provider name</Label>
									<Input
										id="payout-inst"
										value={institutionName}
										onChange={(e) => setInstitutionName(e.target.value)}
									/>
								</div>

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-holder">Account holder name</Label>
									<Input
										id="payout-holder"
										value={accountHolderName}
										onChange={(e) => setAccountHolderName(e.target.value)}
									/>
								</div>

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-mask">Masked account / wallet</Label>
									<Input
										id="payout-mask"
										value={accountMask}
										onChange={(e) => setAccountMask(e.target.value)}
									/>
								</div>

								<div className="flex flex-col gap-1.5">
									<Label htmlFor="payout-routing">Branch / routing note</Label>
									<Input
										id="payout-routing"
										value={routingNote}
										onChange={(e) => setRoutingNote(e.target.value)}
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
									<Button type="submit">Save payout details</Button>
								</div>
							</form>
						)}

						<div className="flex items-start gap-2 border bg-surface px-3.5 py-3 text-xs text-muted-foreground">
							<InfoIcon
								className="mt-0.5 size-4 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<span>
								All payout records and BDT amounts are illustrative mock data
								for local preview only. No live payments are initiated.
							</span>
						</div>
					</div>
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}

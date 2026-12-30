"use client";

import {
	AlertTriangleIcon,
	CalendarPlusIcon,
	CheckCircle2Icon,
	RefreshCwIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type {
	AdminMentorPayoutRecord,
	AdminPassRecord,
	AdminPaymentTransaction,
	AdminRefundRecord,
} from "@/features/admin/data/types";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import {
	formatDhakaDateDayMonthYear,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";
import { formatCurrency } from "@/lib/format";

export function TransactionDetailSheet({
	transaction,
	open,
	onOpenChange,
}: {
	transaction: AdminPaymentTransaction | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { getTrackName, verifyAndSettleTransaction, reconcileTransaction } =
		useAdminStore();
	const [verifyNote, setVerifyNote] = useState(
		"Confirmed matched BDT settlement in SSLCommerz merchant console.",
	);
	const [confirmSettleOpen, setConfirmSettleOpen] = useState(false);

	if (!transaction) return null;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-start justify-between gap-2">
							<div>
								<SheetTitle className="font-mono text-sm font-bold">
									{transaction.reference}
								</SheetTitle>
								<SheetDescription className="mt-0.5 text-xs">
									{transaction.learnerName} ·{" "}
									{getTrackName(transaction.trackId)}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={transaction.status} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-5 p-6">
							<dl className="divide-y divide-border border border-border bg-card text-xs">
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Amount</dt>
									<dd className="font-mono font-semibold text-foreground">
										{formatCurrency(transaction.amountBdt, "BDT")} BDT
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Payment Method</dt>
									<dd className="text-foreground">
										{transaction.method} ({transaction.gateway})
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Timestamp</dt>
									<dd className="font-mono text-foreground">
										{formatIsoTimestampInDhaka(transaction.createdAt)}
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Pass Model</dt>
									<dd className="text-foreground">
										One-time 3-Month Pass (No auto-renew)
									</dd>
								</div>
								{transaction.batchAssignedName ? (
									<div className="flex justify-between px-4 py-2.5">
										<dt className="text-muted-foreground">Assigned Batch</dt>
										<dd className="font-medium text-foreground">
											{transaction.batchAssignedName}
										</dd>
									</div>
								) : null}
							</dl>

							{transaction.riskFlagReason ? (
								<div className="flex items-start gap-2.5 border-l-2 border-warning bg-warning/10 p-3.5 text-xs text-foreground">
									<AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" />
									<div>
										<p className="font-semibold">
											Manual Verification Required (Pass Not Yet Active)
										</p>
										<p className="mt-0.5 text-muted-foreground">
											{transaction.riskFlagReason}
										</p>
									</div>
								</div>
							) : null}

							{transaction.status === "under_review" ? (
								<>
									<Separator />
									<Field className="gap-1.5">
										<FieldLabel htmlFor="tx-verify-note">
											Verification Audit Note
										</FieldLabel>
										<Textarea
											id="tx-verify-note"
											rows={2}
											value={verifyNote}
											onChange={(e) => setVerifyNote(e.target.value)}
											className="text-xs"
										/>
									</Field>
									<Button
										type="button"
										onClick={() => setConfirmSettleOpen(true)}
									>
										<ShieldCheckIcon data-icon="inline-start" />
										Verify, Settle &amp; Activate 3-Month Pass
									</Button>
								</>
							) : (
								<Button
									type="button"
									variant="outline"
									onClick={() => {
										reconcileTransaction(transaction.id);
										toast.success(
											`Reconciled ${transaction.reference} against SSLCommerz ledger.`,
										);
									}}
								>
									<RefreshCwIcon data-icon="inline-start" />
									Reconcile with SSLCommerz Ledger
								</Button>
							)}
						</div>
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={confirmSettleOpen}
				onOpenChange={setConfirmSettleOpen}
				title={`Settle ${transaction.reference}?`}
				description={`Verifying settles ${formatCurrency(transaction.amountBdt, "BDT")} BDT, activates a one-time 3-Month Pass (+3 calendar months in Asia/Dhaka), and automatically places ${transaction.learnerName} into an open batch.`}
				confirmLabel="Verify & Activate Pass"
				onConfirm={() => {
					verifyAndSettleTransaction(transaction.id, verifyNote.trim());
					toast.success(
						`Settled ${transaction.reference} and activated 3-Month Pass.`,
					);
					onOpenChange(false);
				}}
			/>
		</>
	);
}

export function PassExtensionSheet({
	passRecord,
	open,
	onOpenChange,
}: {
	passRecord: AdminPassRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { getTrackName, extendPass } = useAdminStore();
	const [extraDays, setExtraDays] = useState("7");
	const [reason, setReason] = useState("");
	const [confirmOpen, setConfirmOpen] = useState(false);

	if (!passRecord) return null;

	const parsedDays = Math.max(1, Math.min(30, Number(extraDays) || 7));

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-start justify-between gap-2">
							<div>
								<SheetTitle className="text-base font-bold">
									3-Month Pass · {passRecord.learnerName}
								</SheetTitle>
								<SheetDescription className="text-xs">
									{getTrackName(passRecord.trackId)} · {passRecord.batchName}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={passRecord.status} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-5 p-6">
							<dl className="divide-y divide-border border border-border bg-card text-xs">
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Activated</dt>
									<dd className="font-mono text-foreground">
										{formatDhakaDateDayMonthYear(passRecord.activatedAt)}
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Expires</dt>
									<dd className="font-mono font-semibold text-foreground">
										{formatDhakaDateDayMonthYear(passRecord.expiresAt)}
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Pro Interviews Used</dt>
									<dd className="font-mono text-foreground">
										{passRecord.proInterviewsUsed} /{" "}
										{passRecord.proInterviewsCap}
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">
										Service Extensions Granted
									</dt>
									<dd className="font-mono text-foreground">
										+{passRecord.extensionDaysGranted} days
									</dd>
								</div>
							</dl>

							<p className="border border-border bg-surface/50 p-3.5 text-xs text-muted-foreground">
								Learner rest, exam, or holiday pauses never extend pass expiry.
								Manual extensions apply strictly to documented Pathvani
								service-delivery failures.
							</p>

							<FieldGroup className="gap-3.5">
								<Field className="gap-1.5">
									<FieldLabel htmlFor="ext-days">
										Extension Days (1–30)
									</FieldLabel>
									<Input
										id="ext-days"
										type="number"
										min={1}
										max={30}
										value={extraDays}
										onChange={(e) => setExtraDays(e.target.value)}
									/>
								</Field>
								<Field className="gap-1.5">
									<FieldLabel htmlFor="ext-reason">
										Service-Failure Documentation (Required)
									</FieldLabel>
									<Textarea
										id="ext-reason"
										rows={3}
										value={reason}
										onChange={(e) => setReason(e.target.value)}
										placeholder="Document mentor unavailability or verified platform outage..."
										className="text-xs"
									/>
								</Field>
							</FieldGroup>

							<Button
								type="button"
								disabled={!reason.trim()}
								onClick={() => setConfirmOpen(true)}
							>
								<CalendarPlusIcon data-icon="inline-start" />
								Grant +{parsedDays}-Day Extension
							</Button>
						</div>
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title={`Extend ${passRecord.learnerName}'s pass by ${parsedDays} days?`}
				description={`Updates pass expiry in Asia/Dhaka and appends an immutable audit log entry citing: "${reason.trim()}".`}
				confirmLabel="Confirm Extension"
				onConfirm={() => {
					extendPass(passRecord.id, parsedDays, reason.trim());
					toast.success(
						`Extended ${passRecord.learnerName}'s pass by ${parsedDays} days.`,
					);
					setReason("");
					onOpenChange(false);
				}}
			/>
		</>
	);
}

export function RefundDecisionSheet({
	refund,
	open,
	onOpenChange,
}: {
	refund: AdminRefundRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { decideRefund } = useAdminStore();
	const [note, setNote] = useState("");
	const [pendingDecision, setPendingDecision] = useState<
		"approved" | "rejected" | "processed" | null
	>(null);

	if (!refund) return null;

	const policyEligible = refund.completedProInterviews < 3;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-start justify-between gap-2">
							<div>
								<SheetTitle className="font-mono text-sm font-bold">
									Refund · {refund.paymentReference}
								</SheetTitle>
								<SheetDescription className="text-xs">
									{refund.learnerName} ·{" "}
									{formatCurrency(refund.amountBdt, "BDT")} BDT
								</SheetDescription>
							</div>
							<AdminStatusBadge status={refund.status} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-5 p-6">
							<div
								className={
									policyEligible
										? "flex items-start gap-2.5 border-l-2 border-success bg-success/10 p-3.5 text-xs"
										: "flex items-start gap-2.5 border-l-2 border-destructive bg-destructive/10 p-3.5 text-xs"
								}
							>
								{policyEligible ? (
									<CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-success" />
								) : (
									<AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
								)}
								<div>
									<p className="font-semibold text-foreground">
										{policyEligible
											? `Policy Eligible (${refund.completedProInterviews} of < 3 pro interviews completed)`
											: `Outside Standard Policy (${refund.completedProInterviews} pro interviews completed — limit is < 3)`}
									</p>
									<p className="mt-0.5 text-muted-foreground">
										Pathvani 3-Month Pass refunds are eligible below 3 completed
										professional Mock Interviews.
									</p>
								</div>
							</div>

							<div className="border border-border bg-surface/50 p-4 text-xs">
								<p className="font-mono text-[10px] text-muted-foreground uppercase">
									Learner Reason
								</p>
								<p className="mt-1 text-foreground">{refund.reason}</p>
							</div>

							{refund.status === "pending" || refund.status === "approved" ? (
								<>
									<Field className="gap-1.5">
										<FieldLabel htmlFor="ref-note">Decision Note</FieldLabel>
										<Textarea
											id="ref-note"
											rows={3}
											value={note}
											onChange={(e) => setNote(e.target.value)}
											placeholder="Record eligibility check or payout gateway reference..."
											className="text-xs"
										/>
									</Field>
									<div className="flex flex-wrap gap-2">
										{refund.status === "pending" ? (
											<>
												<Button
													type="button"
													variant="destructive"
													onClick={() => setPendingDecision("rejected")}
												>
													Reject Refund
												</Button>
												<Button
													type="button"
													onClick={() => setPendingDecision("approved")}
												>
													Approve Refund
												</Button>
											</>
										) : (
											<Button
												type="button"
												onClick={() => setPendingDecision("processed")}
											>
												Mark Refund Processed
											</Button>
										)}
									</div>
								</>
							) : null}
						</div>
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={Boolean(pendingDecision)}
				onOpenChange={(open) => {
					if (!open) setPendingDecision(null);
				}}
				destructive={pendingDecision === "rejected"}
				title={`Confirm refund ${pendingDecision ?? ""}?`}
				description={`Records ${pendingDecision ?? ""} status for ${refund.paymentReference} (${formatCurrency(refund.amountBdt, "BDT")} BDT).`}
				confirmLabel="Confirm Decision"
				onConfirm={() => {
					if (!pendingDecision) return;
					decideRefund(refund.id, pendingDecision, note.trim());
					toast.success(
						`Refund ${refund.paymentReference} ${pendingDecision}.`,
					);
					setNote("");
					setPendingDecision(null);
					onOpenChange(false);
				}}
			/>
		</>
	);
}

export function MentorPayoutDetailSheet({
	payout,
	open,
	onOpenChange,
}: {
	payout: AdminMentorPayoutRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { updateMentorPayoutStatus } = useAdminStore();
	const [confirmAction, setConfirmAction] = useState<
		"approved" | "paid" | "on_hold" | null
	>(null);

	if (!payout) return null;

	return (
		<>
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent
					side="right"
					className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
				>
					<SheetHeader className="border-b border-border px-6 py-5 pr-12">
						<div className="flex items-start justify-between gap-2">
							<div>
								<SheetTitle className="text-base font-bold">
									{payout.mentorName}
								</SheetTitle>
								<SheetDescription className="text-xs">
									Mentor Payout · {payout.periodLabel}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={payout.status} />
						</div>
					</SheetHeader>

					<div className="flex flex-col gap-5 p-6">
						<dl className="divide-y divide-border border border-border bg-card text-xs">
							<div className="flex justify-between px-4 py-2.5">
								<dt className="text-muted-foreground">Completed Sessions</dt>
								<dd className="font-mono font-medium text-foreground">
									{payout.completedSessions} ×{" "}
									{formatCurrency(payout.ratePerSessionBdt, "BDT")}
								</dd>
							</div>
							<div className="flex justify-between px-4 py-2.5">
								<dt className="text-muted-foreground">Quality Incentive</dt>
								<dd className="font-mono text-foreground">
									{formatCurrency(payout.qualityBonusBdt, "BDT")}
								</dd>
							</div>
							<div className="flex justify-between px-4 py-3 font-semibold">
								<dt className="text-foreground">Total Payable</dt>
								<dd className="font-mono text-base text-primary">
									{formatCurrency(payout.payableAmountBdt, "BDT")} BDT
								</dd>
							</div>
						</dl>

						{payout.status !== "paid" ? (
							<div className="flex flex-wrap gap-2">
								{payout.status !== "on_hold" ? (
									<Button
										type="button"
										variant="outline"
										onClick={() => setConfirmAction("on_hold")}
									>
										Place On Hold
									</Button>
								) : null}
								{payout.status === "pending" || payout.status === "on_hold" ? (
									<Button
										type="button"
										variant="secondary"
										onClick={() => setConfirmAction("approved")}
									>
										Approve Payout
									</Button>
								) : null}
								<Button type="button" onClick={() => setConfirmAction("paid")}>
									Release Settlement
								</Button>
							</div>
						) : (
							<Badge variant="success" className="w-fit">
								Settled on {payout.settledAt}
							</Badge>
						)}
					</div>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={Boolean(confirmAction)}
				onOpenChange={(open) => {
					if (!open) setConfirmAction(null);
				}}
				destructive={confirmAction === "on_hold"}
				title={
					confirmAction === "paid"
						? `Release ${formatCurrency(payout.payableAmountBdt, "BDT")} to ${payout.mentorName}?`
						: confirmAction === "on_hold"
							? `Place ${payout.mentorName}'s payout on hold?`
							: `Approve ${payout.mentorName}'s payout?`
				}
				description="Payout status transitions are recorded in the platform audit log."
				confirmLabel="Confirm"
				onConfirm={() => {
					if (!confirmAction) return;
					updateMentorPayoutStatus(payout.id, confirmAction);
					toast.success(`Updated payout status for ${payout.mentorName}.`);
					setConfirmAction(null);
					onOpenChange(false);
				}}
			/>
		</>
	);
}

export function ManagePricingDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { passPricing, updatePassPricing } = useAdminStore();
	const [priceBdt, setPriceBdt] = useState(String(passPricing.priceBdt));
	const [maxPro, setMaxPro] = useState(String(passPricing.maxProInterviews));
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const parsedPrice = Number(priceBdt);
		const parsedPro = Number(maxPro);
		if (
			!Number.isFinite(parsedPrice) ||
			parsedPrice < 500 ||
			!Number.isFinite(parsedPro) ||
			parsedPro < 1
		) {
			setError("Enter a valid BDT price (≥ ৳500) and interview cap.");
			return;
		}
		updatePassPricing({
			...passPricing,
			priceBdt: parsedPrice,
			maxProInterviews: parsedPro,
			autoRenew: false,
		});
		toast.success(
			`Updated one-time 3-Month Pass pricing to ${formatCurrency(parsedPrice, "BDT")} BDT.`,
		);
		setError(null);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>3-Month Pass Pricing Configuration</DialogTitle>
					<DialogDescription>
						One-time payment in Bangladeshi Taka (BDT). Automatic recurring
						billing is permanently disabled.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<FieldGroup className="gap-3.5">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="price-bdt">One-Time Price (BDT)</FieldLabel>
							<Input
								id="price-bdt"
								type="number"
								min={500}
								step={100}
								value={priceBdt}
								onChange={(e) => setPriceBdt(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="price-cap">
								Max Professional Interviews Included
							</FieldLabel>
							<Input
								id="price-cap"
								type="number"
								min={1}
								max={20}
								value={maxPro}
								onChange={(e) => setMaxPro(e.target.value)}
							/>
						</Field>
					</FieldGroup>
					{error ? <FieldError>{error}</FieldError> : null}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit">Save Pricing</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

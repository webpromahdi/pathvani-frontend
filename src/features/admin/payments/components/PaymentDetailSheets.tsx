"use client";

import { useMutation } from "@tanstack/react-query";
import {
	AlertTriangleIcon,
	CalendarPlusIcon,
	CheckCircle2Icon,
	RefreshCwIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import {
	type AdminPaymentListItem,
	type AdminRefundItem,
	type AdminSubscriptionItem,
	formatAdminPaymentDisplayStatus,
	poishaToBdt,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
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
import { Textarea } from "@/components/ui/textarea";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminSubscriptionPricing,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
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
	transaction: AdminPaymentListItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [verifyNote, setVerifyNote] = useState(
		"Confirmed matched BDT settlement in SSLCommerz merchant console.",
	);
	const [confirmDecision, setConfirmDecision] = useState<
		"approve" | "reject" | null
	>(null);

	const riskReviewMutation = useMutation({
		mutationFn: (decision: "approve" | "reject") => {
			if (!transaction) throw new Error("Missing transaction.");
			return adminClient.reviewRiskPayment(transaction.id, {
				decision,
				resolutionNote: verifyNote.trim(),
			});
		},
		onSuccess: (_data, decision) => {
			toast.success(
				decision === "approve"
					? `Settled ${transaction?.providerRef} and activated 3-Month Pass.`
					: `Rejected risk-held payment ${transaction?.providerRef}.`,
			);
			setConfirmDecision(null);
			invalidate.payments();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const verifyMutation = useMutation({
		mutationFn: () => {
			if (!transaction) throw new Error("Missing transaction.");
			return adminClient.verifyPayment(transaction.id);
		},
		onSuccess: () => {
			toast.success(
				`Reconciled ${transaction?.providerRef} against payment gateway.`,
			);
			invalidate.payments();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!transaction) return null;

	const displayStatus = formatAdminPaymentDisplayStatus(transaction);
	const amountBdt = poishaToBdt(transaction.amountPoisha);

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
									{transaction.providerRef}
								</SheetTitle>
								<SheetDescription className="mt-0.5 text-xs">
									{transaction.learner?.fullName ?? "Learner"} ·{" "}
									{transaction.careerTrack?.name ?? "3-Month Pass"}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={displayStatus} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-5 p-6">
							<dl className="divide-y divide-border border border-border bg-card text-xs">
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Amount</dt>
									<dd className="font-mono font-semibold text-foreground">
										{formatCurrency(amountBdt, "BDT")} BDT
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Payment Method</dt>
									<dd className="text-foreground capitalize">
										{transaction.paymentMethod ?? transaction.provider} (
										{transaction.paymentGateway})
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
								{transaction.batchPlacement?.batchName ? (
									<div className="flex justify-between px-4 py-2.5">
										<dt className="text-muted-foreground">Assigned Batch</dt>
										<dd className="font-medium text-foreground">
											{transaction.batchPlacement.batchName}
										</dd>
									</div>
								) : null}
							</dl>

							{transaction.riskReviewRequired ? (
								<div className="flex items-start gap-2.5 border-l-2 border-warning bg-warning/10 p-3.5 text-xs text-foreground">
									<AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" />
									<div>
										<p className="font-semibold">
											Manual Risk Review Required (Pass Not Yet Active)
										</p>
										<p className="mt-0.5 text-muted-foreground">
											{transaction.riskTitle ??
												"SSLCommerz flagged this transaction with risk_level >= 1."}
										</p>
									</div>
								</div>
							) : null}

							{displayStatus === "under_review" ? (
								<>
									<Separator />
									<Field className="gap-1.5">
										<FieldLabel htmlFor="tx-verify-note">
											Verification Audit Note (min 5 chars)
										</FieldLabel>
										<Textarea
											id="tx-verify-note"
											rows={2}
											value={verifyNote}
											onChange={(e) => setVerifyNote(e.target.value)}
											className="text-xs"
										/>
									</Field>
									<div className="flex flex-wrap gap-2">
										<Button
											type="button"
											variant="destructive"
											disabled={
												verifyNote.trim().length < 5 ||
												riskReviewMutation.isPending
											}
											onClick={() => setConfirmDecision("reject")}
										>
											Reject Payment
										</Button>
										<Button
											type="button"
											disabled={
												verifyNote.trim().length < 5 ||
												riskReviewMutation.isPending
											}
											onClick={() => setConfirmDecision("approve")}
										>
											<ShieldCheckIcon data-icon="inline-start" />
											Approve &amp; Activate Pass
										</Button>
									</div>
								</>
							) : (
								<Button
									type="button"
									variant="outline"
									disabled={verifyMutation.isPending}
									onClick={() => verifyMutation.mutate()}
								>
									<RefreshCwIcon data-icon="inline-start" />
									{verifyMutation.isPending
										? "Reconciling..."
										: "Verify / Reconcile with Gateway"}
								</Button>
							)}
						</div>
					</ScrollArea>
				</SheetContent>
			</Sheet>

			<AdminConfirmDialog
				open={Boolean(confirmDecision)}
				onOpenChange={(open) => {
					if (!open) setConfirmDecision(null);
				}}
				destructive={confirmDecision === "reject"}
				title={
					confirmDecision === "approve"
						? `Settle ${transaction.providerRef}?`
						: `Reject ${transaction.providerRef}?`
				}
				description={
					confirmDecision === "approve"
						? `Approving settles ${formatCurrency(amountBdt, "BDT")} BDT, activates a one-time 3-Month Pass (+3 calendar months in Asia/Dhaka), and automatically places the learner into an open batch.`
						: "Rejecting marks the held transaction failed without activating a 3-Month Pass."
				}
				confirmLabel={
					confirmDecision === "approve"
						? "Verify & Activate Pass"
						: "Confirm Rejection"
				}
				onConfirm={() => {
					if (!confirmDecision) return;
					riskReviewMutation.mutate(confirmDecision);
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
	passRecord: AdminSubscriptionItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [extraDays, setExtraDays] = useState("7");
	const [reason, setReason] = useState("");
	const [confirmOpen, setConfirmOpen] = useState(false);

	const extendMutation = useMutation({
		mutationFn: () => {
			if (!passRecord) throw new Error("Missing pass.");
			const days = Math.max(1, Math.min(180, Number(extraDays) || 7));
			return adminClient.extendSubscription(passRecord.enrollmentId, {
				extensionDays: days,
				reasonCategory: "service_failure",
				reason: reason.trim(),
			});
		},
		onSuccess: () => {
			toast.success(
				`Extended ${passRecord?.learnerName}'s pass by ${extraDays} days.`,
			);
			setReason("");
			invalidate.payments();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!passRecord) return null;

	const parsedDays = Math.max(1, Math.min(180, Number(extraDays) || 7));
	const badgeStatus = passRecord.isExpired
		? "expired"
		: passRecord.daysRemaining <= 14
			? "expiring_soon"
			: "active";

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
									{passRecord.careerTrackName} ·{" "}
									{passRecord.batchCode ?? "Unassigned"}
								</SheetDescription>
							</div>
							<AdminStatusBadge status={badgeStatus} />
						</div>
					</SheetHeader>

					<ScrollArea className="min-h-0 flex-1">
						<div className="flex flex-col gap-5 p-6">
							<dl className="divide-y divide-border border border-border bg-card text-xs">
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Activated</dt>
									<dd className="font-mono text-foreground">
										{passRecord.passStartedAt
											? formatDhakaDateDayMonthYear(
													passRecord.passStartedAt.slice(0, 10),
												)
											: "—"}
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Expires</dt>
									<dd className="font-mono font-semibold text-foreground">
										{passRecord.passExpiresAt
											? formatDhakaDateDayMonthYear(
													passRecord.passExpiresAt.slice(0, 10),
												)
											: "—"}
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Days Remaining</dt>
									<dd className="font-mono text-foreground">
										{passRecord.daysRemaining} days
									</dd>
								</div>
								<div className="flex justify-between px-4 py-2.5">
									<dt className="text-muted-foreground">Readiness Score</dt>
									<dd className="font-mono text-foreground">
										{passRecord.readinessScore.toFixed(2)} / 100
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
										Extension Days (1–180)
									</FieldLabel>
									<Input
										id="ext-days"
										type="number"
										min={1}
										max={180}
										value={extraDays}
										onChange={(e) => setExtraDays(e.target.value)}
									/>
								</Field>
								<Field className="gap-1.5">
									<FieldLabel htmlFor="ext-reason">
										Service-Failure Documentation (Required, min 10 chars)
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
								disabled={reason.trim().length < 10 || extendMutation.isPending}
								onClick={() => setConfirmOpen(true)}
							>
								<CalendarPlusIcon data-icon="inline-start" />
								{extendMutation.isPending
									? "Extending..."
									: `Grant +${parsedDays}-Day Extension`}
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
				onConfirm={() => extendMutation.mutate()}
			/>
		</>
	);
}

export function RefundDecisionSheet({
	refund,
	open,
	onOpenChange,
}: {
	refund: AdminRefundItem | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [note, setNote] = useState("");
	const [pendingDecision, setPendingDecision] = useState<
		"approve" | "reject" | null
	>(null);

	const refundMutation = useMutation({
		mutationFn: (decision: "approve" | "reject") => {
			if (!refund) throw new Error("Missing refund.");
			return adminClient.processRefund(refund.paymentId, {
				decision,
				resolutionNote: note.trim(),
				overrideCutoffForServiceFailure: Boolean(
					refund.refundRequest?.serviceFailureClaim,
				),
				revokePassAccess: true,
			});
		},
		onSuccess: (_data, decision) => {
			toast.success(
				`Refund ${refund?.providerRef} ${decision === "approve" ? "approved & processed" : "rejected"}.`,
			);
			setNote("");
			setPendingDecision(null);
			invalidate.payments();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!refund) return null;

	const req = refund.refundRequest;
	const status = req?.status ?? "pending";
	const completedPro = req?.completedProInterviewsAtRequest ?? 0;
	const policyEligible = completedPro < 3;
	const amountBdt = poishaToBdt(refund.amountPoisha);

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
									Refund · {refund.providerRef}
								</SheetTitle>
								<SheetDescription className="text-xs">
									{refund.learnerName} · {formatCurrency(amountBdt, "BDT")} BDT
								</SheetDescription>
							</div>
							<AdminStatusBadge status={status} />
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
											? `Policy Eligible (${completedPro} of < 3 pro interviews completed)`
											: `Outside Standard Policy (${completedPro} pro interviews completed — limit is < 3)`}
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
								<p className="mt-1 text-foreground">
									{req?.reason ?? "No reason provided."}
								</p>
							</div>

							{status === "pending" ? (
								<>
									<Field className="gap-1.5">
										<FieldLabel htmlFor="ref-note">
											Decision Note (min 5 chars)
										</FieldLabel>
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
										<Button
											type="button"
											variant="destructive"
											disabled={
												note.trim().length < 5 || refundMutation.isPending
											}
											onClick={() => setPendingDecision("reject")}
										>
											Reject Refund
										</Button>
										<Button
											type="button"
											disabled={
												note.trim().length < 5 || refundMutation.isPending
											}
											onClick={() => setPendingDecision("approve")}
										>
											Approve &amp; Process Refund
										</Button>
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
				destructive={pendingDecision === "reject"}
				title={`Confirm refund ${pendingDecision ?? ""}?`}
				description={`Records ${pendingDecision ?? ""} decision for ${refund.providerRef} (${formatCurrency(amountBdt, "BDT")} BDT).`}
				confirmLabel="Confirm Decision"
				onConfirm={() => {
					if (!pendingDecision) return;
					refundMutation.mutate(pendingDecision);
				}}
			/>
		</>
	);
}

export function MentorPayoutReleaseDialog({
	mentor,
	open,
	onOpenChange,
}: {
	mentor: {
		mentorUserId: string;
		fullName: string;
		unsettledCount: number;
		netPayableBdt: string;
	} | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [provider, setProvider] = useState<"bkash" | "nagad" | "card">("bkash");
	const [note, setNote] = useState(
		"Verified completed professional interviews settled per compensation policy.",
	);

	const releaseMutation = useMutation({
		mutationFn: () => {
			if (!mentor) throw new Error("Missing mentor.");
			return adminClient.createMentorPayout({
				mentorUserId: mentor.mentorUserId,
				provider,
				note: note.trim(),
				markCompletedImmediately: true,
			});
		},
		onSuccess: () => {
			toast.success(
				`Released ৳${mentor?.netPayableBdt} payout to ${mentor?.fullName}.`,
			);
			invalidate.payments();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!mentor) return null;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Release Mentor Payout · {mentor.fullName}</DialogTitle>
					<DialogDescription>
						Settles {mentor.unsettledCount} eligible completed interviews for ৳
						{mentor.netPayableBdt} BDT. Idempotent locking prevents double
						settlement.
					</DialogDescription>
				</DialogHeader>
				<FieldGroup className="gap-3.5">
					<Field className="gap-1.5">
						<FieldLabel htmlFor="mp-prov">Disbursement Channel</FieldLabel>
						<Select
							value={provider}
							onValueChange={(v) =>
								setProvider(v as "bkash" | "nagad" | "card")
							}
						>
							<SelectTrigger id="mp-prov" className="h-9 w-full text-xs">
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectItem value="bkash">bKash</SelectItem>
								<SelectItem value="nagad">Nagad</SelectItem>
								<SelectItem value="card">Bank / Card</SelectItem>
							</SelectContent>
						</Select>
					</Field>
					<Field className="gap-1.5">
						<FieldLabel htmlFor="mp-note">
							Settlement Note (min 5 chars)
						</FieldLabel>
						<Textarea
							id="mp-note"
							rows={2}
							value={note}
							onChange={(e) => setNote(e.target.value)}
							className="text-xs"
						/>
					</Field>
				</FieldGroup>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={note.trim().length < 5 || releaseMutation.isPending}
						onClick={() => releaseMutation.mutate()}
					>
						{releaseMutation.isPending ? "Releasing..." : "Release Payout"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function ManagePricingDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const pricingQuery = useAdminSubscriptionPricing();
	const plan = pricingQuery.data?.payload.threeMonthPass;

	const [priceBdt, setPriceBdt] = useState("2999");
	const [maxPro, setMaxPro] = useState("13");
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (plan && open) {
			setPriceBdt(String(Math.round(plan.pricePoisha / 100)));
			setMaxPro(String(plan.maxProInterviewsTotal));
			setError(null);
		}
	}, [plan, open]);

	const saveMutation = useMutation({
		mutationFn: () => {
			if (!plan) throw new Error("Pricing configuration not loaded.");
			const parsedPrice = Number(priceBdt);
			const parsedPro = Number(maxPro);
			return adminClient.updateSubscriptionPricing({
				careerTrackId: null,
				payload: {
					threeMonthPass: {
						...plan,
						pricePoisha: Math.round(parsedPrice * 100),
						maxProInterviewsTotal: parsedPro,
					},
				},
			});
		},
		onSuccess: () => {
			toast.success(
				`Updated one-time 3-Month Pass pricing to ${formatCurrency(Number(priceBdt), "BDT")} BDT.`,
			);
			setError(null);
			invalidate.payments();
			invalidate.settings();
			onOpenChange(false);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const parsedPrice = Number(priceBdt);
		const parsedPro = Number(maxPro);
		if (
			!Number.isFinite(parsedPrice) ||
			parsedPrice < 100 ||
			!Number.isFinite(parsedPro) ||
			parsedPro < 1
		) {
			setError("Enter a valid BDT price (≥ ৳100) and interview cap.");
			return;
		}
		setError(null);
		saveMutation.mutate();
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
								min={100}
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
								max={52}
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
						<Button type="submit" disabled={!plan || saveMutation.isPending}>
							{saveMutation.isPending ? "Saving..." : "Save Pricing"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

import { Badge } from "@/components/ui/badge";

type StatusTone =
	| "default"
	| "secondary"
	| "success"
	| "warning"
	| "destructive"
	| "outline";

const STATUS_MAP: Record<string, { label: string; variant: StatusTone }> = {
	// Learner Pass
	active_pass: { label: "Active Pass", variant: "success" },
	expiring_soon: { label: "Expiring Soon", variant: "warning" },
	expired: { label: "Expired", variant: "outline" },
	free_tier: { label: "Free Tier", variant: "secondary" },
	suspended: { label: "Suspended", variant: "destructive" },
	// Generic account / access
	active: { label: "Active", variant: "success" },
	invited: { label: "Invited", variant: "secondary" },
	pending_invite: { label: "Invited", variant: "secondary" },
	deleted: { label: "Deleted", variant: "destructive" },
	// Screening & calibration
	applied: { label: "Applied", variant: "outline" },
	identity_verified: { label: "ID Verified", variant: "secondary" },
	trial_pending: { label: "Trial Pending", variant: "warning" },
	approved: { label: "Approved", variant: "success" },
	rejected: { label: "Rejected", variant: "destructive" },
	calibrated: { label: "Calibrated", variant: "success" },
	recalibration_required: {
		label: "Recalibration Required",
		variant: "destructive",
	},
	uncalibrated: { label: "Uncalibrated", variant: "outline" },
	// Batches
	open: { label: "Open", variant: "success" },
	full: { label: "Full", variant: "warning" },
	closed: { label: "Closed", variant: "outline" },
	completed: { label: "Completed", variant: "success" },
	archived: { label: "Archived", variant: "outline" },
	// Support
	on_track: { label: "On Track", variant: "success" },
	needs_support: { label: "Needs Support", variant: "warning" },
	at_risk: { label: "At Risk", variant: "destructive" },
	// Interviews
	lobby_ready: { label: "Lobby Ready", variant: "secondary" },
	lobby_open: { label: "Lobby Open", variant: "secondary" },
	finalized: { label: "Finalized", variant: "secondary" },
	live: { label: "Live Now", variant: "default" },
	in_progress: { label: "Live Now", variant: "default" },
	cancelled: { label: "Cancelled", variant: "outline" },
	closed_unused: { label: "Closed Unused", variant: "outline" },
	insufficient_participants: {
		label: "Insufficient Peers",
		variant: "warning",
	},
	scheduled: { label: "Scheduled", variant: "secondary" },
	learner_no_show: { label: "Learner No-Show", variant: "destructive" },
	no_show_candidate: { label: "Learner No-Show", variant: "destructive" },
	mentor_no_show: { label: "Mentor No-Show", variant: "destructive" },
	no_show_interviewer: { label: "Mentor No-Show", variant: "destructive" },
	technical_failure: { label: "Technical Failure", variant: "warning" },
	redo_granted: { label: "Redo Granted", variant: "success" },
	redo_issued: { label: "Redo Issued", variant: "success" },
	// Content & Packs
	draft: { label: "Draft", variant: "outline" },
	reviewed: { label: "Reviewed", variant: "secondary" },
	in_review: { label: "In Review", variant: "warning" },
	published: { label: "Published", variant: "success" },
	passed: { label: "Passed", variant: "success" },
	warnings: { label: "Warnings", variant: "warning" },
	failed: { label: "Failed", variant: "destructive" },
	verified: { label: "Verified", variant: "success" },
	pending_review: { label: "Pending Review", variant: "warning" },
	needs_update: { label: "Needs Update", variant: "destructive" },
	// Reviews & Priority
	resolved: { label: "Resolved", variant: "success" },
	dismissed: { label: "Dismissed", variant: "outline" },
	urgent: { label: "Urgent", variant: "destructive" },
	critical: { label: "Critical", variant: "destructive" },
	high: { label: "High", variant: "warning" },
	medium: { label: "Medium", variant: "secondary" },
	low: { label: "Low", variant: "outline" },
	// Payments / Refunds / Payouts
	settled: { label: "Settled", variant: "success" },
	under_review: { label: "Under Review", variant: "warning" },
	pending: { label: "Pending", variant: "warning" },
	refunded: { label: "Refunded", variant: "outline" },
	revoked: { label: "Revoked", variant: "destructive" },
	processed: { label: "Processed", variant: "success" },
	paid: { label: "Paid", variant: "success" },
	on_hold: { label: "On Hold", variant: "destructive" },
};

export default function AdminStatusBadge({
	status,
	labelOverride,
}: {
	status: string;
	labelOverride?: string;
}) {
	const mapped = STATUS_MAP[status] ?? {
		label: status.replace(/_/g, " "),
		variant: "outline" as StatusTone,
	};
	const extraBorder =
		mapped.variant === "destructive"
			? "border-destructive/30"
			: mapped.variant === "secondary"
				? "border-primary/15"
				: "";

	return (
		<Badge
			variant={mapped.variant}
			className={`h-6 px-2.5 text-[11px] font-medium capitalize ${extraBorder}`}
		>
			{labelOverride ?? mapped.label}
		</Badge>
	);
}

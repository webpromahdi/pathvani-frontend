"use client";

import { ArrowRightIcon, LockIcon, ShieldCheckIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { Button } from "@/components/ui/button";
import { LEARNER_ROUTES } from "@/config/routes";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export function FreeQuestGate({
	trackName,
	moduleTitle = "Career Quest",
	description = "Career Quest combines focused concept lessons, interactive technical challenges, Chapter Checkpoints, Daily Quests, and spaced-repetition reviews in one unified learning workflow.",
	pendingPaymentId,
	pendingPaymentRef,
}: {
	trackName: string;
	moduleTitle?: string;
	description?: string;
	pendingPaymentId?: string | null;
	pendingPaymentRef?: string | null;
}) {
	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow={`Preparation · ${trackName}`}
				title={moduleTitle}
				description={description}
			/>

			<div className="flex max-w-2xl flex-col gap-6 border bg-surface p-6 sm:p-8">
				<div className="flex items-start gap-3">
					<LockIcon
						className="mt-1 size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<div className="flex flex-col gap-1.5">
						<h2 className="text-lg font-semibold text-foreground">
							{pendingPaymentId
								? "Career Quest unlocks once payment verification succeeds"
								: "Available with the 3-Month Pass"}
						</h2>
						<p className="text-sm/relaxed text-muted-foreground">
							{pendingPaymentId
								? `Your transaction ${pendingPaymentRef ?? ""} is still pending verification. Paid preparation activates only after verification completes.`
								: "Free learners retain full access to Skill Test results, Skill-Gap recommendations, and read-only Skill Map previews. Activate the 3-Month Pass to start Quest Missions, Checkpoints, and Daily Quests."}
						</p>
					</div>
				</div>

				<div className="flex flex-wrap gap-3">
					{pendingPaymentId ? (
						<Button asChild size="xl">
							<AppLink
								href={`${LEARNER_ROUTES.checkoutStatus}?paymentId=${encodeURIComponent(pendingPaymentId)}`}
							>
								Check Payment Status
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					) : (
						<Button asChild size="xl">
							<AppLink href={LEARNER_ROUTES.checkout}>
								Select 3-Month Pass
								<ArrowRightIcon data-icon="inline-end" />
							</AppLink>
						</Button>
					)}
					<Button asChild variant="outline" size="xl">
						<AppLink href={LEARNER_ROUTES.report}>
							View Skill-Gap Report
						</AppLink>
					</Button>
				</div>
			</div>
		</div>
	);
}

export function ExpiredPassBanner({
	passExpiresAt,
	contextNote = "Your completed missions, score history, Skill Map, and achievements stay preserved, and skill freshness decay is suspended. Renew your pass to start new paid activities.",
}: {
	passExpiresAt?: string | null;
	contextNote?: string;
}) {
	return (
		<div
			role="status"
			className="flex flex-col gap-4 border border-warning/40 bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
		>
			<div className="flex items-start gap-3 text-sm/relaxed">
				<ShieldCheckIcon
					className="mt-0.5 size-4 shrink-0 text-warning"
					aria-hidden="true"
				/>
				<div>
					<p className="font-medium text-foreground">
						Read-only history · 3-Month Pass expired
						{passExpiresAt
							? ` on ${formatIsoTimestampInDhaka(passExpiresAt)}`
							: ""}
					</p>
					<p className="text-muted-foreground">{contextNote}</p>
				</div>
			</div>
			<Button asChild size="lg" className="shrink-0">
				<AppLink href={LEARNER_ROUTES.checkout}>
					Renew Preparation Access
				</AppLink>
			</Button>
		</div>
	);
}

"use client";

import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	CalendarPlusIcon,
	SearchIcon,
	SlidersHorizontalIcon,
	UsersIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import AppLink from "@/components/shared/AppLink";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROUTES } from "@/config/routes";
import {
	EditBatchCapacityDialog,
	ReassignLearnerDialog,
} from "@/features/admin/batches/components/BatchModals";
import type { AdminLearnerRecord } from "@/features/admin/data/types";
import SchedulePeerRoomsDialog from "@/features/admin/interviews/components/SchedulePeerRoomsDialog";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import LearnerDetailSheet from "@/features/admin/users/components/LearnerDetailSheet";

const BatchProgressCharts = dynamic(
	() => import("@/features/admin/batches/components/BatchProgressCharts"),
	{
		ssr: false,
		loading: () => <Skeleton className="h-[320px] w-full" />,
	},
);

export default function AdminBatchDetailScreen({
	batchId,
}: {
	batchId: string;
}) {
	const { batches, learners, getTrackName, toggleBatchStatus } =
		useAdminStore();
	const batch = batches.find((b) => b.id === batchId);

	const [memberSearch, setMemberSearch] = useState("");
	const [editCapacityOpen, setEditCapacityOpen] = useState(false);
	const [scheduleOpen, setScheduleOpen] = useState(false);
	const [reassignTarget, setReassignTarget] =
		useState<AdminLearnerRecord | null>(null);
	const [inspectLearner, setInspectLearner] =
		useState<AdminLearnerRecord | null>(null);

	const batchMembers = useMemo(
		() => learners.filter((l) => l.batchId === batchId),
		[batchId, learners],
	);

	const filteredMembers = useMemo(() => {
		const q = memberSearch.trim().toLowerCase();
		if (!q) return batchMembers;
		return batchMembers.filter(
			(l) =>
				l.fullName.toLowerCase().includes(q) ||
				l.email.toLowerCase().includes(q),
		);
	}, [batchMembers, memberSearch]);

	const learnersNeedingSupport = useMemo(
		() => batchMembers.filter((l) => l.supportStatus !== "on_track"),
		[batchMembers],
	);

	if (!batch) {
		return (
			<AdminEmptyState
				icon={UsersIcon}
				title="Batch not found"
				description="This batch could not be located. Return to the Batches directory."
				action={
					<Button asChild variant="outline">
						<AppLink href={ADMIN_ROUTES.batches}>
							<ArrowLeftIcon data-icon="inline-start" />
							Back to Batches
						</AppLink>
					</Button>
				}
			/>
		);
	}

	const fillPercent = Math.min(
		100,
		Math.round((batch.memberCount / Math.max(1, batch.capacity)) * 100),
	);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title={batch.name}
				badge={<AdminStatusBadge status={batch.status} />}
				description={`${getTrackName(batch.trackId)} · Automatic placement batch · ${batch.activePeerRoomsCount} active Peer Squad Rooms`}
				actions={
					<>
						<Button
							type="button"
							variant="outline"
							size="lg"
							onClick={() => setEditCapacityOpen(true)}
						>
							<SlidersHorizontalIcon data-icon="inline-start" />
							Edit Capacity
						</Button>
						<Button
							type="button"
							variant="outline"
							size="lg"
							onClick={() => {
								const next =
									batch.status === "closed"
										? batch.memberCount >= batch.capacity
											? "full"
											: "open"
										: "closed";
								toggleBatchStatus(batch.id, next);
								toast.success(
									next === "closed"
										? `Closed enrollment for ${batch.name}.`
										: `Reopened enrollment for ${batch.name}.`,
								);
							}}
						>
							{batch.status === "closed"
								? "Open Enrollment"
								: "Close Enrollment"}
						</Button>
						<Button
							type="button"
							size="lg"
							onClick={() => setScheduleOpen(true)}
						>
							<CalendarPlusIcon data-icon="inline-start" />
							Schedule Peer Rooms
						</Button>
					</>
				}
			/>

			{/* Capacity Summary Strip */}
			<section className="grid grid-cols-1 gap-4 border border-border bg-card p-5 sm:grid-cols-3">
				<div className="flex flex-col gap-2 sm:col-span-2">
					<div className="flex items-center justify-between text-xs">
						<span className="font-medium text-muted-foreground">
							Batch Capacity Utilization
						</span>
						<span className="font-mono font-semibold text-foreground tabular-nums">
							{batch.memberCount} / {batch.capacity} learners ({fillPercent}%)
						</span>
					</div>
					<Progress value={fillPercent} className="h-2" />
					<p className="text-[11px] text-muted-foreground">
						{batch.autoOverflowEnabled
							? "Overflow automation active: a new open batch spawns automatically at 100% capacity."
							: "Overflow automation disabled for this batch."}
					</p>
				</div>
				<div className="flex flex-col justify-center border-t border-border pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
					<span className="text-xs text-muted-foreground">
						Average Pre-Mentor Score
					</span>
					<p className="mt-0.5 font-mono text-2xl font-bold text-foreground tabular-nums">
						{batch.avgPreMentorScore.toFixed(1)}
						<span className="text-xs font-normal text-muted-foreground">
							{" "}
							/ 60
						</span>
					</p>
				</div>
			</section>

			<Tabs defaultValue="members" className="gap-5">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="members"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Members ({batchMembers.length} sampled)
					</TabsTrigger>
					<TabsTrigger
						value="progress"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Progress &amp; Support
					</TabsTrigger>
				</TabsList>

				{/* MEMBERS TAB */}
				<TabsContent value="members" className="mt-0 flex flex-col gap-4">
					<div className="relative max-w-sm">
						<SearchIcon
							className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
							aria-hidden="true"
						/>
						<Input
							value={memberSearch}
							onChange={(e) => setMemberSearch(e.target.value)}
							placeholder="Search batch members..."
							className="h-9 pl-9 text-xs"
						/>
					</div>

					{filteredMembers.length === 0 ? (
						<AdminEmptyState
							icon={UsersIcon}
							title="No batch members match"
							description="No learners in this batch match your search filter."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/70">
									<TableRow>
										<TableHead className="px-4">Learner</TableHead>
										<TableHead className="px-4">Pre-Mentor Score</TableHead>
										<TableHead className="px-4">Checkpoints</TableHead>
										<TableHead className="px-4">Support Indicator</TableHead>
										<TableHead className="px-4">Pass Status</TableHead>
										<TableHead className="px-4 text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredMembers.map((member) => (
										<TableRow key={member.id}>
											<TableCell className="px-4 py-3">
												<button
													type="button"
													onClick={() => setInspectLearner(member)}
													className="flex cursor-pointer items-center gap-3 text-left hover:underline"
												>
													<InitialsAvatar name={member.fullName} size="sm" />
													<div>
														<p className="font-medium text-foreground">
															{member.fullName}
														</p>
														<p className="text-[11px] text-muted-foreground">
															{member.email}
														</p>
													</div>
												</button>
											</TableCell>
											<TableCell className="px-4 py-3 font-mono font-medium text-foreground tabular-nums">
												{member.preMentorScore.toFixed(2)} / 60
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-muted-foreground tabular-nums">
												{member.requiredCheckpointsPassed} /{" "}
												{member.requiredCheckpointsTotal}
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={member.supportStatus} />
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={member.passStatus} />
											</TableCell>
											<TableCell className="px-4 py-3 text-right">
												<div className="flex justify-end gap-1.5">
													<Button
														type="button"
														variant="outline"
														size="xs"
														onClick={() => setInspectLearner(member)}
													>
														Inspect
													</Button>
													<Button
														type="button"
														variant="ghost"
														size="xs"
														onClick={() => setReassignTarget(member)}
													>
														Reassign
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</TabsContent>

				{/* PROGRESS TAB */}
				<TabsContent value="progress" className="mt-0 flex flex-col gap-6">
					<BatchProgressCharts batch={batch} />

					<section className="border border-border bg-card">
						<div className="flex items-center justify-between border-b border-border px-5 py-4">
							<div className="flex items-center gap-2">
								<AlertTriangleIcon
									className="size-4 text-warning"
									aria-hidden="true"
								/>
								<h2 className="text-base font-bold text-foreground">
									Learners requiring additional support
								</h2>
							</div>
							<span className="font-mono text-xs text-muted-foreground">
								{learnersNeedingSupport.length} flagged
							</span>
						</div>

						{learnersNeedingSupport.length === 0 ? (
							<div className="p-6 text-center text-xs text-muted-foreground">
								All sampled learners in this batch are currently on track.
							</div>
						) : (
							<ul className="divide-y divide-border">
								{learnersNeedingSupport.map((learner) => (
									<li
										key={learner.id}
										className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
									>
										<div className="flex min-w-0 items-start gap-3">
											<InitialsAvatar name={learner.fullName} size="sm" />
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<p className="text-sm font-semibold text-foreground">
														{learner.fullName}
													</p>
													<AdminStatusBadge status={learner.supportStatus} />
												</div>
												<p className="mt-0.5 text-xs text-muted-foreground">
													{learner.supportReason ??
														"Below target consistency or pending checkpoint."}
												</p>
											</div>
										</div>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={() => setInspectLearner(learner)}
										>
											Inspect Learner
										</Button>
									</li>
								))}
							</ul>
						)}
					</section>
				</TabsContent>
			</Tabs>

			<EditBatchCapacityDialog
				batch={batch}
				open={editCapacityOpen}
				onOpenChange={setEditCapacityOpen}
			/>
			<SchedulePeerRoomsDialog
				open={scheduleOpen}
				onOpenChange={setScheduleOpen}
				initialTrackId={batch.trackId}
				initialBatchId={batch.id}
			/>
			<ReassignLearnerDialog
				learner={reassignTarget}
				open={Boolean(reassignTarget)}
				onOpenChange={(open) => {
					if (!open) setReassignTarget(null);
				}}
			/>
			<LearnerDetailSheet
				learner={inspectLearner}
				open={Boolean(inspectLearner)}
				onOpenChange={(open) => {
					if (!open) setInspectLearner(null);
				}}
			/>
		</div>
	);
}

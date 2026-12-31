"use client";

import { useMutation } from "@tanstack/react-query";
import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	CalendarPlusIcon,
	SearchIcon,
	SlidersHorizontalIcon,
	UsersIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminBatchMemberItem,
	BackendBatchStatus,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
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
import SchedulePeerRoomsDialog from "@/features/admin/interviews/components/SchedulePeerRoomsDialog";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminBatchMembers,
	useAdminBatchProgress,
	useAdminBatchSupport,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import LearnerDetailSheet from "@/features/admin/users/components/LearnerDetailSheet";

const BatchProgressCharts = dynamic(
	() => import("@/features/admin/batches/components/BatchProgressCharts"),
	{
		ssr: false,
		loading: () => <Skeleton className="h-[320px] w-full" />,
	},
);

const PAGE_SIZE = 10;

export default function AdminBatchDetailScreen({
	batchId,
}: {
	batchId: string;
}) {
	const invalidate = useInvalidateAdmin();

	const [memberSearch, setMemberSearch] = useState("");
	const [page, setPage] = useState(1);
	const [editCapacityOpen, setEditCapacityOpen] = useState(false);
	const [scheduleOpen, setScheduleOpen] = useState(false);
	const [reassignTarget, setReassignTarget] =
		useState<AdminBatchMemberItem | null>(null);
	const [inspectUserId, setInspectUserId] = useState<string | null>(null);

	const membersQuery = useAdminBatchMembers(batchId, {
		page,
		limit: PAGE_SIZE,
		search: memberSearch.trim() || undefined,
	});
	const progressQuery = useAdminBatchProgress(batchId);
	const supportQuery = useAdminBatchSupport(batchId, { limit: 20 });

	const statusMutation = useMutation({
		mutationFn: (nextStatus: BackendBatchStatus) =>
			adminClient.updateBatch(batchId, { status: nextStatus }),
		onSuccess: (updated) => {
			toast.success(`Batch status updated to ${updated.status}.`);
			invalidate.batches();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (membersQuery.isLoading || progressQuery.isLoading) {
		return <LoadingState label="Loading batch details..." />;
	}

	if (membersQuery.isError || progressQuery.isError) {
		return (
			<ErrorState
				title="Unable to load batch details"
				description={getErrorMessage(membersQuery.error ?? progressQuery.error)}
				onRetry={() => {
					void membersQuery.refetch();
					void progressQuery.refetch();
				}}
			/>
		);
	}

	const batch = membersQuery.data?.batch;
	const progress = progressQuery.data;

	if (!batch || !progress) {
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

	const members = membersQuery.data?.members ?? [];
	const totalMembers = membersQuery.data?.meta.total ?? 0;
	const supportLearners = supportQuery.data?.items ?? [];
	const fillPercent = Math.min(100, Math.round(batch.utilizationPercent));

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title={batch.name}
				badge={<AdminStatusBadge status={batch.status} />}
				description={`${progress.batch.careerTrack?.name ?? "Track"} · Code ${batch.code} · ${progress.totals.activePaidPassCount} active 3-Month Passes`}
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
						{batch.status !== "archived" && batch.status !== "completed" ? (
							<Button
								type="button"
								variant="outline"
								size="lg"
								disabled={statusMutation.isPending}
								onClick={() =>
									statusMutation.mutate(
										batch.status === "open" ? "completed" : "open",
									)
								}
							>
								{batch.status === "open"
									? "Close Enrollment"
									: "Open Enrollment"}
							</Button>
						) : null}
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
							{batch.enrolledCount} / {batch.capacity} learners ({fillPercent}%)
						</span>
					</div>
					<Progress value={fillPercent} className="h-2" />
					<p className="text-[11px] text-muted-foreground">
						Weekly active rate: {progress.rates.weeklyActiveRatePercent}% · Pro
						Interview unlock rate:{" "}
						{progress.rates.mockInterviewUnlockRatePercent}%
					</p>
				</div>
				<div className="flex flex-col justify-center border-t border-border pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
					<span className="text-xs text-muted-foreground">
						Average Pre-Mentor Score
					</span>
					<p className="mt-0.5 font-mono text-2xl font-bold text-foreground tabular-nums">
						{progress.averages.preMentorScore.toFixed(1)}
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
						Members ({batch.enrolledCount})
					</TabsTrigger>
					<TabsTrigger
						value="progress"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Progress &amp; Support ({supportLearners.length})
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
							onChange={(e) => {
								setMemberSearch(e.target.value);
								setPage(1);
							}}
							placeholder="Search batch members..."
							className="h-9 pl-9 text-xs"
						/>
					</div>

					{members.length === 0 ? (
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
										<TableHead className="px-4">Readiness</TableHead>
										<TableHead className="px-4">Streak</TableHead>
										<TableHead className="px-4">Status</TableHead>
										<TableHead className="px-4 text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{members.map((member) => (
										<TableRow key={member.enrollmentId}>
											<TableCell className="px-4 py-3">
												<button
													type="button"
													onClick={() => setInspectUserId(member.userId)}
													className="flex cursor-pointer items-center gap-3 text-left hover:underline"
												>
													<InitialsAvatar name={member.fullName} size="sm" />
													<div>
														<p className="font-medium text-foreground">
															{member.fullName}
														</p>
														<p className="text-[11px] text-muted-foreground">
															{member.email ?? "—"}
														</p>
													</div>
												</button>
											</TableCell>
											<TableCell className="px-4 py-3 font-mono font-medium text-foreground tabular-nums">
												{member.preMentorScore.toFixed(2)} / 60
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-muted-foreground tabular-nums">
												{member.readinessScore.toFixed(2)} / 100
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-muted-foreground tabular-nums">
												{member.currentStreak}d
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={member.enrollmentStatus} />
											</TableCell>
											<TableCell className="px-4 py-3 text-right">
												<div className="flex justify-end gap-1.5">
													<Button
														type="button"
														variant="outline"
														size="xs"
														onClick={() => setInspectUserId(member.userId)}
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
							<AdminPagination
								page={page}
								totalItems={totalMembers}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* PROGRESS TAB */}
				<TabsContent value="progress" className="mt-0 flex flex-col gap-6">
					<BatchProgressCharts batchId={batchId} />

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
								{supportLearners.length} flagged
							</span>
						</div>

						{supportQuery.isLoading ? (
							<LoadingState
								className="py-6"
								label="Analyzing learner support signals..."
							/>
						) : supportLearners.length === 0 ? (
							<div className="p-6 text-center text-xs text-muted-foreground">
								All learners in this batch are currently on track.
							</div>
						) : (
							<ul className="divide-y divide-border">
								{supportLearners.map((learner) => (
									<li
										key={learner.enrollmentId}
										className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
									>
										<div className="flex min-w-0 items-start gap-3">
											<InitialsAvatar name={learner.fullName} size="sm" />
											<div className="min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<p className="text-sm font-semibold text-foreground">
														{learner.fullName}
													</p>
													<AdminStatusBadge
														status={
															learner.riskScore >= 40
																? "at_risk"
																: "needs_support"
														}
													/>
												</div>
												<div className="mt-1 flex flex-wrap gap-1.5">
													{learner.reasonCodes.map((code) => (
														<Badge
															key={code}
															variant="outline"
															className="font-mono text-[10px]"
														>
															{code.replace(/_/g, " ")}
														</Badge>
													))}
												</div>
											</div>
										</div>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={() => setInspectUserId(learner.userId)}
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
				initialTrackId={batch.careerTrackId}
				initialBatchId={batch.id}
			/>
			<ReassignLearnerDialog
				enrollmentId={reassignTarget?.enrollmentId ?? null}
				learnerName={reassignTarget?.fullName ?? null}
				careerTrackId={batch.careerTrackId}
				currentBatchId={batch.id}
				open={Boolean(reassignTarget)}
				onOpenChange={(open) => {
					if (!open) setReassignTarget(null);
				}}
			/>
			<LearnerDetailSheet
				userId={inspectUserId}
				open={Boolean(inspectUserId)}
				onOpenChange={(open) => {
					if (!open) setInspectUserId(null);
				}}
			/>
		</div>
	);
}

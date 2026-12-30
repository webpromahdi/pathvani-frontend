"use client";

import { useMutation } from "@tanstack/react-query";
import {
	LayersIcon,
	MoreHorizontalIcon,
	PlusIcon,
	SearchIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminBatchListItem,
	BackendBatchStatus,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { ADMIN_ROUTES } from "@/config/routes";
import {
	CreateBatchDialog,
	EditBatchCapacityDialog,
} from "@/features/admin/batches/components/BatchModals";
import SchedulePeerRoomsDialog from "@/features/admin/interviews/components/SchedulePeerRoomsDialog";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminBatchesList,
	useAdminTracksList,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";

const PAGE_SIZE = 8;

export default function AdminBatchesScreen() {
	const router = useRouter();
	const invalidate = useInvalidateAdmin();

	const [search, setSearch] = useState("");
	const [trackFilter, setTrackFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [page, setPage] = useState(1);

	const [createOpen, setCreateOpen] = useState(false);
	const [editCapacityBatch, setEditCapacityBatch] =
		useState<AdminBatchListItem | null>(null);
	const [scheduleBatch, setScheduleBatch] = useState<AdminBatchListItem | null>(
		null,
	);

	const tracksQuery = useAdminTracksList();
	const tracks = tracksQuery.data?.items ?? [];

	const batchesQuery = useAdminBatchesList({
		page,
		limit: PAGE_SIZE,
		careerTrackId: trackFilter !== "all" ? trackFilter : undefined,
		status:
			statusFilter !== "all" ? (statusFilter as BackendBatchStatus) : undefined,
		search: search.trim() || undefined,
	});

	const statusMutation = useMutation({
		mutationFn: ({
			batchId,
			nextStatus,
		}: {
			batchId: string;
			nextStatus: BackendBatchStatus;
		}) => adminClient.updateBatch(batchId, { status: nextStatus }),
		onSuccess: (updated) => {
			toast.success(`Updated ${updated.name} status to ${updated.status}.`);
			invalidate.batches();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const batches = batchesQuery.data?.items ?? [];
	const totalBatches = batchesQuery.data?.meta.total ?? 0;

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Batches"
				description="Manage batch capacity and automatic learner placement."
				actions={
					<Button
						type="button"
						size="lg"
						className="px-4"
						onClick={() => setCreateOpen(true)}
					>
						<PlusIcon data-icon="inline-start" aria-hidden="true" />
						Create Batch
					</Button>
				}
			/>

			{/* Filter Bar */}
			<div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
				<div className="relative w-full md:max-w-xs">
					<SearchIcon
						className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						value={search}
						onChange={(e) => {
							setSearch(e.target.value);
							setPage(1);
						}}
						placeholder="Search batches..."
						className="h-9 pl-9 text-xs"
					/>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Select
						value={trackFilter}
						onValueChange={(v) => {
							setTrackFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-40 text-xs">
							<SelectValue placeholder="All Tracks" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Tracks</SelectItem>
							{tracks.map((t) => (
								<SelectItem key={t.id} value={t.id}>
									{t.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={statusFilter}
						onValueChange={(v) => {
							setStatusFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-36 text-xs">
							<SelectValue placeholder="All Statuses" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Statuses</SelectItem>
							<SelectItem value="open">Open</SelectItem>
							<SelectItem value="active">Active</SelectItem>
							<SelectItem value="full">Full</SelectItem>
							<SelectItem value="completed">Completed</SelectItem>
							<SelectItem value="archived">Archived</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>

			{/* Table */}
			{batchesQuery.isLoading ? (
				<LoadingState label="Loading batches..." />
			) : batchesQuery.isError ? (
				<ErrorState
					title="Unable to load batches"
					description={getErrorMessage(batchesQuery.error)}
					onRetry={() => void batchesQuery.refetch()}
				/>
			) : batches.length === 0 ? (
				<AdminEmptyState
					icon={LayersIcon}
					title="No matching batches"
					description="Try clearing filters or create a new open batch for a Career Track."
				/>
			) : (
				<div className="border border-border bg-card">
					<Table>
						<TableHeader className="bg-surface/80">
							<TableRow className="hover:bg-transparent">
								<TableHead className="px-4 font-semibold text-foreground">
									Batch Name
								</TableHead>
								<TableHead className="px-4 font-semibold text-foreground">
									Career Track
								</TableHead>
								<TableHead className="px-4 font-semibold text-foreground">
									Capacity
								</TableHead>
								<TableHead className="px-4 font-semibold text-foreground">
									<span className="sr-only">Members</span>
								</TableHead>
								<TableHead className="px-4 font-semibold text-foreground">
									Status
								</TableHead>
								<TableHead className="px-4 text-right font-semibold text-foreground">
									Actions
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{batches.map((batch) => {
								const pct = Math.min(
									100,
									Math.round(
										(batch.enrolledCount / Math.max(1, batch.capacity)) * 100,
									),
								);
								const canToggle =
									batch.status !== "archived" && batch.status !== "completed";
								return (
									<TableRow
										key={batch.id}
										className="cursor-pointer"
										onClick={() =>
											router.push(ADMIN_ROUTES.batchDetail(batch.id))
										}
									>
										<TableCell className="px-4 py-4">
											<p className="text-[13px] font-semibold text-foreground">
												{batch.name}
											</p>
											<p className="font-mono text-[11px] text-muted-foreground">
												{batch.code}
											</p>
										</TableCell>
										<TableCell className="px-4 py-4 text-[13px] text-foreground">
											{batch.careerTrack?.name ?? "Track"}
										</TableCell>
										<TableCell className="w-52 px-4 py-4">
											<Progress value={pct} className="h-2.5 w-44" />
										</TableCell>
										<TableCell className="px-4 py-4 font-mono text-[13px] text-foreground tabular-nums">
											{batch.enrolledCount} / {batch.capacity}
										</TableCell>
										<TableCell className="px-4 py-4">
											<AdminStatusBadge status={batch.status} />
										</TableCell>
										<TableCell
											className="px-4 py-4 text-right"
											onClick={(e) => e.stopPropagation()}
										>
											<DropdownMenu modal={false}>
												<DropdownMenuTrigger asChild>
													<Button
														type="button"
														variant="ghost"
														size="icon-sm"
														aria-label={`Actions for ${batch.name}`}
													>
														<MoreHorizontalIcon className="size-4" />
													</Button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														onSelect={() =>
															router.push(ADMIN_ROUTES.batchDetail(batch.id))
														}
													>
														Open Batch Details
													</DropdownMenuItem>
													<DropdownMenuItem
														onSelect={() => setEditCapacityBatch(batch)}
													>
														Edit Capacity
													</DropdownMenuItem>
													<DropdownMenuItem
														onSelect={() => setScheduleBatch(batch)}
													>
														Schedule Peer Rooms
													</DropdownMenuItem>
													{canToggle ? (
														<>
															<DropdownMenuSeparator />
															<DropdownMenuItem
																onSelect={() => {
																	const nextStatus: BackendBatchStatus =
																		batch.status === "open"
																			? "completed"
																			: "open";
																	statusMutation.mutate({
																		batchId: batch.id,
																		nextStatus,
																	});
																}}
															>
																{batch.status === "open"
																	? "Mark Completed (Close)"
																	: "Reopen Enrollment"}
															</DropdownMenuItem>
														</>
													) : null}
												</DropdownMenuContent>
											</DropdownMenu>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
					<AdminPagination
						page={page}
						totalItems={totalBatches}
						pageSize={PAGE_SIZE}
						onPageChange={setPage}
					/>
				</div>
			)}

			<CreateBatchDialog open={createOpen} onOpenChange={setCreateOpen} />
			<EditBatchCapacityDialog
				batch={editCapacityBatch}
				open={Boolean(editCapacityBatch)}
				onOpenChange={(open) => {
					if (!open) setEditCapacityBatch(null);
				}}
			/>
			<SchedulePeerRoomsDialog
				open={Boolean(scheduleBatch)}
				onOpenChange={(open) => {
					if (!open) setScheduleBatch(null);
				}}
				initialTrackId={scheduleBatch?.careerTrackId}
				initialBatchId={scheduleBatch?.id}
			/>
		</div>
	);
}

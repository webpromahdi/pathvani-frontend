"use client";

import {
	LayersIcon,
	MoreHorizontalIcon,
	PlusIcon,
	SearchIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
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
import type { AdminBatchRecord } from "@/features/admin/data/types";
import SchedulePeerRoomsDialog from "@/features/admin/interviews/components/SchedulePeerRoomsDialog";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";

const PAGE_SIZE = 8;

export default function AdminBatchesScreen() {
	const router = useRouter();
	const { tracks, batches, getTrackName, toggleBatchStatus } = useAdminStore();

	const [search, setSearch] = useState("");
	const [trackFilter, setTrackFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [page, setPage] = useState(1);

	const [createOpen, setCreateOpen] = useState(false);
	const [editCapacityBatch, setEditCapacityBatch] =
		useState<AdminBatchRecord | null>(null);
	const [scheduleBatch, setScheduleBatch] = useState<AdminBatchRecord | null>(
		null,
	);

	const filteredBatches = useMemo(() => {
		const q = search.trim().toLowerCase();
		return batches.filter((batch) => {
			if (trackFilter !== "all" && batch.trackId !== trackFilter) {
				return false;
			}
			if (statusFilter !== "all" && batch.status !== statusFilter) {
				return false;
			}
			if (q && !batch.name.toLowerCase().includes(q)) {
				return false;
			}
			return true;
		});
	}, [batches, search, statusFilter, trackFilter]);

	const pagedBatches = filteredBatches.slice(
		(page - 1) * PAGE_SIZE,
		page * PAGE_SIZE,
	);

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
							<SelectItem value="full">Full</SelectItem>
							<SelectItem value="closed">Closed</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>

			{/* Table */}
			{filteredBatches.length === 0 ? (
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
							{pagedBatches.map((batch) => {
								const pct = Math.min(
									100,
									Math.round(
										(batch.memberCount / Math.max(1, batch.capacity)) * 100,
									),
								);
								return (
									<TableRow
										key={batch.id}
										className="cursor-pointer"
										onClick={() =>
											router.push(ADMIN_ROUTES.batchDetail(batch.id))
										}
									>
										<TableCell className="px-4 py-4 text-[13px] font-semibold text-foreground">
											{batch.name}
										</TableCell>
										<TableCell className="px-4 py-4 text-[13px] text-foreground">
											{getTrackName(batch.trackId)}
										</TableCell>
										<TableCell className="w-52 px-4 py-4">
											<Progress value={pct} className="h-2.5 w-44" />
										</TableCell>
										<TableCell className="px-4 py-4 font-mono text-[13px] text-foreground tabular-nums">
											{batch.memberCount} / {batch.capacity}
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
													<DropdownMenuSeparator />
													<DropdownMenuItem
														onSelect={() => {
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
													</DropdownMenuItem>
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
						totalItems={filteredBatches.length}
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
				initialTrackId={scheduleBatch?.trackId}
				initialBatchId={scheduleBatch?.id}
			/>
		</div>
	);
}

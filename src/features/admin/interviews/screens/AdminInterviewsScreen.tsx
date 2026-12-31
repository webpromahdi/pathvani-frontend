"use client";

import {
	BarChart3Icon,
	CalendarPlusIcon,
	ClockIcon,
	MoreHorizontalIcon,
	SearchIcon,
	UsersIcon,
	VideoIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type {
	AdminPeerRoomItem,
	AdminProInterviewItem,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
import PeerRoomDetailSheet from "@/features/admin/interviews/components/PeerRoomDetailSheet";
import ProBookingDetailSheet from "@/features/admin/interviews/components/ProBookingDetailSheet";
import SchedulePeerRoomsDialog from "@/features/admin/interviews/components/SchedulePeerRoomsDialog";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminBatchesList,
	useAdminPeerRooms,
	useAdminProInterviews,
	useAdminTracksList,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka, toDhakaDateString } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

const PeerParticipationChart = dynamic(
	() =>
		import(
			"@/features/admin/interviews/components/InterviewAnalyticsPanel"
		).then((m) => m.PeerParticipationChart),
	{ ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

const MentorCapacityChart = dynamic(
	() =>
		import(
			"@/features/admin/interviews/components/InterviewAnalyticsPanel"
		).then((m) => m.MentorCapacityChart),
	{ ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

type InterviewTab = "peer" | "professional";
type PeriodFilter = "all" | "today" | "upcoming" | "past";

const PEER_PAGE_SIZE = 6;
const PRO_PAGE_SIZE = 8;

function computePeriodBounds(period: PeriodFilter): {
	from?: string;
	to?: string;
} {
	if (period === "all") return {};
	const today = toDhakaDateString(new Date());
	const todayStart = `${today}T00:00:00+06:00`;
	const todayEnd = `${today}T23:59:59+06:00`;
	if (period === "today") return { from: todayStart, to: todayEnd };
	if (period === "upcoming") return { from: todayStart };
	return { to: todayStart };
}

export default function AdminInterviewsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();

	const urlTab = searchParams.get("tab");
	const activeTab: InterviewTab =
		urlTab === "professional" ? "professional" : "peer";

	const urlPeriod = searchParams.get("period");
	const [period, setPeriod] = useState<PeriodFilter>(
		urlPeriod === "today" || urlPeriod === "upcoming" || urlPeriod === "past"
			? urlPeriod
			: "all",
	);
	const [search, setSearch] = useState("");
	const [trackFilter, setTrackFilter] = useState(
		searchParams.get("track") ?? "all",
	);
	const [batchFilter, setBatchFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [showAnalytics, setShowAnalytics] = useState(false);
	const [page, setPage] = useState(1);

	const [scheduleOpen, setScheduleOpen] = useState(false);
	const [selectedRoom, setSelectedRoom] = useState<AdminPeerRoomItem | null>(
		null,
	);
	const [selectedBooking, setSelectedBooking] =
		useState<AdminProInterviewItem | null>(null);

	const tracksQuery = useAdminTracksList();
	const batchesQuery = useAdminBatchesList({ limit: 100 });
	const tracks = tracksQuery.data?.items ?? [];
	const batches = batchesQuery.data?.items ?? [];

	const bounds = useMemo(() => computePeriodBounds(period), [period]);

	const peerRoomsQuery = useAdminPeerRooms({
		page: activeTab === "peer" ? page : 1,
		limit: PEER_PAGE_SIZE,
		careerTrackId: trackFilter !== "all" ? trackFilter : undefined,
		batchId: batchFilter !== "all" ? batchFilter : undefined,
		status:
			activeTab === "peer" && statusFilter !== "all" ? statusFilter : undefined,
		...bounds,
	});

	const proInterviewsQuery = useAdminProInterviews({
		page: activeTab === "professional" ? page : 1,
		limit: PRO_PAGE_SIZE,
		careerTrackId: trackFilter !== "all" ? trackFilter : undefined,
		status:
			activeTab === "professional" && statusFilter !== "all"
				? statusFilter
				: undefined,
		...bounds,
	});

	const peerRooms = useMemo(() => {
		const items = peerRoomsQuery.data?.items ?? [];
		const q = search.trim().toLowerCase();
		if (!q) return items;
		return items.filter(
			(r) =>
				r.roomLabel.toLowerCase().includes(q) ||
				r.topicName.toLowerCase().includes(q),
		);
	}, [peerRoomsQuery.data?.items, search]);

	const proInterviews = useMemo(() => {
		const items = proInterviewsQuery.data?.items ?? [];
		const q = search.trim().toLowerCase();
		if (!q) return items;
		return items.filter(
			(item) =>
				(item.candidate?.fullName ?? "").toLowerCase().includes(q) ||
				(item.mentor?.fullName ?? "").toLowerCase().includes(q) ||
				item.careerTrackName.toLowerCase().includes(q),
		);
	}, [proInterviewsQuery.data?.items, search]);

	const peerTotal = peerRoomsQuery.data?.meta.total ?? 0;
	const proTotal = proInterviewsQuery.data?.meta.total ?? 0;

	const getBatchName = (batchId: string | null) =>
		batchId
			? (batches.find((b) => b.id === batchId)?.name ?? "Batch")
			: "Track-wide";

	const handleTabChange = (next: string) => {
		setStatusFilter("all");
		setPage(1);
		router.replace(`${ADMIN_ROUTES.interviews}?tab=${next}`);
	};

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Interviews"
				description="Schedule peer rooms and monitor professional interviews."
				actions={
					<div className="flex flex-wrap items-center gap-2">
						<Button
							type="button"
							variant={showAnalytics ? "secondary" : "outline"}
							size="lg"
							onClick={() => setShowAnalytics((prev) => !prev)}
						>
							<BarChart3Icon data-icon="inline-start" aria-hidden="true" />
							{showAnalytics ? "Hide Analytics" : "Analytics"}
						</Button>
						{activeTab === "peer" ? (
							<Button
								type="button"
								size="lg"
								className="px-4"
								onClick={() => setScheduleOpen(true)}
							>
								<CalendarPlusIcon data-icon="inline-start" aria-hidden="true" />
								Schedule Peer Rooms
							</Button>
						) : null}
					</div>
				}
			/>

			<Tabs value={activeTab} onValueChange={handleTabChange} className="gap-5">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="peer"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Peer Interviews ({peerTotal})
					</TabsTrigger>
					<TabsTrigger
						value="professional"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Professional Interviews ({proTotal})
					</TabsTrigger>
				</TabsList>

				{/* Contextual Analytics Panel */}
				{showAnalytics ? (
					activeTab === "peer" ? (
						<PeerParticipationChart
							careerTrackId={trackFilter !== "all" ? trackFilter : undefined}
							batchId={batchFilter !== "all" ? batchFilter : undefined}
						/>
					) : (
						<MentorCapacityChart
							careerTrackId={trackFilter !== "all" ? trackFilter : undefined}
						/>
					)
				) : null}

				{/* Filter Row */}
				<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
					<div className="flex flex-wrap items-center gap-3">
						<fieldset
							aria-label="Interview time filter"
							className="inline-flex h-9 items-center border border-border bg-surface p-0.5 text-xs"
						>
							{(
								[
									{ value: "all", label: "All" },
									{ value: "today", label: "Today" },
									{ value: "upcoming", label: "Upcoming" },
									{ value: "past", label: "Past" },
								] as const
							).map((opt) => (
								<button
									key={opt.value}
									type="button"
									onClick={() => {
										setPeriod(opt.value);
										setPage(1);
									}}
									className={cn(
										"h-full cursor-pointer px-3 font-medium transition-colors",
										period === opt.value
											? "bg-primary text-primary-foreground"
											: "text-muted-foreground hover:text-foreground",
									)}
								>
									{opt.label}
								</button>
							))}
						</fieldset>

						<div className="relative w-full sm:w-60">
							<SearchIcon
								className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
								aria-hidden="true"
							/>
							<Input
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder={
									activeTab === "peer"
										? "Filter visible rooms..."
										: "Filter visible bookings..."
								}
								className="h-9 pl-9 text-xs"
							/>
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<Select
							value={trackFilter}
							onValueChange={(v) => {
								setTrackFilter(v);
								setPage(1);
							}}
						>
							<SelectTrigger className="h-9 w-36 text-xs">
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

						{activeTab === "peer" ? (
							<Select
								value={batchFilter}
								onValueChange={(v) => {
									setBatchFilter(v);
									setPage(1);
								}}
							>
								<SelectTrigger className="h-9 w-40 text-xs">
									<SelectValue placeholder="All Batches" />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="all">All Batches</SelectItem>
									{batches.map((b) => (
										<SelectItem key={b.id} value={b.id}>
											{b.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						) : null}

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
								{activeTab === "peer" ? (
									<>
										<SelectItem value="open">Open</SelectItem>
										<SelectItem value="lobby_open">Lobby Open</SelectItem>
										<SelectItem value="in_progress">Live Now</SelectItem>
										<SelectItem value="completed">Completed</SelectItem>
										<SelectItem value="cancelled">Cancelled</SelectItem>
									</>
								) : (
									<>
										<SelectItem value="scheduled">Scheduled</SelectItem>
										<SelectItem value="completed">Completed</SelectItem>
										<SelectItem value="technical_failure">
											Technical Failure
										</SelectItem>
										<SelectItem value="no_show_candidate">
											Learner No-Show
										</SelectItem>
										<SelectItem value="no_show_interviewer">
											Mentor No-Show
										</SelectItem>
									</>
								)}
							</SelectContent>
						</Select>
					</div>
				</div>

				{/* PEER INTERVIEWS TAB */}
				<TabsContent value="peer" className="mt-0 flex flex-col gap-5">
					{peerRoomsQuery.isLoading ? (
						<LoadingState label="Loading Peer Squad Rooms..." />
					) : peerRoomsQuery.isError ? (
						<ErrorState
							title="Unable to load Peer Squad Rooms"
							description={getErrorMessage(peerRoomsQuery.error)}
							onRetry={() => void peerRoomsQuery.refetch()}
						/>
					) : peerRooms.length === 0 ? (
						<AdminEmptyState
							icon={VideoIcon}
							title="No Peer Squad Rooms found"
							description="Adjust the time window or filters, or schedule new 6-seat Squad Rooms."
							action={
								<Button
									type="button"
									size="sm"
									onClick={() => setScheduleOpen(true)}
								>
									Schedule Peer Rooms
								</Button>
							}
						/>
					) : (
						<>
							<div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
								{peerRooms.map((room) => (
									<article
										key={room.id}
										className="flex flex-col justify-between gap-4 border border-border bg-card p-5 transition-colors hover:border-primary/40"
									>
										<div className="flex flex-col gap-2.5">
											<div className="flex items-start justify-between gap-2">
												<div className="min-w-0">
													<h3 className="truncate text-[15px] font-bold text-foreground">
														{room.roomLabel}
													</h3>
													<p className="mt-0.5 text-xs text-muted-foreground">
														{getBatchName(room.batchId)} ·{" "}
														{room.careerTrackName}
													</p>
												</div>
												<AdminStatusBadge status={room.status} />
											</div>

											<p className="text-[13px] font-medium text-foreground">
												{room.topicName}
											</p>

											<div className="flex items-center gap-1.5 text-xs text-muted-foreground">
												<ClockIcon className="size-3.5 shrink-0" />
												<span>
													{formatIsoTimestampInDhaka(room.scheduledStartAt)}
												</span>
											</div>
										</div>

										<div className="flex flex-col gap-3 pt-1">
											<div className="flex items-center justify-between gap-2">
												<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
													<UsersIcon className="size-3.5" />
													{room.joinedCount === 0
														? "Open for seats"
														: `${room.joinedCount} joined`}
												</span>
												<span className="font-mono text-xs font-semibold text-foreground tabular-nums">
													{room.joinedCount} / {room.capacity} seats
												</span>
											</div>

											<div className="flex items-center justify-between text-xs text-muted-foreground">
												<span>
													Ready:{" "}
													<strong className="font-mono text-foreground">
														{room.readyCount}
													</strong>{" "}
													· Connected:{" "}
													<strong className="font-mono text-foreground">
														{room.connectedCount}
													</strong>
												</span>
												<Button
													type="button"
													variant="outline"
													size="sm"
													className="h-7 px-3 text-xs font-medium"
													onClick={() => setSelectedRoom(room)}
												>
													View Details
												</Button>
											</div>
										</div>
									</article>
								))}
							</div>
							<AdminPagination
								variant="standalone"
								page={page}
								totalItems={peerTotal}
								pageSize={PEER_PAGE_SIZE}
								onPageChange={setPage}
							/>
						</>
					)}
				</TabsContent>

				{/* PROFESSIONAL INTERVIEWS TAB */}
				<TabsContent value="professional" className="mt-0">
					{proInterviewsQuery.isLoading ? (
						<LoadingState label="Loading Professional Interviews..." />
					) : proInterviewsQuery.isError ? (
						<ErrorState
							title="Unable to load Professional Interviews"
							description={getErrorMessage(proInterviewsQuery.error)}
							onRetry={() => void proInterviewsQuery.refetch()}
						/>
					) : proInterviews.length === 0 ? (
						<AdminEmptyState
							icon={VideoIcon}
							title="No Professional Interviews match"
							description="Try switching the time period or clearing Career Track and Status filters."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Learner
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Mentor
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Career Track
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Session Time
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
									{proInterviews.map((item) => (
										<TableRow
											key={item.id}
											className="cursor-pointer"
											onClick={() => setSelectedBooking(item)}
										>
											<TableCell className="px-4 py-3.5">
												<p className="text-[13px] font-semibold text-foreground">
													{item.candidate?.fullName ?? "Unassigned"}
												</p>
												<p className="text-xs text-muted-foreground">
													{item.candidate?.email ?? "—"}
												</p>
											</TableCell>
											<TableCell className="px-4 py-3.5 text-[13px] text-foreground">
												{item.mentor?.fullName ?? "—"}
											</TableCell>
											<TableCell className="px-4 py-3.5 text-[13px] text-muted-foreground">
												{item.careerTrackName}
											</TableCell>
											<TableCell className="px-4 py-3.5 font-mono text-xs text-foreground">
												{formatIsoTimestampInDhaka(item.scheduledStartAt)}
											</TableCell>
											<TableCell className="px-4 py-3.5">
												<AdminStatusBadge status={item.status} />
											</TableCell>
											<TableCell
												className="px-4 py-3.5 text-right"
												onClick={(e) => e.stopPropagation()}
											>
												<DropdownMenu modal={false}>
													<DropdownMenuTrigger asChild>
														<Button
															type="button"
															variant="ghost"
															size="icon-sm"
															aria-label={`Actions for booking ${item.id}`}
														>
															<MoreHorizontalIcon className="size-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setSelectedBooking(item)}
														>
															Booking Details &amp; Redo
														</DropdownMenuItem>
													</DropdownMenuContent>
												</DropdownMenu>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={proTotal}
								pageSize={PRO_PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>
			</Tabs>

			<SchedulePeerRoomsDialog
				open={scheduleOpen}
				onOpenChange={setScheduleOpen}
			/>
			<PeerRoomDetailSheet
				room={selectedRoom}
				open={Boolean(selectedRoom)}
				onOpenChange={(open) => {
					if (!open) setSelectedRoom(null);
				}}
			/>
			<ProBookingDetailSheet
				booking={selectedBooking}
				open={Boolean(selectedBooking)}
				onOpenChange={(open) => {
					if (!open) setSelectedBooking(null);
				}}
			/>
		</div>
	);
}

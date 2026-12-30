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
import InitialsAvatar from "@/components/shared/InitialsAvatar";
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
import type {
	AdminPeerRoomRecord,
	AdminProInterviewRecord,
} from "@/features/admin/data/types";
import PeerRoomDetailSheet from "@/features/admin/interviews/components/PeerRoomDetailSheet";
import ProBookingDetailSheet from "@/features/admin/interviews/components/ProBookingDetailSheet";
import SchedulePeerRoomsDialog from "@/features/admin/interviews/components/SchedulePeerRoomsDialog";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";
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

export default function AdminInterviewsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const {
		tracks,
		batches,
		mentors,
		peerRooms,
		proInterviews,
		getTrackName,
		getBatchName,
	} = useAdminStore();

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
	const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
	const [selectedProId, setSelectedProId] = useState<string | null>(null);

	const selectedRoom: AdminPeerRoomRecord | null = useMemo(
		() => peerRooms.find((r) => r.id === selectedRoomId) ?? null,
		[peerRooms, selectedRoomId],
	);
	const selectedBooking: AdminProInterviewRecord | null = useMemo(
		() => proInterviews.find((i) => i.id === selectedProId) ?? null,
		[proInterviews, selectedProId],
	);

	const filteredPeerRooms = useMemo(() => {
		const q = search.trim().toLowerCase();
		return peerRooms.filter((room) => {
			if (period !== "all" && room.period !== period) return false;
			if (trackFilter !== "all" && room.trackId !== trackFilter) return false;
			if (batchFilter !== "all" && room.batchId !== batchFilter) return false;
			if (statusFilter !== "all" && room.status !== statusFilter) return false;
			if (
				q &&
				!room.roomName.toLowerCase().includes(q) &&
				!room.topic.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [batchFilter, peerRooms, period, search, statusFilter, trackFilter]);

	const filteredProInterviews = useMemo(() => {
		const q = search.trim().toLowerCase();
		return proInterviews.filter((item) => {
			if (period !== "all" && item.period !== period) return false;
			if (trackFilter !== "all" && item.trackId !== trackFilter) return false;
			if (statusFilter !== "all" && item.status !== statusFilter) return false;
			if (
				q &&
				!item.learnerName.toLowerCase().includes(q) &&
				!item.mentorName.toLowerCase().includes(q) &&
				!item.focusTopic.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [period, proInterviews, search, statusFilter, trackFilter]);

	const pagedPeerRooms = filteredPeerRooms.slice(
		(page - 1) * PEER_PAGE_SIZE,
		page * PEER_PAGE_SIZE,
	);
	const pagedPro = filteredProInterviews.slice(
		(page - 1) * PRO_PAGE_SIZE,
		page * PRO_PAGE_SIZE,
	);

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
						Peer Interviews ({peerRooms.length})
					</TabsTrigger>
					<TabsTrigger
						value="professional"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Professional Interviews ({proInterviews.length})
					</TabsTrigger>
				</TabsList>

				{/* Contextual Analytics Panel */}
				{showAnalytics ? (
					activeTab === "peer" ? (
						<PeerParticipationChart />
					) : (
						<MentorCapacityChart mentors={mentors} />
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
								onChange={(e) => {
									setSearch(e.target.value);
									setPage(1);
								}}
								placeholder={
									activeTab === "peer"
										? "Search room or topic..."
										: "Search learner, mentor, or topic..."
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
										<SelectItem value="lobby_ready">Lobby Ready</SelectItem>
										<SelectItem value="live">Live Now</SelectItem>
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
										<SelectItem value="redo_granted">Redo Granted</SelectItem>
										<SelectItem value="learner_no_show">
											Learner No-Show
										</SelectItem>
										<SelectItem value="mentor_no_show">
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
					{filteredPeerRooms.length === 0 ? (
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
								{pagedPeerRooms.map((room) => {
									const readyCount = room.participants.filter(
										(p) => p.ready,
									).length;
									const liveCount = room.participants.filter(
										(p) => p.attended,
									).length;
									const isCompleted = room.status === "completed";
									return (
										<article
											key={room.id}
											className="flex flex-col justify-between gap-4 border border-border bg-card p-5 transition-colors hover:border-primary/40"
										>
											<div className="flex flex-col gap-2.5">
												<div className="flex items-start justify-between gap-2">
													<div className="min-w-0">
														<h3 className="truncate text-[15px] font-bold text-foreground">
															{room.roomName}
														</h3>
														<p className="mt-0.5 text-xs text-muted-foreground">
															{getBatchName(room.batchId)} ·{" "}
															{getTrackName(room.trackId)}
														</p>
													</div>
													<AdminStatusBadge status={room.status} />
												</div>

												<p className="text-[13px] font-medium text-foreground">
													{room.topic}
												</p>

												<div className="flex items-center gap-1.5 text-xs text-muted-foreground">
													<ClockIcon className="size-3.5 shrink-0" />
													<span>
														{formatDhakaDateDayMonthYear(room.scheduledDate)} ·{" "}
														{room.scheduledTimeLabel}
													</span>
												</div>
											</div>

											<div className="flex flex-col gap-3 pt-1">
												<div className="flex items-center justify-between gap-2">
													<div className="flex items-center gap-1">
														{room.participants.slice(0, 5).map((p) => (
															<InitialsAvatar
																key={p.learnerId}
																name={p.learnerName}
																size="sm"
															/>
														))}
														{room.participants.length > 5 ? (
															<span className="flex size-7 items-center justify-center bg-secondary font-mono text-[11px] font-semibold text-primary">
																+{room.participants.length - 5}
															</span>
														) : null}
														{room.participants.length === 0 ? (
															<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
																<UsersIcon className="size-3.5" />
																Open for seats
															</span>
														) : null}
													</div>
													<span className="font-mono text-xs font-semibold text-foreground tabular-nums">
														{room.participants.length} / {room.maxSeats} seats
													</span>
												</div>

												<div className="flex items-center justify-between text-xs text-muted-foreground">
													{isCompleted ? (
														<span>
															Attended:{" "}
															<strong className="font-mono text-foreground">
																{liveCount}
															</strong>
														</span>
													) : (
														<span>
															Ready:{" "}
															<strong className="font-mono text-foreground">
																{readyCount}
															</strong>{" "}
															· Live:{" "}
															<strong className="font-mono text-foreground">
																{liveCount}
															</strong>
														</span>
													)}
													<Button
														type="button"
														variant="outline"
														size="sm"
														className="h-7 px-3 text-xs font-medium"
														onClick={() => setSelectedRoomId(room.id)}
													>
														View Details
													</Button>
												</div>
											</div>
										</article>
									);
								})}
							</div>
							<AdminPagination
								variant="standalone"
								page={page}
								totalItems={filteredPeerRooms.length}
								pageSize={PEER_PAGE_SIZE}
								onPageChange={setPage}
							/>
						</>
					)}
				</TabsContent>

				{/* PROFESSIONAL INTERVIEWS TAB */}
				<TabsContent value="professional" className="mt-0">
					{filteredProInterviews.length === 0 ? (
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
									{pagedPro.map((item) => (
										<TableRow
											key={item.id}
											className="cursor-pointer"
											onClick={() => setSelectedProId(item.id)}
										>
											<TableCell className="px-4 py-3.5">
												<p className="text-[13px] font-semibold text-foreground">
													{item.learnerName}
												</p>
												<p className="text-xs text-muted-foreground">
													{item.focusTopic}
												</p>
											</TableCell>
											<TableCell className="px-4 py-3.5 text-[13px] text-foreground">
												{item.mentorName}
											</TableCell>
											<TableCell className="px-4 py-3.5 text-[13px] text-muted-foreground">
												{getTrackName(item.trackId)}
											</TableCell>
											<TableCell className="px-4 py-3.5 font-mono text-xs text-foreground">
												<div>
													{formatDhakaDateDayMonthYear(item.scheduledDate)}
												</div>
												<div className="text-[11px] text-muted-foreground">
													{item.scheduledTimeLabel}
												</div>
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
															onSelect={() => setSelectedProId(item.id)}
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
								totalItems={filteredProInterviews.length}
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
					if (!open) setSelectedRoomId(null);
				}}
			/>
			<ProBookingDetailSheet
				booking={selectedBooking}
				open={Boolean(selectedBooking)}
				onOpenChange={(open) => {
					if (!open) setSelectedProId(null);
				}}
			/>
		</div>
	);
}

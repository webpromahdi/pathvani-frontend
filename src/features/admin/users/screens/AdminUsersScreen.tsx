"use client";

import { useMutation } from "@tanstack/react-query";
import {
	MoreHorizontalIcon,
	SearchIcon,
	ShieldIcon,
	UserPlusIcon,
	UsersIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import {
	type AdminMentorListItem,
	type BackendMentorCalibrationStatus,
	deriveLearnerPassStatus,
	type LearnerPassStateFilter,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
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
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminBatchesList,
	useAdminEnrollments,
	useAdminMentors,
	useAdminPlatformAdmins,
	useAdminTracksList,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { InviteAdminDialog } from "@/features/admin/users/components/AdminAccountDialogs";
import LearnerDetailSheet from "@/features/admin/users/components/LearnerDetailSheet";
import {
	AddMentorDialog,
	CalibrateMentorDialog,
	MentorDetailSheet,
} from "@/features/admin/users/components/MentorWorkflowDialogs";
import { useSession } from "@/features/auth/hooks/use-session";
import {
	formatDhakaDateDayMonthYear,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";

const PAGE_SIZE = 8;

type UsersTab = "learners" | "mentors" | "admins";

export default function AdminUsersScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { user: currentAdmin } = useSession();
	const invalidate = useInvalidateAdmin();

	const urlTab = searchParams.get("tab");
	const activeTab: UsersTab =
		urlTab === "mentors" || urlTab === "admins" ? urlTab : "learners";

	const [search, setSearch] = useState("");
	const [trackFilter, setTrackFilter] = useState<string>(
		searchParams.get("track") ?? "all",
	);
	const [batchFilter, setBatchFilter] = useState<string>(
		searchParams.get("batch") ?? "all",
	);
	const [statusFilter, setStatusFilter] = useState<string>(
		searchParams.get("status") ?? "all",
	);
	const [calibrationFilter, setCalibrationFilter] = useState<string>(
		searchParams.get("calibration") ?? "all",
	);
	const [page, setPage] = useState(1);

	const [selectedLearnerUserId, setSelectedLearnerUserId] = useState<
		string | null
	>(null);
	const [selectedMentor, setSelectedMentor] =
		useState<AdminMentorListItem | null>(null);
	const [calibrateMentorTarget, setCalibrateMentorTarget] =
		useState<AdminMentorListItem | null>(null);
	const [addMentorOpen, setAddMentorOpen] = useState(false);
	const [inviteAdminOpen, setInviteAdminOpen] = useState(false);

	const tracksQuery = useAdminTracksList();
	const batchesQuery = useAdminBatchesList({ limit: 100 });
	const tracks = tracksQuery.data?.items ?? [];
	const batches = batchesQuery.data?.items ?? [];

	const trimmedSearch = search.trim() || undefined;

	const enrollmentsQuery = useAdminEnrollments({
		page: activeTab === "learners" ? page : 1,
		limit: PAGE_SIZE,
		careerTrackId: trackFilter !== "all" ? trackFilter : undefined,
		batchId: batchFilter !== "all" ? batchFilter : undefined,
		passState:
			statusFilter !== "all"
				? (statusFilter as LearnerPassStateFilter)
				: undefined,
		search: activeTab === "learners" ? trimmedSearch : undefined,
	});

	const mentorsQuery = useAdminMentors({
		page: activeTab === "mentors" ? page : 1,
		limit: PAGE_SIZE,
		careerTrackId: trackFilter !== "all" ? trackFilter : undefined,
		calibrationStatus:
			calibrationFilter !== "all"
				? (calibrationFilter as BackendMentorCalibrationStatus)
				: undefined,
		search: activeTab === "mentors" ? trimmedSearch : undefined,
	});

	const adminsQuery = useAdminPlatformAdmins({
		page: activeTab === "admins" ? page : 1,
		limit: PAGE_SIZE,
		search: activeTab === "admins" ? trimmedSearch : undefined,
	});

	const toggleUserStatusMutation = useMutation({
		mutationFn: ({
			userId,
			nextStatus,
			reason,
		}: {
			userId: string;
			nextStatus: "active" | "suspended";
			reason: string;
		}) => adminClient.updateUserStatus(userId, { status: nextStatus, reason }),
		onSuccess: (_data, vars) => {
			toast.success(
				vars.nextStatus === "suspended"
					? "Account suspended."
					: "Account reactivated.",
			);
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const resendInviteMutation = useMutation({
		mutationFn: (userId: string) => adminClient.resendUserInvite(userId),
		onSuccess: (res) => {
			toast.success(
				res.inviteEmailSent
					? "Account-access invitation resent."
					: "Invitation link regenerated.",
			);
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const revokeSessionsMutation = useMutation({
		mutationFn: (userId: string) =>
			adminClient.revokeUserSessions(userId, {
				reason: "Administrative security session revocation.",
			}),
		onSuccess: () => {
			toast.success("Active sessions revoked.");
			invalidate.users();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const getTrackName = (trackId: string) =>
		tracks.find((t) => t.id === trackId)?.name ?? "Unknown Track";

	const handleTabChange = (nextTab: string) => {
		setPage(1);
		setSearch("");
		router.replace(`${ADMIN_ROUTES.users}?tab=${nextTab}`);
	};

	const enrollments = enrollmentsQuery.data?.items ?? [];
	const enrollmentsTotal = enrollmentsQuery.data?.meta.total ?? 0;

	const mentors = mentorsQuery.data?.items ?? [];
	const mentorsTotal = mentorsQuery.data?.meta.total ?? 0;

	const admins = adminsQuery.data?.items ?? [];
	const adminsTotal = adminsQuery.data?.meta.total ?? 0;

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Users"
				description="Manage learner, mentor and administrator access."
				actions={
					activeTab === "mentors" ? (
						<Button
							type="button"
							size="lg"
							onClick={() => setAddMentorOpen(true)}
						>
							<UserPlusIcon data-icon="inline-start" aria-hidden="true" />
							Add Mentor
						</Button>
					) : activeTab === "admins" ? (
						<Button
							type="button"
							size="lg"
							onClick={() => setInviteAdminOpen(true)}
						>
							<ShieldIcon data-icon="inline-start" aria-hidden="true" />
							Invite Admin
						</Button>
					) : null
				}
			/>

			<Tabs value={activeTab} onValueChange={handleTabChange} className="gap-5">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="learners"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Learners ({enrollmentsTotal.toLocaleString()})
					</TabsTrigger>
					<TabsTrigger
						value="mentors"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Mentors ({mentorsTotal})
					</TabsTrigger>
					<TabsTrigger
						value="admins"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Admins ({adminsTotal})
					</TabsTrigger>
				</TabsList>

				{/* Filter Bar */}
				<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
					<div className="relative w-full lg:max-w-sm">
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
								activeTab === "learners"
									? "Search learners by name or email..."
									: activeTab === "mentors"
										? "Search mentors by name or email..."
										: "Search administrators..."
							}
							className="h-9 pl-9 text-xs"
						/>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						{activeTab !== "admins" ? (
							<Select
								value={trackFilter}
								onValueChange={(value) => {
									setTrackFilter(value);
									setPage(1);
								}}
							>
								<SelectTrigger className="h-9 w-44 text-xs">
									<SelectValue placeholder="Career Track" />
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
						) : null}

						{activeTab === "learners" ? (
							<>
								<Select
									value={batchFilter}
									onValueChange={(value) => {
										setBatchFilter(value);
										setPage(1);
									}}
								>
									<SelectTrigger className="h-9 w-44 text-xs">
										<SelectValue placeholder="Batch" />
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

								<Select
									value={statusFilter}
									onValueChange={(value) => {
										setStatusFilter(value);
										setPage(1);
									}}
								>
									<SelectTrigger className="h-9 w-40 text-xs">
										<SelectValue placeholder="Pass Status" />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectItem value="all">All Statuses</SelectItem>
										<SelectItem value="active_pass">Active Pass</SelectItem>
										<SelectItem value="expiring_soon">Expiring Soon</SelectItem>
										<SelectItem value="free_tier">Free Tier</SelectItem>
										<SelectItem value="expired">Expired</SelectItem>
										<SelectItem value="suspended">Suspended</SelectItem>
									</SelectContent>
								</Select>
							</>
						) : null}

						{activeTab === "mentors" ? (
							<Select
								value={calibrationFilter}
								onValueChange={(value) => {
									setCalibrationFilter(value);
									setPage(1);
								}}
							>
								<SelectTrigger className="h-9 w-48 text-xs">
									<SelectValue placeholder="Calibration Status" />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="all">All Calibration States</SelectItem>
									<SelectItem value="calibrated">Calibrated</SelectItem>
									<SelectItem value="expired">Expired</SelectItem>
									<SelectItem value="recalibration_required">
										Recalibration Required
									</SelectItem>
									<SelectItem value="uncalibrated">Uncalibrated</SelectItem>
								</SelectContent>
							</Select>
						) : null}
					</div>
				</div>

				{/* LEARNERS TAB */}
				<TabsContent value="learners" className="mt-0">
					{enrollmentsQuery.isLoading ? (
						<LoadingState label="Loading learners..." />
					) : enrollmentsQuery.isError ? (
						<ErrorState
							title="Unable to load learners"
							description={getErrorMessage(enrollmentsQuery.error)}
							onRetry={() => void enrollmentsQuery.refetch()}
						/>
					) : enrollments.length === 0 ? (
						<AdminEmptyState
							icon={UsersIcon}
							title="No matching learners"
							description="Adjust your search query, Career Track, Batch, or Pass Status filter."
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
											Career Track
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Batch
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Pass Status
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Last Active
										</TableHead>
										<TableHead className="px-4 text-right font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{enrollments.map((enrollment) => {
										const learnerName =
											enrollment.learner?.fullName ?? "Learner";
										const learnerEmail = enrollment.learner?.email ?? "—";
										const passStatus = deriveLearnerPassStatus(enrollment);
										const isSuspended =
											enrollment.learner?.status === "suspended";

										return (
											<TableRow
												key={enrollment.id}
												className="cursor-pointer"
												onClick={() =>
													setSelectedLearnerUserId(enrollment.userId)
												}
											>
												<TableCell className="px-4 py-3.5">
													<div className="flex items-center gap-3">
														<InitialsAvatar
															name={learnerName}
															size="sm"
															className="size-8 text-xs"
														/>
														<div className="min-w-0">
															<p className="text-[13px] font-semibold text-foreground">
																{learnerName}
															</p>
															<p className="text-xs text-muted-foreground">
																{learnerEmail}
															</p>
														</div>
													</div>
												</TableCell>
												<TableCell className="px-4 py-3.5 text-[13px] text-foreground">
													{enrollment.careerTrack?.name ??
														getTrackName(enrollment.careerTrackId)}
												</TableCell>
												<TableCell className="px-4 py-3.5 text-[13px] text-muted-foreground">
													{enrollment.batch?.name ?? "Unassigned"}
												</TableCell>
												<TableCell className="px-4 py-3.5">
													<AdminStatusBadge status={passStatus} />
												</TableCell>
												<TableCell className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
													{formatIsoTimestampInDhaka(enrollment.updatedAt)}
												</TableCell>
												<TableCell
													className="px-4 py-3 text-right"
													onClick={(e) => e.stopPropagation()}
												>
													<DropdownMenu modal={false}>
														<DropdownMenuTrigger asChild>
															<Button
																type="button"
																variant="ghost"
																size="icon-sm"
																aria-label={`Actions for ${learnerName}`}
															>
																<MoreHorizontalIcon className="size-4" />
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															<DropdownMenuItem
																onSelect={() =>
																	setSelectedLearnerUserId(enrollment.userId)
																}
															>
																View Learner Details
															</DropdownMenuItem>
															<DropdownMenuItem
																onSelect={() =>
																	revokeSessionsMutation.mutate(
																		enrollment.userId,
																	)
																}
															>
																Revoke Active Sessions
															</DropdownMenuItem>
															<DropdownMenuSeparator />
															<DropdownMenuItem
																variant={
																	isSuspended ? "default" : "destructive"
																}
																onSelect={() =>
																	toggleUserStatusMutation.mutate({
																		userId: enrollment.userId,
																		nextStatus: isSuspended
																			? "active"
																			: "suspended",
																		reason: isSuspended
																			? "Reactivated by Platform Admin."
																			: "Suspended by Platform Admin.",
																	})
																}
															>
																{isSuspended
																	? "Reactivate Account"
																	: "Suspend Account"}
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
								totalItems={enrollmentsTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* MENTORS TAB */}
				<TabsContent value="mentors" className="mt-0">
					{mentorsQuery.isLoading ? (
						<LoadingState label="Loading mentors..." />
					) : mentorsQuery.isError ? (
						<ErrorState
							title="Unable to load mentors"
							description={getErrorMessage(mentorsQuery.error)}
							onRetry={() => void mentorsQuery.refetch()}
						/>
					) : mentors.length === 0 ? (
						<AdminEmptyState
							icon={UsersIcon}
							title="No matching mentors"
							description="Adjust filters or provision a new screened industry mentor."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Mentor
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Specialization
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Screening
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Calibration
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Weekly Capacity
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Account
										</TableHead>
										<TableHead className="px-4 text-right font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{mentors.map((mentor) => (
										<TableRow
											key={mentor.user.id}
											className="cursor-pointer"
											onClick={() => setSelectedMentor(mentor)}
										>
											<TableCell className="px-4 py-3">
												<div className="flex items-center gap-3">
													<InitialsAvatar
														name={mentor.user.fullName}
														size="sm"
													/>
													<div className="min-w-0">
														<p className="font-medium text-foreground">
															{mentor.user.fullName}
														</p>
														<p className="text-[11px] text-muted-foreground">
															{mentor.company ?? mentor.user.email}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell className="px-4 py-3">
												<div className="flex flex-wrap gap-1">
													{mentor.approvedTrackIds.map((id) => (
														<Badge key={id} variant="outline">
															{getTrackName(id)}
														</Badge>
													))}
												</div>
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={mentor.screeningStatus} />
											</TableCell>
											<TableCell className="px-4 py-3">
												<div className="flex flex-col items-start gap-0.5">
													<AdminStatusBadge status={mentor.calibrationStatus} />
													{mentor.calibrationExpiresAt ? (
														<span className="font-mono text-[10px] text-muted-foreground">
															Until{" "}
															{formatDhakaDateDayMonthYear(
																mentor.calibrationExpiresAt.slice(0, 10),
															)}
														</span>
													) : null}
												</div>
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-foreground tabular-nums">
												{mentor.metrics.upcomingScheduledCount} /{" "}
												{mentor.weeklyCapacity} slots
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={mentor.user.status} />
											</TableCell>
											<TableCell
												className="px-4 py-3 text-right"
												onClick={(e) => e.stopPropagation()}
											>
												<DropdownMenu modal={false}>
													<DropdownMenuTrigger asChild>
														<Button
															type="button"
															variant="ghost"
															size="icon-sm"
															aria-label={`Actions for ${mentor.user.fullName}`}
														>
															<MoreHorizontalIcon className="size-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setSelectedMentor(mentor)}
														>
															Screening &amp; Details
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() => setCalibrateMentorTarget(mentor)}
														>
															{mentor.calibrationStatus ===
																"recalibration_required" ||
															mentor.calibrationStatus === "expired"
																? "Recalibrate Mentor"
																: "Record Calibration"}
														</DropdownMenuItem>
														{mentor.user.status === "pending_invite" ? (
															<DropdownMenuItem
																onSelect={() =>
																	resendInviteMutation.mutate(mentor.user.id)
																}
															>
																Resend Account-Access Invite
															</DropdownMenuItem>
														) : null}
													</DropdownMenuContent>
												</DropdownMenu>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							<AdminPagination
								page={page}
								totalItems={mentorsTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* ADMINS TAB */}
				<TabsContent value="admins" className="mt-0">
					{adminsQuery.isLoading ? (
						<LoadingState label="Loading administrators..." />
					) : adminsQuery.isError ? (
						<ErrorState
							title="Unable to load platform administrators"
							description={getErrorMessage(adminsQuery.error)}
							onRetry={() => void adminsQuery.refetch()}
						/>
					) : admins.length === 0 ? (
						<AdminEmptyState
							icon={ShieldIcon}
							title="No administrators match"
							description="Clear your search query or invite a new Platform Admin."
						/>
					) : (
						<div className="border border-border bg-card">
							<Table>
								<TableHeader className="bg-surface/80">
									<TableRow className="hover:bg-transparent">
										<TableHead className="px-4 font-semibold text-foreground">
											Administrator
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Role Scope
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Access Status
										</TableHead>
										<TableHead className="px-4 font-semibold text-foreground">
											Last Updated
										</TableHead>
										<TableHead className="px-4 text-right font-semibold text-foreground">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{admins.map((admin) => {
										const isSelf = currentAdmin?.id === admin.id;
										const isSuspended = admin.status === "suspended";
										return (
											<TableRow key={admin.id}>
												<TableCell className="px-4 py-3">
													<div className="flex items-center gap-3">
														<InitialsAvatar name={admin.fullName} size="sm" />
														<div className="min-w-0">
															<p className="font-medium text-foreground">
																{admin.fullName}
																{isSelf ? (
																	<span className="ml-1.5 font-mono text-[10px] text-primary uppercase">
																		(You)
																	</span>
																) : null}
															</p>
															<p className="text-[11px] text-muted-foreground">
																{admin.email ?? "—"}
															</p>
														</div>
													</div>
												</TableCell>
												<TableCell className="px-4 py-3 font-medium text-foreground">
													Platform Admin
												</TableCell>
												<TableCell className="px-4 py-3">
													<AdminStatusBadge status={admin.status} />
												</TableCell>
												<TableCell className="px-4 py-3 font-mono text-muted-foreground">
													{formatIsoTimestampInDhaka(admin.updatedAt)}
												</TableCell>
												<TableCell className="px-4 py-3 text-right">
													<DropdownMenu modal={false}>
														<DropdownMenuTrigger asChild>
															<Button
																type="button"
																variant="ghost"
																size="icon-sm"
																aria-label={`Actions for ${admin.fullName}`}
															>
																<MoreHorizontalIcon className="size-4" />
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															{admin.status === "pending_invite" ? (
																<DropdownMenuItem
																	onSelect={() =>
																		resendInviteMutation.mutate(admin.id)
																	}
																>
																	Resend Invite Link
																</DropdownMenuItem>
															) : null}
															{!isSelf ? (
																<>
																	<DropdownMenuItem
																		onSelect={() =>
																			revokeSessionsMutation.mutate(admin.id)
																		}
																	>
																		Revoke Active Sessions
																	</DropdownMenuItem>
																	{admin.status !== "pending_invite" ? (
																		<>
																			<DropdownMenuSeparator />
																			<DropdownMenuItem
																				variant={
																					isSuspended
																						? "default"
																						: "destructive"
																				}
																				onSelect={() =>
																					toggleUserStatusMutation.mutate({
																						userId: admin.id,
																						nextStatus: isSuspended
																							? "active"
																							: "suspended",
																						reason: isSuspended
																							? "Restored Platform Admin access."
																							: "Suspended Platform Admin access.",
																					})
																				}
																			>
																				{isSuspended
																					? "Restore Access"
																					: "Suspend Access"}
																			</DropdownMenuItem>
																		</>
																	) : null}
																</>
															) : (
																<DropdownMenuItem disabled>
																	Self-modification disabled
																</DropdownMenuItem>
															)}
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
								totalItems={adminsTotal}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>
			</Tabs>

			{/* Detail Sheets & Dialogs */}
			<LearnerDetailSheet
				userId={selectedLearnerUserId}
				open={Boolean(selectedLearnerUserId)}
				onOpenChange={(open) => {
					if (!open) setSelectedLearnerUserId(null);
				}}
			/>

			<MentorDetailSheet
				mentor={selectedMentor}
				open={Boolean(selectedMentor)}
				onOpenChange={(open) => {
					if (!open) setSelectedMentor(null);
				}}
				onOpenCalibrate={(mentor) => {
					setSelectedMentor(null);
					setCalibrateMentorTarget(mentor);
				}}
			/>

			<CalibrateMentorDialog
				mentor={calibrateMentorTarget}
				open={Boolean(calibrateMentorTarget)}
				onOpenChange={(open) => {
					if (!open) setCalibrateMentorTarget(null);
				}}
			/>

			<AddMentorDialog open={addMentorOpen} onOpenChange={setAddMentorOpen} />
			<InviteAdminDialog
				open={inviteAdminOpen}
				onOpenChange={setInviteAdminOpen}
			/>
		</div>
	);
}

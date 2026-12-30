"use client";

import {
	MoreHorizontalIcon,
	SearchIcon,
	ShieldIcon,
	UserPlusIcon,
	UsersIcon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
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
import type {
	AdminAccountRecord,
	AdminLearnerRecord,
	AdminMentorRecord,
} from "@/features/admin/data/types";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import {
	ADMIN_SUB_ROLE_LABELS,
	EditAdminRoleDialog,
	InviteAdminDialog,
} from "@/features/admin/users/components/AdminAccountDialogs";
import LearnerDetailSheet from "@/features/admin/users/components/LearnerDetailSheet";
import {
	AddMentorDialog,
	CalibrateMentorDialog,
	MentorDetailSheet,
} from "@/features/admin/users/components/MentorWorkflowDialogs";
import {
	formatDhakaDateDayMonthYear,
	formatIsoTimestampInDhaka,
} from "@/lib/dhaka-date";

const PAGE_SIZE = 8;

type UsersTab = "learners" | "mentors" | "admins";

export default function AdminUsersScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const {
		tracks,
		batches,
		learners,
		mentors,
		admins,
		getTrackName,
		getBatchName,
		toggleLearnerAccountStatus,
		sendMentorInvite,
		toggleAdminAccessStatus,
	} = useAdminStore();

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

	const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(
		null,
	);
	const [selectedMentorId, setSelectedMentorId] = useState<string | null>(null);
	const [calibrateMentorTarget, setCalibrateMentorTarget] =
		useState<AdminMentorRecord | null>(null);
	const [addMentorOpen, setAddMentorOpen] = useState(false);
	const [inviteAdminOpen, setInviteAdminOpen] = useState(false);
	const [editAdminTarget, setEditAdminTarget] =
		useState<AdminAccountRecord | null>(null);

	const effectiveTrackFilter = trackFilter;

	const selectedLearner: AdminLearnerRecord | null = useMemo(
		() => learners.find((l) => l.id === selectedLearnerId) ?? null,
		[learners, selectedLearnerId],
	);
	const selectedMentor: AdminMentorRecord | null = useMemo(
		() => mentors.find((m) => m.id === selectedMentorId) ?? null,
		[mentors, selectedMentorId],
	);

	const filteredLearners = useMemo(() => {
		const q = search.trim().toLowerCase();
		return learners.filter((learner) => {
			if (
				effectiveTrackFilter !== "all" &&
				learner.trackId !== effectiveTrackFilter
			) {
				return false;
			}
			if (batchFilter !== "all" && learner.batchId !== batchFilter) {
				return false;
			}
			if (statusFilter !== "all" && learner.passStatus !== statusFilter) {
				return false;
			}
			if (
				q &&
				!learner.fullName.toLowerCase().includes(q) &&
				!learner.email.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [batchFilter, effectiveTrackFilter, learners, search, statusFilter]);

	const filteredMentors = useMemo(() => {
		const q = search.trim().toLowerCase();
		return mentors.filter((mentor) => {
			if (
				effectiveTrackFilter !== "all" &&
				!mentor.specializationTrackIds.includes(effectiveTrackFilter)
			) {
				return false;
			}
			if (
				calibrationFilter !== "all" &&
				mentor.calibrationStatus !== calibrationFilter
			) {
				return false;
			}
			if (
				q &&
				!mentor.fullName.toLowerCase().includes(q) &&
				!mentor.email.toLowerCase().includes(q) &&
				!mentor.organization.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [calibrationFilter, effectiveTrackFilter, mentors, search]);

	const filteredAdmins = useMemo(() => {
		const q = search.trim().toLowerCase();
		return admins.filter((admin) => {
			if (
				q &&
				!admin.fullName.toLowerCase().includes(q) &&
				!admin.email.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [admins, search]);

	const pagedLearners = filteredLearners.slice(
		(page - 1) * PAGE_SIZE,
		page * PAGE_SIZE,
	);
	const pagedMentors = filteredMentors.slice(
		(page - 1) * PAGE_SIZE,
		page * PAGE_SIZE,
	);
	const pagedAdmins = filteredAdmins.slice(
		(page - 1) * PAGE_SIZE,
		page * PAGE_SIZE,
	);

	const handleTabChange = (nextTab: string) => {
		setPage(1);
		setSearch("");
		router.replace(`${ADMIN_ROUTES.users}?tab=${nextTab}`);
	};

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
						Learners ({learners.length.toLocaleString()})
					</TabsTrigger>
					<TabsTrigger
						value="mentors"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Mentors ({mentors.length})
					</TabsTrigger>
					<TabsTrigger
						value="admins"
						className="h-10 flex-none px-0 text-sm after:bottom-0 after:bg-primary data-active:font-semibold data-active:text-primary"
					>
						Admins ({admins.length})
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
										? "Search mentors by name, email, or company..."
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
									<SelectItem value="expiring_soon">Expiring Soon</SelectItem>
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
					{filteredLearners.length === 0 ? (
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
									{pagedLearners.map((learner) => (
										<TableRow
											key={learner.id}
											className="cursor-pointer"
											onClick={() => setSelectedLearnerId(learner.id)}
										>
											<TableCell className="px-4 py-3.5">
												<div className="flex items-center gap-3">
													<InitialsAvatar
														name={learner.fullName}
														size="sm"
														className="size-8 text-xs"
													/>
													<div className="min-w-0">
														<p className="text-[13px] font-semibold text-foreground">
															{learner.fullName}
														</p>
														<p className="text-xs text-muted-foreground">
															{learner.email}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell className="px-4 py-3.5 text-[13px] text-foreground">
												{getTrackName(learner.trackId)}
											</TableCell>
											<TableCell className="px-4 py-3.5 text-[13px] text-muted-foreground">
												{getBatchName(learner.batchId)}
											</TableCell>
											<TableCell className="px-4 py-3.5">
												<AdminStatusBadge status={learner.passStatus} />
											</TableCell>
											<TableCell className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
												{formatIsoTimestampInDhaka(learner.lastActiveAt)}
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
															aria-label={`Actions for ${learner.fullName}`}
														>
															<MoreHorizontalIcon className="size-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setSelectedLearnerId(learner.id)}
														>
															View Learner Details
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() =>
																toast.success(
																	`Password reset email sent to ${learner.email}.`,
																)
															}
														>
															Send Password Reset
														</DropdownMenuItem>
														<DropdownMenuSeparator />
														<DropdownMenuItem
															variant={
																learner.accountStatus === "active"
																	? "destructive"
																	: "default"
															}
															onSelect={() => {
																toggleLearnerAccountStatus(learner.id);
																toast.success(
																	learner.accountStatus === "active"
																		? `${learner.fullName} suspended.`
																		: `${learner.fullName} reactivated.`,
																);
															}}
														>
															{learner.accountStatus === "active"
																? "Suspend Account"
																: "Reactivate Account"}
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
								totalItems={filteredLearners.length}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* MENTORS TAB */}
				<TabsContent value="mentors" className="mt-0">
					{filteredMentors.length === 0 ? (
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
									{pagedMentors.map((mentor) => (
										<TableRow
											key={mentor.id}
											className="cursor-pointer"
											onClick={() => setSelectedMentorId(mentor.id)}
										>
											<TableCell className="px-4 py-3">
												<div className="flex items-center gap-3">
													<InitialsAvatar name={mentor.fullName} size="sm" />
													<div className="min-w-0">
														<p className="font-medium text-foreground">
															{mentor.fullName}
														</p>
														<p className="text-[11px] text-muted-foreground">
															{mentor.organization}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell className="px-4 py-3">
												<div className="flex flex-wrap gap-1">
													{mentor.specializationTrackIds.map((id) => (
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
													{mentor.calibrationValidUntil ? (
														<span className="font-mono text-[10px] text-muted-foreground">
															Until{" "}
															{formatDhakaDateDayMonthYear(
																mentor.calibrationValidUntil,
															)}
														</span>
													) : null}
												</div>
											</TableCell>
											<TableCell className="px-4 py-3 font-mono text-foreground tabular-nums">
												{mentor.weeklyBookedSlots} /{" "}
												{mentor.weeklyCapacitySlots} slots
											</TableCell>
											<TableCell className="px-4 py-3">
												<AdminStatusBadge status={mentor.accountStatus} />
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
															aria-label={`Actions for ${mentor.fullName}`}
														>
															<MoreHorizontalIcon className="size-4" />
														</Button>
													</DropdownMenuTrigger>
													<DropdownMenuContent align="end">
														<DropdownMenuItem
															onSelect={() => setSelectedMentorId(mentor.id)}
														>
															Screening &amp; Details
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() => setCalibrateMentorTarget(mentor)}
														>
															{mentor.calibrationStatus ===
															"recalibration_required"
																? "Recalibrate Mentor"
																: "Record Calibration"}
														</DropdownMenuItem>
														<DropdownMenuItem
															onSelect={() => {
																sendMentorInvite(mentor.id);
																toast.success(
																	`Access link emailed to ${mentor.email}.`,
																);
															}}
														>
															Send Account-Access Invite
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
								totalItems={filteredMentors.length}
								pageSize={PAGE_SIZE}
								onPageChange={setPage}
							/>
						</div>
					)}
				</TabsContent>

				{/* ADMINS TAB */}
				<TabsContent value="admins" className="mt-0">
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
										Permissions
									</TableHead>
									<TableHead className="px-4 font-semibold text-foreground">
										Access Status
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
								{pagedAdmins.map((admin) => (
									<TableRow key={admin.id}>
										<TableCell className="px-4 py-3">
											<div className="flex items-center gap-3">
												<InitialsAvatar name={admin.fullName} size="sm" />
												<div className="min-w-0">
													<p className="font-medium text-foreground">
														{admin.fullName}
													</p>
													<p className="text-[11px] text-muted-foreground">
														{admin.email}
													</p>
												</div>
											</div>
										</TableCell>
										<TableCell className="px-4 py-3 font-medium text-foreground">
											{ADMIN_SUB_ROLE_LABELS[admin.subRole]}
										</TableCell>
										<TableCell className="px-4 py-3">
											<div className="flex max-w-xs flex-wrap gap-1">
												{admin.permissions.slice(0, 2).map((perm) => (
													<Badge key={perm} variant="outline">
														{perm}
													</Badge>
												))}
												{admin.permissions.length > 2 ? (
													<Badge variant="secondary">
														+{admin.permissions.length - 2}
													</Badge>
												) : null}
											</div>
										</TableCell>
										<TableCell className="px-4 py-3">
											<AdminStatusBadge status={admin.accessStatus} />
										</TableCell>
										<TableCell className="px-4 py-3 font-mono text-muted-foreground">
											{formatIsoTimestampInDhaka(admin.lastActiveAt)}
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
													<DropdownMenuItem
														onSelect={() => setEditAdminTarget(admin)}
													>
														Edit Permissions
													</DropdownMenuItem>
													<DropdownMenuItem
														onSelect={() =>
															toast.success(
																`Password reset link sent to ${admin.email}.`,
															)
														}
													>
														Force Password Reset
													</DropdownMenuItem>
													{admin.subRole !== "super_admin" ? (
														<>
															<DropdownMenuSeparator />
															<DropdownMenuItem
																variant={
																	admin.accessStatus === "suspended"
																		? "default"
																		: "destructive"
																}
																onSelect={() => {
																	toggleAdminAccessStatus(admin.id);
																	toast.success(
																		admin.accessStatus === "suspended"
																			? `Restored access for ${admin.fullName}.`
																			: `Suspended access for ${admin.fullName}.`,
																	);
																}}
															>
																{admin.accessStatus === "suspended"
																	? "Restore Access"
																	: "Suspend Access"}
															</DropdownMenuItem>
														</>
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
							totalItems={filteredAdmins.length}
							pageSize={PAGE_SIZE}
							onPageChange={setPage}
						/>
					</div>
				</TabsContent>
			</Tabs>

			{/* Detail Sheets & Dialogs */}
			<LearnerDetailSheet
				learner={selectedLearner}
				open={Boolean(selectedLearner)}
				onOpenChange={(open) => {
					if (!open) setSelectedLearnerId(null);
				}}
			/>

			<MentorDetailSheet
				mentor={selectedMentor}
				open={Boolean(selectedMentor)}
				onOpenChange={(open) => {
					if (!open) setSelectedMentorId(null);
				}}
				onOpenCalibrate={(mentor) => {
					setSelectedMentorId(null);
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

			<EditAdminRoleDialog
				admin={editAdminTarget}
				open={Boolean(editAdminTarget)}
				onOpenChange={(open) => {
					if (!open) setEditAdminTarget(null);
				}}
			/>
		</div>
	);
}

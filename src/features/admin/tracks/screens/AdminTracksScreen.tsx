"use client";

import {
	ArrowRightIcon,
	BarChart3Icon,
	BookOpenIcon,
	BrainCircuitIcon,
	CloudIcon,
	LayoutTemplateIcon,
	PlusIcon,
	SearchIcon,
	ServerIcon,
	ShieldIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { ADMIN_ROUTES } from "@/config/routes";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminActiveLearnersByTrack,
	useAdminTracksList,
} from "@/features/admin/shared/hooks/use-admin-queries";
import CreateTrackDialog from "@/features/admin/tracks/components/CreateTrackDialog";

function resolveTrackIcon(icon: string) {
	switch (icon) {
		case "layout":
		case "code":
			return LayoutTemplateIcon;
		case "server":
			return ServerIcon;
		case "brain":
		case "cpu":
			return BrainCircuitIcon;
		case "bar-chart":
			return BarChart3Icon;
		case "cloud":
			return CloudIcon;
		case "shield":
			return ShieldIcon;
		default:
			return BookOpenIcon;
	}
}

export default function AdminTracksScreen() {
	const router = useRouter();
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");
	const [createOpen, setCreateOpen] = useState(false);

	const tracksQuery = useAdminTracksList();
	const learnerStatsQuery = useAdminActiveLearnersByTrack();

	const learnerCountMap = useMemo(
		() =>
			new Map(
				(learnerStatsQuery.data ?? []).map((row) => [
					row.careerTrackId,
					row.activePaidLearners,
				]),
			),
		[learnerStatsQuery.data],
	);

	const filteredTracks = useMemo(() => {
		const tracks = tracksQuery.data?.items ?? [];
		const q = search.trim().toLowerCase();
		return tracks.filter((t) => {
			const status = t.isActive ? "published" : "draft";
			if (statusFilter !== "all" && status !== statusFilter) {
				return false;
			}
			if (
				q &&
				!t.name.toLowerCase().includes(q) &&
				!t.category.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [search, statusFilter, tracksQuery.data?.items]);

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Tracks & Content"
				description="Manage curricula, knowledge packs and question banks."
				actions={
					<Button
						type="button"
						size="lg"
						className="px-4"
						onClick={() => setCreateOpen(true)}
					>
						<PlusIcon data-icon="inline-start" aria-hidden="true" />
						Create Career Track
					</Button>
				}
			/>

			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="relative w-full sm:max-w-xs">
					<SearchIcon
						className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder="Search Career Tracks..."
						className="h-9 pl-9 text-xs"
					/>
				</div>

				<Select value={statusFilter} onValueChange={setStatusFilter}>
					<SelectTrigger className="h-9 w-36 text-xs">
						<SelectValue placeholder="All Statuses" />
					</SelectTrigger>
					<SelectContent position="popper">
						<SelectItem value="all">All Statuses</SelectItem>
						<SelectItem value="published">Published</SelectItem>
						<SelectItem value="draft">Draft / Inactive</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{tracksQuery.isLoading ? (
				<LoadingState label="Loading Career Tracks..." />
			) : tracksQuery.isError ? (
				<ErrorState
					title="Unable to load Career Tracks"
					description={getErrorMessage(tracksQuery.error)}
					onRetry={() => void tracksQuery.refetch()}
				/>
			) : filteredTracks.length === 0 ? (
				<AdminEmptyState
					icon={BookOpenIcon}
					title="No Career Tracks match"
					description="Clear search filters or create a new Career Track."
				/>
			) : (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
					{filteredTracks.map((track) => {
						const Icon = resolveTrackIcon(track.icon);
						const activeLearners = learnerCountMap.get(track.id) ?? 0;

						return (
							<article
								key={track.id}
								className="flex flex-col justify-between gap-4 border border-border bg-card p-5 transition-colors hover:border-primary/40"
							>
								<div className="flex flex-col gap-3">
									<div className="flex items-start justify-between gap-3">
										<div className="flex size-10 shrink-0 items-center justify-center bg-secondary text-primary">
											<Icon className="size-5" aria-hidden="true" />
										</div>
										<AdminStatusBadge
											status={track.isActive ? "published" : "draft"}
										/>
									</div>

									<div>
										<h2 className="text-base font-bold text-foreground">
											{track.name}
										</h2>
										<p className="mt-0.5 text-xs text-muted-foreground">
											{track.category}
										</p>
										<p className="mt-2 line-clamp-2 text-xs/relaxed text-muted-foreground">
											{track.description}
										</p>
									</div>
								</div>

								<div className="flex flex-col gap-4 pt-1">
									<div className="grid grid-cols-4 gap-2 text-xs">
										<div>
											<p className="text-[11px] text-muted-foreground">
												Skills
											</p>
											<p className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
												{track.counts.skills}
											</p>
										</div>
										<div>
											<p className="text-[11px] text-muted-foreground">
												Chapters
											</p>
											<p className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
												{track.counts.topics}
											</p>
										</div>
										<div>
											<p className="text-[11px] text-muted-foreground">
												Concepts
											</p>
											<p className="mt-0.5 font-mono text-sm font-bold text-foreground tabular-nums">
												{track.counts.concepts}
											</p>
										</div>
										<div>
											<p className="text-[11px] text-muted-foreground">
												Pack version
											</p>
											<p className="mt-0.5 font-mono text-sm font-bold text-foreground">
												{track.activePack?.version ?? "—"}
											</p>
										</div>
									</div>

									<div className="flex items-center justify-between pt-1">
										<span className="text-xs text-muted-foreground tabular-nums">
											{activeLearners.toLocaleString()} active learners
										</span>
										<Button
											asChild
											variant="outline"
											size="sm"
											className="h-8 px-3 text-xs font-medium"
										>
											<AppLink href={ADMIN_ROUTES.trackDetail(track.id)}>
												Manage
												<ArrowRightIcon
													data-icon="inline-end"
													aria-hidden="true"
												/>
											</AppLink>
										</Button>
									</div>
								</div>
							</article>
						);
					})}
				</div>
			)}

			<CreateTrackDialog
				open={createOpen}
				onOpenChange={setCreateOpen}
				onCreated={(trackId) => router.push(ADMIN_ROUTES.trackDetail(trackId))}
			/>
		</div>
	);
}

"use client";

import { FileClockIcon, SearchIcon } from "lucide-react";
import { useState } from "react";
import type { AdminAuditLogItem } from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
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
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import { useAdminAuditLogs } from "@/features/admin/shared/hooks/use-admin-queries";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

const PAGE_SIZE = 10;

export default function AuditLogsTab() {
	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState("all");
	const [page, setPage] = useState(1);
	const [selectedEntry, setSelectedEntry] = useState<AdminAuditLogItem | null>(
		null,
	);

	const auditQuery = useAdminAuditLogs({
		page,
		limit: PAGE_SIZE,
		category: categoryFilter !== "all" ? categoryFilter : undefined,
		search: search.trim() || undefined,
	});

	const items = auditQuery.data?.items ?? [];
	const total = auditQuery.data?.meta.total ?? 0;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div className="relative w-full sm:max-w-sm">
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
						placeholder="Search administrator, action, or resource..."
						className="h-9 pl-9 text-xs"
					/>
				</div>

				<Select
					value={categoryFilter}
					onValueChange={(v) => {
						setCategoryFilter(v);
						setPage(1);
					}}
				>
					<SelectTrigger className="h-9 w-48 text-xs">
						<SelectValue placeholder="Category" />
					</SelectTrigger>
					<SelectContent position="popper">
						<SelectItem value="all">All Categories</SelectItem>
						<SelectItem value="admin_action">Admin Actions</SelectItem>
						<SelectItem value="config_change">Config Changes</SelectItem>
						<SelectItem value="score_correction">Score Corrections</SelectItem>
						<SelectItem value="credential_revocation">
							Credential Revocations
						</SelectItem>
						<SelectItem value="pass_extension">Pass Extensions</SelectItem>
						<SelectItem value="security">Security</SelectItem>
						<SelectItem value="notification">Notifications</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{auditQuery.isLoading ? (
				<LoadingState label="Loading audit trail..." />
			) : auditQuery.isError ? (
				<ErrorState
					title="Unable to load audit logs"
					description={getErrorMessage(auditQuery.error)}
					onRetry={() => void auditQuery.refetch()}
				/>
			) : items.length === 0 ? (
				<AdminEmptyState
					icon={FileClockIcon}
					title="No audit entries match"
					description="Clear search or category filters to view the append-only administrative log."
				/>
			) : (
				<div className="border border-border bg-card">
					<Table>
						<TableHeader className="bg-surface/70">
							<TableRow>
								<TableHead className="px-4">Actor</TableHead>
								<TableHead className="px-4">Action</TableHead>
								<TableHead className="px-4">Target Resource</TableHead>
								<TableHead className="px-4">Timestamp</TableHead>
								<TableHead className="px-4 text-right">Details</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{items.map((entry) => (
								<TableRow key={entry.id}>
									<TableCell className="px-4 py-3">
										<p className="font-medium text-foreground">
											{entry.actor?.fullName ?? "System"}
										</p>
										<p className="text-[11px] text-muted-foreground">
											{entry.actor?.email ?? entry.actorUserId ?? "Automated"}
										</p>
									</TableCell>
									<TableCell className="px-4 py-3">
										<div className="flex flex-col items-start gap-1">
											<span className="font-mono text-xs font-medium text-foreground">
												{entry.action}
											</span>
											<Badge variant="outline" className="capitalize">
												{entry.category.replace(/_/g, " ")}
											</Badge>
										</div>
									</TableCell>
									<TableCell className="max-w-xs px-4 py-3 whitespace-normal font-mono text-xs text-foreground">
										{entry.targetType}
										{entry.targetId ? ` · ${entry.targetId.slice(0, 8)}` : ""}
									</TableCell>
									<TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
										{formatIsoTimestampInDhaka(entry.createdAt)}
									</TableCell>
									<TableCell className="px-4 py-3 text-right">
										<Button
											type="button"
											variant="outline"
											size="xs"
											onClick={() => setSelectedEntry(entry)}
										>
											Inspect
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
					<AdminPagination
						page={page}
						totalItems={total}
						pageSize={PAGE_SIZE}
						onPageChange={setPage}
					/>
				</div>
			)}

			<Dialog
				open={Boolean(selectedEntry)}
				onOpenChange={(open) => {
					if (!open) setSelectedEntry(null);
				}}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="font-mono text-sm">
							{selectedEntry?.action}
						</DialogTitle>
						<DialogDescription>
							{selectedEntry?.actor?.fullName ?? "System"} ·{" "}
							{selectedEntry
								? formatIsoTimestampInDhaka(selectedEntry.createdAt)
								: ""}
						</DialogDescription>
					</DialogHeader>
					{selectedEntry ? (
						<div className="flex flex-col gap-3 text-xs">
							<p className="font-mono text-muted-foreground">
								Target: {selectedEntry.targetType}
								{selectedEntry.targetId ? ` (${selectedEntry.targetId})` : ""}
							</p>
							<pre className="max-h-60 overflow-auto border border-border bg-surface p-3 font-mono text-[11px] text-foreground">
								{JSON.stringify(selectedEntry.metadata, null, 2)}
							</pre>
						</div>
					) : null}
					<DialogFooter showCloseButton />
				</DialogContent>
			</Dialog>
		</div>
	);
}

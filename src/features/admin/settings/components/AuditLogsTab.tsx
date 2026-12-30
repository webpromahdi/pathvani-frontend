"use client";

import { FileClockIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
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
import type { AdminAuditLogEntry } from "@/features/admin/data/types";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

const PAGE_SIZE = 8;

export default function AuditLogsTab() {
	const { auditLogs } = useAdminStore();

	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState("all");
	const [page, setPage] = useState(1);
	const [selectedEntry, setSelectedEntry] = useState<AdminAuditLogEntry | null>(
		null,
	);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return auditLogs.filter((entry) => {
			if (categoryFilter !== "all" && entry.category !== categoryFilter) {
				return false;
			}
			if (
				q &&
				!entry.adminName.toLowerCase().includes(q) &&
				!entry.action.toLowerCase().includes(q) &&
				!entry.resource.toLowerCase().includes(q) &&
				!entry.summary.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [auditLogs, categoryFilter, search]);

	const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
					<SelectTrigger className="h-9 w-44 text-xs">
						<SelectValue placeholder="Category" />
					</SelectTrigger>
					<SelectContent position="popper">
						<SelectItem value="all">All Categories</SelectItem>
						<SelectItem value="users">Users</SelectItem>
						<SelectItem value="batches">Batches</SelectItem>
						<SelectItem value="interviews">Interviews</SelectItem>
						<SelectItem value="content">Tracks &amp; Content</SelectItem>
						<SelectItem value="reviews">Reviews</SelectItem>
						<SelectItem value="payments">Payments &amp; Passes</SelectItem>
						<SelectItem value="settings">Settings</SelectItem>
					</SelectContent>
				</Select>
			</div>

			{filtered.length === 0 ? (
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
								<TableHead className="px-4">Administrator</TableHead>
								<TableHead className="px-4">Action</TableHead>
								<TableHead className="px-4">Affected Resource</TableHead>
								<TableHead className="px-4">Timestamp</TableHead>
								<TableHead className="px-4 text-right">Details</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{paged.map((entry) => (
								<TableRow key={entry.id}>
									<TableCell className="px-4 py-3">
										<p className="font-medium text-foreground">
											{entry.adminName}
										</p>
										<p className="text-[11px] text-muted-foreground">
											{entry.adminEmail}
										</p>
									</TableCell>
									<TableCell className="px-4 py-3">
										<div className="flex flex-col items-start gap-1">
											<span className="font-medium text-foreground">
												{entry.action}
											</span>
											<Badge variant="outline" className="capitalize">
												{entry.category}
											</Badge>
										</div>
									</TableCell>
									<TableCell className="max-w-xs px-4 py-3 whitespace-normal text-foreground">
										{entry.resource}
									</TableCell>
									<TableCell className="px-4 py-3 font-mono text-muted-foreground">
										{formatIsoTimestampInDhaka(entry.timestamp)}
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
						totalItems={filtered.length}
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
						<DialogTitle>{selectedEntry?.action}</DialogTitle>
						<DialogDescription>
							{selectedEntry?.adminName} ·{" "}
							{selectedEntry
								? formatIsoTimestampInDhaka(selectedEntry.timestamp)
								: ""}
						</DialogDescription>
					</DialogHeader>
					{selectedEntry ? (
						<div className="flex flex-col gap-3 text-xs">
							<p className="text-foreground">{selectedEntry.summary}</p>
							<pre className="max-h-60 overflow-auto border border-border bg-surface p-3 font-mono text-[11px] text-foreground">
								{JSON.stringify(selectedEntry.details, null, 2)}
							</pre>
						</div>
					) : null}
					<DialogFooter showCloseButton />
				</DialogContent>
			</Dialog>
		</div>
	);
}

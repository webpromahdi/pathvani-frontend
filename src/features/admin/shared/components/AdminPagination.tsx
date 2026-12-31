"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AdminPaginationProps {
	page: number;
	totalItems: number;
	pageSize: number;
	onPageChange: (page: number) => void;
	/** Use "standalone" below card grids (e.g. Peer Interviews) instead of inside a bordered table card. */
	variant?: "table" | "standalone";
	className?: string;
}

export default function AdminPagination({
	page,
	totalItems,
	pageSize,
	onPageChange,
	variant = "table",
	className,
}: AdminPaginationProps) {
	const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
	const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
	const end = Math.min(totalItems, page * pageSize);

	return (
		<div
			className={cn(
				"flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground",
				variant === "table"
					? "border-t border-border bg-card px-4 py-3"
					: "border-t border-border pt-4",
				className,
			)}
		>
			<p className="tabular-nums">
				Showing {start}–{end} of {totalItems.toLocaleString()}
			</p>
			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={page <= 1}
					onClick={() => onPageChange(Math.max(1, page - 1))}
					className="h-8 px-3 text-xs font-medium"
				>
					<ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
					Previous
				</Button>
				<span className="px-1.5 font-mono text-xs font-medium text-foreground tabular-nums">
					{page} / {totalPages}
				</span>
				<Button
					type="button"
					variant={
						variant === "standalone" && page < totalPages
							? "default"
							: "outline"
					}
					size="sm"
					disabled={page >= totalPages}
					onClick={() => onPageChange(Math.min(totalPages, page + 1))}
					className="h-8 px-3 text-xs font-medium"
				>
					Next
					<ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</div>
	);
}

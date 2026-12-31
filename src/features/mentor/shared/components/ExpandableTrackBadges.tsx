"use client";

import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface TrackBadgeItem {
	id: string;
	name: string;
}

interface ExpandableTrackBadgesProps {
	tracks: readonly TrackBadgeItem[];
	initialCount?: number;
	emptyLabel?: string;
	showChevron?: boolean;
	className?: string;
}

/**
 * Displays Career Track badges with an accessible expand/collapse toggle
 * showing 3 tracks initially by default.
 */
export default function ExpandableTrackBadges({
	tracks,
	initialCount = 3,
	emptyLabel = "No career tracks assigned yet.",
	showChevron = false,
	className,
}: ExpandableTrackBadgesProps) {
	const [expanded, setExpanded] = useState(false);

	if (tracks.length === 0) {
		return <p className="text-xs text-muted-foreground">{emptyLabel}</p>;
	}

	const hasMore = tracks.length > initialCount;
	const visibleTracks = expanded ? tracks : tracks.slice(0, initialCount);
	const hiddenCount = tracks.length - initialCount;

	return (
		<div className={cn("flex flex-col items-start gap-2.5", className)}>
			<div className="flex flex-wrap gap-1.5">
				{visibleTracks.map((track) => (
					<Badge
						key={track.id}
						variant="secondary"
						className="bg-secondary px-2.5 py-1 text-xs font-medium text-primary"
					>
						{track.name}
					</Badge>
				))}
			</div>

			{hasMore ? (
				<button
					type="button"
					onClick={() => setExpanded((prev) => !prev)}
					aria-expanded={expanded}
					className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				>
					<span>{expanded ? "Show less" : `Show ${hiddenCount} more`}</span>
					{showChevron ? (
						expanded ? (
							<ChevronUpIcon className="size-3.5" aria-hidden="true" />
						) : (
							<ChevronDownIcon className="size-3.5" aria-hidden="true" />
						)
					) : null}
				</button>
			) : null}
		</div>
	);
}

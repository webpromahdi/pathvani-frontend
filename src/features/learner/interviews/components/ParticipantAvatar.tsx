"use client";

import { useState } from "react";
import { getInitialsFromName } from "@/api/contracts/learner/interview";
import { cn } from "@/lib/utils";

interface ParticipantAvatarProps {
	src?: string | null;
	name: string;
	initials?: string;
	size?: "sm" | "md" | "lg" | "xl";
	grayscale?: boolean;
	className?: string;
}

const SIZE_CLASSES: Record<
	NonNullable<ParticipantAvatarProps["size"]>,
	{ box: string; text: string }
> = {
	sm: { box: "size-9", text: "text-xs" },
	md: { box: "size-11", text: "text-xs" },
	lg: { box: "size-20 sm:size-24", text: "text-lg" },
	xl: { box: "size-28 sm:size-32", text: "text-2xl" },
};

/**
 * Circular portrait or initials avatar used across Scheduled Rooms, Lobby, and Mentor Cards.
 * Falls back cleanly to high-contrast initials whenever no external `avatarUrl` is set.
 */
export default function ParticipantAvatar({
	src,
	name,
	initials,
	size = "md",
	grayscale = false,
	className,
}: ParticipantAvatarProps) {
	const [imgFailed, setImgFailed] = useState(false);
	const cfg = SIZE_CLASSES[size];
	const resolvedInitials = initials ?? getInitialsFromName(name);
	const showImage = Boolean(src?.trim()) && !imgFailed;

	return (
		<div
			className={cn(
				"relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-mono font-semibold text-primary ring-2 ring-background",
				cfg.box,
				cfg.text,
				grayscale && "opacity-75 grayscale",
				className,
			)}
		>
			{showImage && src ? (
				// biome-ignore lint/performance/noImgElement: Mentor profile avatarUrl can be an arbitrary external HTTPS URL outside next.config remotePatterns.
				<img
					src={src}
					alt={name}
					onError={() => setImgFailed(true)}
					className="size-full object-cover object-top transition-all"
				/>
			) : (
				<span aria-hidden="true">{resolvedInitials}</span>
			)}
			<span className="sr-only">{name}</span>
		</div>
	);
}

interface SeatCountStackProps {
	memberCount: number;
	capacity: number;
	maxVisible?: number;
}

/**
 * Displays occupied-seat indicators on Scheduled Room summary cards when the room
 * list endpoint provides seat counts prior to entering the lobby roster.
 */
const SEAT_POSITIONS = [1, 2, 3, 4, 5, 6] as const;

export function RoomSeatStack({
	memberCount,
	capacity,
	maxVisible = 6,
}: SeatCountStackProps) {
	const occupied = Math.min(
		Math.max(0, memberCount),
		Math.min(capacity, maxVisible, SEAT_POSITIONS.length),
	);
	const overflow = Math.max(0, memberCount - occupied);

	if (occupied === 0) {
		return (
			<span className="inline-flex size-9 items-center justify-center rounded-full border border-dashed border-border bg-surface font-mono text-xs text-muted-foreground">
				0
			</span>
		);
	}

	return (
		<div
			role="img"
			className="flex items-center -space-x-2"
			aria-label={`${memberCount} of ${capacity} seats occupied`}
		>
			{SEAT_POSITIONS.slice(0, occupied).map((seatNumber) => (
				<span
					key={seatNumber}
					aria-hidden="true"
					className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-primary ring-2 ring-background"
				>
					P{seatNumber}
				</span>
			))}
			{overflow > 0 ? (
				<span
					className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs font-semibold text-foreground ring-2 ring-background"
					title={`${overflow} more members`}
				>
					<span aria-hidden="true">+{overflow}</span>
					<span className="sr-only">{overflow} more members</span>
				</span>
			) : null}
		</div>
	);
}

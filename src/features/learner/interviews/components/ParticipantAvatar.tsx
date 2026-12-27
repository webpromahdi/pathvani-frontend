"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface ParticipantAvatarProps {
	src: string;
	name: string;
	initials: string;
	size?: "sm" | "md" | "lg" | "xl";
	grayscale?: boolean;
	className?: string;
}

const SIZE_CLASSES: Record<
	NonNullable<ParticipantAvatarProps["size"]>,
	{ box: string; px: number; text: string }
> = {
	sm: { box: "size-9", px: 36, text: "text-xs" },
	md: { box: "size-11", px: 44, text: "text-xs" },
	lg: { box: "size-20 sm:size-24", px: 96, text: "text-base" },
	xl: { box: "size-28 sm:size-32", px: 128, text: "text-xl" },
};

/**
 * Circular portrait avatar used across Scheduled Rooms, Lobby, and Mentor Cards.
 * Note: circular avatars are an explicit intentional contrast from the reference designs
 * while surrounding cards, buttons, and panels maintain Pathvani's sharp Lyra geometry.
 */
export default function ParticipantAvatar({
	src,
	name,
	initials,
	size = "md",
	grayscale = false,
	className,
}: ParticipantAvatarProps) {
	const cfg = SIZE_CLASSES[size];

	return (
		<div
			className={cn(
				"relative shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-background",
				cfg.box,
				className,
			)}
		>
			<Image
				src={src}
				alt={name}
				width={cfg.px}
				height={cfg.px}
				className={cn(
					"size-full object-cover object-top transition-all",
					grayscale && "grayscale opacity-80",
				)}
			/>
			<span className="sr-only">{initials}</span>
		</div>
	);
}

interface AvatarStackProps {
	members: Array<{
		id: string;
		name: string;
		initials: string;
		avatarUrl: string;
	}>;
	maxVisible?: number;
}

export function ParticipantAvatarStack({
	members,
	maxVisible = 6,
}: AvatarStackProps) {
	const visible = members.slice(0, maxVisible);
	const overflow = Math.max(0, members.length - visible.length);

	return (
		<div className="flex items-center -space-x-2">
			{visible.map((member) => (
				<ParticipantAvatar
					key={member.id}
					src={member.avatarUrl}
					name={member.name}
					initials={member.initials}
					size="sm"
				/>
			))}
			{overflow > 0 ? (
				<span
					className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-primary ring-2 ring-background"
					title={`${overflow} more members`}
				>
					<span aria-hidden="true">+{overflow}</span>
					<span className="sr-only">{overflow} more members</span>
				</span>
			) : null}
		</div>
	);
}

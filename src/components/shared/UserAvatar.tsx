"use client";

import { useState } from "react";
import { getInitials } from "@/components/shared/InitialsAvatar";
import { cn } from "@/lib/utils";

export interface UserAvatarProps {
	name: string;
	avatarUrl?: string | null;
	size?: "sm" | "md" | "lg" | "xl";
	className?: string;
	imageClassName?: string;
	showAccentCorner?: boolean;
	decorative?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
	sm: "size-7 text-[11px]",
	md: "size-9 text-xs",
	lg: "size-16 text-lg",
	xl: "size-44 text-4xl sm:size-48",
};

/**
 * Sharp-cornered (Lyra) account avatar that renders the user's persisted
 * profile photo when available and falls back cleanly to initials if empty
 * or if the image fails to load.
 */
export default function UserAvatar({
	name,
	avatarUrl,
	size = "md",
	className,
	imageClassName,
	showAccentCorner = false,
	decorative = true,
}: UserAvatarProps) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const normalizedUrl = avatarUrl?.trim() ? avatarUrl.trim() : null;
	const showImage = Boolean(normalizedUrl && failedUrl !== normalizedUrl);
	const initials = getInitials(name) || "?";

	return (
		<span
			aria-hidden={decorative ? "true" : undefined}
			className={cn(
				"relative inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold select-none",
				showImage
					? "bg-surface-strong text-foreground"
					: "bg-primary font-mono text-primary-foreground",
				SIZE_CLASSES[size],
				className,
			)}
		>
			{showImage && normalizedUrl ? (
				<img
					key={normalizedUrl}
					src={normalizedUrl}
					alt={decorative ? "" : name}
					decoding="async"
					onError={() => setFailedUrl(normalizedUrl)}
					className={cn("size-full object-cover", imageClassName)}
				/>
			) : (
				<span>{initials}</span>
			)}
			{!showImage && showAccentCorner ? (
				<span
					aria-hidden="true"
					className="absolute right-0 bottom-0 size-2.5 bg-highlight"
				/>
			) : null}
		</span>
	);
}

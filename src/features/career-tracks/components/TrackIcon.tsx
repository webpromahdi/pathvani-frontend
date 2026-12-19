import { CodeXmlIcon } from "lucide-react";
import type { CareerTrackIcon } from "@/api/contracts/career-track";
import { TRACK_ICONS } from "@/features/career-tracks/lib/icons";
import { cn } from "@/lib/utils";

export default function TrackIcon({
	icon,
	size = "md",
	variant = "accent",
	className,
}: {
	icon: CareerTrackIcon;
	size?: "sm" | "md" | "lg";
	variant?: "accent" | "clean";
	className?: string;
}) {
	const Icon = TRACK_ICONS[icon] ?? CodeXmlIcon;
	return (
		<span
			aria-hidden="true"
			className={cn(
				"relative flex shrink-0 items-center justify-center bg-secondary text-primary",
				variant === "accent" && "border border-primary/15",
				size === "lg"
					? "size-14 sm:size-16"
					: size === "sm"
						? "size-10"
						: "size-12",
				className,
			)}
		>
			<Icon
				className={
					size === "lg" ? "size-7" : size === "sm" ? "size-4.5" : "size-5"
				}
			/>
			{variant === "accent" ? (
				<span className="absolute -top-px -right-px size-2 bg-highlight" />
			) : null}
		</span>
	);
}

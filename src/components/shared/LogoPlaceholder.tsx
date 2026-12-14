import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type LogoPlaceholderProps = {
	/** Width in px. Height derives from `aspectRatio` when omitted. */
	width?: number;
	height?: number;
	aspectRatio?: string;
	variant?: "brand" | "inverse" | "neutral";
	label?: string;
	className?: string;
};

/** Geometric placeholder for logos. No real logos are used in the prototype. */
export default function LogoPlaceholder({
	width = 28,
	height,
	aspectRatio = "1 / 1",
	variant = "brand",
	label,
	className,
}: LogoPlaceholderProps) {
	const style: CSSProperties = {
		width,
		height,
		aspectRatio: height ? undefined : aspectRatio,
	};

	if (variant === "neutral") {
		const neutralClass = cn(
			"inline-flex shrink-0 items-center justify-center border border-dashed border-input bg-muted font-mono text-[10px] tracking-wide text-muted-foreground uppercase",
			className,
		);
		if (label) {
			return (
				<span
					role="img"
					aria-label={label}
					style={style}
					className={neutralClass}
				>
					Logo
				</span>
			);
		}
		return <span aria-hidden="true" style={style} className={neutralClass} />;
	}

	const brandClass = cn(
		"relative inline-block shrink-0",
		variant === "brand" ? "bg-primary" : "bg-white",
		className,
	);
	const brandMark = (
		<>
			<span
				className={cn(
					"absolute top-[22%] left-[22%] h-[56%] w-[22%]",
					variant === "brand" ? "bg-white" : "bg-primary",
				)}
			/>
			<span className="absolute right-[22%] bottom-[22%] size-[28%] bg-highlight" />
		</>
	);

	if (label) {
		return (
			<span role="img" aria-label={label} style={style} className={brandClass}>
				{brandMark}
			</span>
		);
	}

	return (
		<span aria-hidden="true" style={style} className={brandClass}>
			{brandMark}
		</span>
	);
}

import {
	BarChart3Icon,
	BrainCircuitIcon,
	BriefcaseIcon,
	CheckCircle2Icon,
	CloudIcon,
	CodeXmlIcon,
	CpuIcon,
	DatabaseIcon,
	LayersIcon,
	type LucideIcon,
	NetworkIcon,
	PaletteIcon,
	ShieldCheckIcon,
	SmartphoneIcon,
} from "lucide-react";
import type { CareerTrackIcon } from "@/api/contracts/career-track";
import { cn } from "@/lib/utils";

const icons: Record<CareerTrackIcon, LucideIcon> = {
	layout: CodeXmlIcon,
	server: DatabaseIcon,
	layers: LayersIcon,
	smartphone: SmartphoneIcon,
	chart: BarChart3Icon,
	brain: BrainCircuitIcon,
	shield: ShieldCheckIcon,
	network: NetworkIcon,
	cloud: CloudIcon,
	check: CheckCircle2Icon,
	palette: PaletteIcon,
	cpu: CpuIcon,
	briefcase: BriefcaseIcon,
};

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
	const Icon = icons[icon] ?? CodeXmlIcon;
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

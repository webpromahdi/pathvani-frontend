import {
	BarChart2Icon,
	Code2Icon,
	CompassIcon,
	DatabaseIcon,
	GlobeIcon,
	LayersIcon,
	type LucideIcon,
	ServerIcon,
	ShieldCheckIcon,
	TargetIcon,
} from "lucide-react";

const FALLBACK_ICONS: LucideIcon[] = [
	Code2Icon,
	BarChart2Icon,
	TargetIcon,
	LayersIcon,
];

/** Maps skill slugs/IDs across any Career Track to a clean semantic Lucide icon. */
export function getSkillIcon(slugOrId: string, index = 0): LucideIcon {
	const key = slugOrId.toLowerCase();
	if (
		key.includes("python") ||
		key.includes("javascript") ||
		key.includes("code")
	) {
		return Code2Icon;
	}
	if (
		key.includes("stat") ||
		key.includes("metric") ||
		key.includes("analyt")
	) {
		return BarChart2Icon;
	}
	if (key.includes("eval") || key.includes("quality") || key.includes("test")) {
		return TargetIcon;
	}
	if (
		key.includes("feature") ||
		key.includes("react") ||
		key.includes("layer")
	) {
		return LayersIcon;
	}
	if (key.includes("web") || key.includes("html") || key.includes("api")) {
		return GlobeIcon;
	}
	if (key.includes("server") || key.includes("runtime")) {
		return ServerIcon;
	}
	if (key.includes("data") || key.includes("sql")) {
		return DatabaseIcon;
	}
	if (key.includes("security") || key.includes("auth")) {
		return ShieldCheckIcon;
	}
	return FALLBACK_ICONS[index % FALLBACK_ICONS.length] ?? CompassIcon;
}

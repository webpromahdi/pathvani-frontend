"use client";

import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
	{ value: "light", label: "Light", icon: SunIcon },
	{ value: "dark", label: "Dark", icon: MoonIcon },
	{ value: "system", label: "System", icon: MonitorIcon },
] as const;

const emptySubscribe = () => () => {};

function useIsMounted() {
	return useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);
}

export interface ModeToggleProps {
	className?: string;
	align?: "start" | "center" | "end";
}

export function ModeToggle({ className, align = "end" }: ModeToggleProps) {
	const { theme, setTheme } = useTheme();
	const mounted = useIsMounted();
	const activeTheme = mounted ? (theme ?? "system") : null;

	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger asChild>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label="Toggle theme"
					className={cn(
						"relative shrink-0 text-foreground/80 hover:text-foreground",
						className,
					)}
				>
					<SunIcon
						aria-hidden="true"
						className="size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90"
					/>
					<MoonIcon
						aria-hidden="true"
						className="absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0"
					/>
					<span className="sr-only">Toggle theme</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align={align} className="min-w-36">
				{THEME_OPTIONS.map((option) => {
					const Icon = option.icon;
					const selected = activeTheme === option.value;
					return (
						<DropdownMenuItem
							key={option.value}
							onSelect={() => setTheme(option.value)}
							aria-checked={selected}
							className="justify-between text-sm"
						>
							<span className="inline-flex items-center gap-2">
								<Icon aria-hidden="true" className="size-4" />
								<span>{option.label}</span>
							</span>
							{selected ? (
								<CheckIcon
									aria-hidden="true"
									className="size-3.5 text-primary"
								/>
							) : null}
						</DropdownMenuItem>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export default ModeToggle;

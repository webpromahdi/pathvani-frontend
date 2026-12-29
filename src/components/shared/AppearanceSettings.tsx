"use client";

import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const APPEARANCE_OPTIONS = [
	{
		value: "light",
		label: "Light",
		description: "Clean bright surfaces with Pathvani purple accents.",
		icon: SunIcon,
	},
	{
		value: "dark",
		label: "Dark",
		description: "Deep charcoal surfaces tuned for low-light focus.",
		icon: MoonIcon,
	},
	{
		value: "system",
		label: "System",
		description: "Automatically follows your operating system setting.",
		icon: MonitorIcon,
	},
] as const;

const emptySubscribe = () => () => {};

export default function AppearanceSettings() {
	const { theme, resolvedTheme, setTheme } = useTheme();
	const mounted = useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);
	const selectedTheme = mounted ? (theme ?? "system") : null;

	return (
		<div className="flex max-w-2xl flex-col gap-6">
			<section
				aria-labelledby="appearance-title"
				className="flex flex-col gap-2"
			>
				<h3 id="appearance-title" className="text-base font-semibold">
					Theme preference
				</h3>
				<p className="text-sm/relaxed text-muted-foreground">
					Choose how Pathvani looks across this browser. Your preference is
					saved automatically and syncs across open tabs.
				</p>
			</section>

			<fieldset className="grid gap-3 sm:grid-cols-3">
				<legend className="sr-only">Theme preference</legend>
				{APPEARANCE_OPTIONS.map((option) => {
					const Icon = option.icon;
					const isSelected = selectedTheme === option.value;
					return (
						<button
							key={option.value}
							type="button"
							aria-pressed={isSelected}
							onClick={() => setTheme(option.value)}
							className={cn(
								"flex flex-col items-start gap-3 border p-4 text-left transition-colors outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring",
								isSelected
									? "border-primary bg-secondary/60 text-foreground"
									: "border-border bg-card text-foreground hover:bg-surface",
							)}
						>
							<div className="flex w-full items-center justify-between gap-2">
								<span
									className={cn(
										"flex size-8 items-center justify-center border",
										isSelected
											? "border-primary/40 bg-background text-primary"
											: "border-border bg-surface text-muted-foreground",
									)}
								>
									<Icon aria-hidden="true" className="size-4" />
								</span>
								{isSelected ? (
									<span className="inline-flex size-5 items-center justify-center bg-primary text-primary-foreground">
										<CheckIcon aria-hidden="true" className="size-3" />
									</span>
								) : null}
							</div>
							<div className="flex flex-col gap-1">
								<span className="text-sm font-semibold">{option.label}</span>
								<span className="text-xs/relaxed text-muted-foreground">
									{option.description}
								</span>
							</div>
						</button>
					);
				})}
			</fieldset>

			{mounted && selectedTheme === "system" && resolvedTheme ? (
				<p className="font-mono text-xs text-muted-foreground">
					Active system theme:{" "}
					<span className="font-medium text-foreground uppercase">
						{resolvedTheme}
					</span>
				</p>
			) : null}
		</div>
	);
}

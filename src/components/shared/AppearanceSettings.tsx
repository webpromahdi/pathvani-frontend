"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const APPEARANCE_OPTIONS = [
	{
		value: "light",
		label: "Light",
		description: "Use a bright interface.",
		icon: SunIcon,
	},
	{
		value: "dark",
		label: "Dark",
		description: "Use a dark interface.",
		icon: MoonIcon,
	},
	{
		value: "system",
		label: "System",
		description: "Follow your device settings.",
		icon: MonitorIcon,
	},
] as const;

type ThemeOptionValue = (typeof APPEARANCE_OPTIONS)[number]["value"];

const emptySubscribe = () => () => {};

/**
 * Mini Pathvani app preview using fixed theme surface tokens so Light, Dark,
 * and split System previews remain accurate regardless of the active theme.
 */
function ThemeMiniCanvas({ mode }: { mode: "light" | "dark" }) {
	const isDark = mode === "dark";
	return (
		<div
			aria-hidden="true"
			className={cn("flex size-full", isDark ? "bg-[#181324]" : "bg-[#ffffff]")}
		>
			{/* Mini sidebar */}
			<div
				className={cn(
					"flex w-[30%] flex-col gap-2 border-r p-2.5",
					isDark
						? "border-[#2a223c] bg-[#130f1d]"
						: "border-[#e5e1ec] bg-[#faf8fd]",
				)}
			>
				{/* Brand P mark */}
				<div className="mb-1 flex items-center gap-1">
					<span
						className={cn(
							"inline-flex size-3.5 items-center justify-center text-[8px] font-bold leading-none text-white",
							isDark ? "bg-[#b882ff] text-[#140b24]" : "bg-[#35006f]",
						)}
					>
						P
					</span>
				</div>
				{[0, 1, 2].map((row) => (
					<div key={row} className="flex items-center gap-1.5">
						<span
							className={cn(
								"size-1.5 shrink-0",
								isDark ? "bg-[#564b70]" : "bg-[#bfb8cc]",
							)}
						/>
						<span
							className={cn(
								"h-1.5 flex-1",
								isDark ? "bg-[#342c47]" : "bg-[#dcd6e6]",
							)}
						/>
					</div>
				))}
			</div>

			{/* Mini main canvas */}
			<div className="flex flex-1 flex-col">
				{/* Top header strip */}
				<div
					className={cn(
						"flex h-6 items-center justify-between border-b px-2.5",
						isDark ? "border-[#2c243f]" : "border-[#e5e1ec]",
					)}
				>
					<span
						className={cn(
							"h-1.5 w-8",
							isDark ? "bg-[#4a4160]" : "bg-[#cbc4d8]",
						)}
					/>
					<div className="flex items-center gap-1">
						<span
							className={cn(
								"size-2 rounded-full",
								isDark ? "bg-[#4a4160]" : "bg-[#d5d0de]",
							)}
						/>
						<span
							className={cn(
								"size-2 rounded-full",
								isDark ? "bg-[#4a4160]" : "bg-[#d5d0de]",
							)}
						/>
					</div>
				</div>

				{/* Main content blocks */}
				<div className="flex flex-1 flex-col gap-2 p-2.5">
					<span
						className={cn("h-2 w-16", isDark ? "bg-[#52486b]" : "bg-[#c8c1d6]")}
					/>
					<div className="flex items-center gap-1.5">
						<span
							className={cn(
								"h-2 w-9",
								isDark ? "bg-[#b882ff]" : "bg-[#35006f]",
							)}
						/>
						<span
							className={cn(
								"h-1.5 w-8",
								isDark ? "bg-[#342c47]" : "bg-[#ebe6f3]",
							)}
						/>
					</div>
					<div className="mt-1 grid flex-1 grid-cols-2 gap-1.5">
						<span
							className={cn(
								"block h-full min-h-7",
								isDark ? "bg-[#221b33]" : "bg-[#f3eff9]",
							)}
						/>
						<span
							className={cn(
								"block h-full min-h-7",
								isDark ? "bg-[#221b33]" : "bg-[#f3eff9]",
							)}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

function ThemePreviewCardVisual({ value }: { value: ThemeOptionValue }) {
	return (
		<div className="relative aspect-[16/10] w-full overflow-hidden border border-border">
			{value === "system" ? (
				<>
					<ThemeMiniCanvas mode="light" />
					<div
						aria-hidden="true"
						className="absolute inset-0"
						style={{
							clipPath: "polygon(58% 0, 100% 0, 100% 100%, 34% 100%)",
						}}
					>
						<ThemeMiniCanvas mode="dark" />
					</div>
				</>
			) : (
				<ThemeMiniCanvas mode={value} />
			)}
		</div>
	);
}

export default function AppearanceSettings() {
	const { theme, resolvedTheme, setTheme } = useTheme();
	const mounted = useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);
	const selectedTheme = mounted ? (theme ?? "system") : null;

	return (
		<div className="flex flex-col gap-6">
			<section
				aria-labelledby="appearance-title"
				className="flex flex-col gap-1.5"
			>
				<h2
					id="appearance-title"
					className="text-lg font-semibold tracking-tight text-foreground"
				>
					Theme preference
				</h2>
				<p className="text-sm text-muted-foreground">
					Choose a theme. Changes are saved automatically in this browser.
				</p>
			</section>

			<fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<legend className="sr-only">Theme preference</legend>
				{APPEARANCE_OPTIONS.map((option) => {
					const Icon = option.icon;
					const isSelected = selectedTheme === option.value;

					return (
						<label
							key={option.value}
							className={cn(
								"group relative flex cursor-pointer flex-col gap-4 border bg-card p-4 text-left transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring",
								isSelected
									? "border-primary ring-1 ring-primary"
									: "border-border hover:border-primary/40 hover:bg-surface/60",
							)}
						>
							<input
								type="radio"
								name="theme-preference"
								value={option.value}
								checked={isSelected}
								onChange={() => setTheme(option.value)}
								className="sr-only"
							/>
							<ThemePreviewCardVisual value={option.value} />

							<div className="flex items-start justify-between gap-3">
								<div className="flex min-w-0 items-start gap-2.5">
									<Icon
										aria-hidden="true"
										className="mt-0.5 size-4 shrink-0 text-foreground"
									/>
									<div className="flex min-w-0 flex-col gap-0.5">
										<span className="text-sm font-semibold text-foreground">
											{option.label}
										</span>
										<span className="text-xs text-muted-foreground">
											{option.description}
										</span>
									</div>
								</div>

								<span
									aria-hidden="true"
									className={cn(
										"mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
										isSelected
											? "border-primary"
											: "border-input group-hover:border-primary/50",
									)}
								>
									{isSelected ? (
										<span className="size-2 rounded-full bg-primary" />
									) : null}
								</span>
							</div>
						</label>
					);
				})}
			</fieldset>

			{mounted && selectedTheme === "system" && resolvedTheme ? (
				<p className="font-mono text-xs text-muted-foreground">
					Active device theme:{" "}
					<span className="font-medium text-foreground uppercase">
						{resolvedTheme}
					</span>
				</p>
			) : null}
		</div>
	);
}

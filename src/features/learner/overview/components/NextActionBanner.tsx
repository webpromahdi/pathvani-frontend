"use client";

import { ArrowRightIcon, ClockIcon } from "lucide-react";
import { useId } from "react";
import AppLink from "@/components/shared/AppLink";
import { Button } from "@/components/ui/button";
import type { DashboardHeroModel } from "@/features/learner/overview/lib/dashboard-selectors";

interface NextActionBannerProps {
	model: DashboardHeroModel;
}

/**
 * Dynamic context-aware primary action banner.
 * Follows the reference desktop hierarchy in sharp Lyra geometry using
 * semantic brand tokens (`brand-purple`, `brand-purple-strong`, `highlight`, `brand-white`).
 */
export default function NextActionBanner({ model }: NextActionBannerProps) {
	const gradientBaseId = useId().replace(/:/g, "");
	const waveAId = `${gradientBaseId}-wave-a`;
	const waveBId = `${gradientBaseId}-wave-b`;
	const accentWidthPct = Math.round(
		Math.min(1, Math.max(0.16, model.accentRatio)) * 100,
	);

	return (
		<section
			aria-labelledby="overview-hero-title"
			className="relative overflow-hidden border border-brand-purple bg-brand-purple px-6 py-6 text-brand-white sm:px-7 sm:py-7 dark:border-primary/40"
			style={{
				backgroundImage:
					"linear-gradient(125deg, var(--brand-purple-strong) 0%, var(--brand-purple) 58%, color-mix(in oklab, var(--brand-purple) 78%, var(--brand-magenta)) 100%)",
			}}
		>
			{/* Top-left magenta accent bar */}
			<span
				aria-hidden="true"
				className="absolute top-0 left-0 h-1 bg-highlight transition-[width] duration-300 motion-reduce:transition-none"
				style={{ width: `${accentWidthPct}%` }}
			/>

			{/* Ambient magenta glow on right */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0"
				style={{
					backgroundImage:
						"radial-gradient(ellipse 62% 85% at 86% 62%, color-mix(in oklab, var(--brand-magenta) 34%, transparent) 0%, color-mix(in oklab, var(--brand-magenta) 12%, transparent) 46%, transparent 74%)",
				}}
			/>

			{/* Decorative flowing magenta ribbon wave graphic */}
			<svg
				aria-hidden="true"
				viewBox="0 0 420 240"
				preserveAspectRatio="none"
				className="pointer-events-none absolute right-0 bottom-0 h-full w-[62%] select-none opacity-80 sm:w-[58%]"
			>
				<defs>
					<linearGradient id={waveAId} x1="0%" y1="100%" x2="100%" y2="0%">
						<stop
							offset="0%"
							stopColor="var(--brand-magenta)"
							stopOpacity="0.06"
						/>
						<stop
							offset="48%"
							stopColor="var(--brand-magenta)"
							stopOpacity="0.58"
						/>
						<stop
							offset="100%"
							stopColor="var(--brand-white)"
							stopOpacity="0.28"
						/>
					</linearGradient>
					<linearGradient id={waveBId} x1="10%" y1="0%" x2="100%" y2="100%">
						<stop
							offset="0%"
							stopColor="var(--brand-white)"
							stopOpacity="0.04"
						/>
						<stop
							offset="55%"
							stopColor="var(--brand-magenta)"
							stopOpacity="0.42"
						/>
						<stop
							offset="100%"
							stopColor="var(--brand-magenta)"
							stopOpacity="0.16"
						/>
					</linearGradient>
				</defs>
				{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => {
					const dy = index * 8;
					return (
						<path
							key={`wave-a-${index}`}
							d={`M -20 ${236 - dy * 0.6} C 95 ${195 - dy}, 175 ${92 + dy * 1.1}, 275 ${128 - dy * 1.3} C 335 ${150 - dy * 0.8}, 385 ${52 + dy * 0.7}, 440 ${-10 + dy * 1.4}`}
							fill="none"
							stroke={`url(#${waveAId})`}
							strokeWidth={index === 4 ? 1.5 : 1}
						/>
					);
				})}
				{[0, 1, 2, 3, 4, 5, 6].map((index) => {
					const dy = index * 9;
					return (
						<path
							key={`wave-b-${index}`}
							d={`M 45 ${252 - dy * 0.5} C 155 ${170 + dy * 0.7}, 240 ${168 - dy * 1.2}, 335 ${105 + dy * 0.6} C 378 ${78 + dy * 0.5}, 405 ${140 - dy * 0.8}, 445 ${168 - dy}`}
							fill="none"
							stroke={`url(#${waveBId})`}
							strokeWidth="1"
						/>
					);
				})}
			</svg>

			{/* Foreground content */}
			<div className="relative z-10 flex max-w-xl flex-col gap-2.5">
				<p className="text-[11px] font-semibold tracking-[0.14em] text-brand-white/75 uppercase">
					{model.eyebrow}
				</p>

				<h2
					id="overview-hero-title"
					className="text-2xl font-bold tracking-[-0.025em] text-balance text-brand-white sm:text-[1.85rem]/tight"
				>
					{model.title}
				</h2>

				{model.metadataLine ? (
					<p className="text-sm/relaxed text-brand-white/85">
						{model.metadataLine}
					</p>
				) : null}

				{model.timeNote ? (
					<p className="inline-flex items-center gap-1.5 pt-0.5 text-xs font-medium text-brand-white/85 sm:text-[13px]">
						<ClockIcon
							className="size-3.5 shrink-0 text-brand-white/80"
							aria-hidden="true"
						/>
						<span>{model.timeNote}</span>
					</p>
				) : null}

				<div className="flex flex-wrap items-center gap-3 pt-3">
					<Button
						asChild
						size="xl"
						className="h-10 bg-brand-white px-5 text-sm font-semibold text-brand-purple hover:bg-brand-white/92 focus-visible:ring-brand-white sm:h-11"
					>
						<AppLink href={model.ctaHref}>
							<span>{model.ctaLabel}</span>
							<ArrowRightIcon
								className="size-4"
								data-icon="inline-end"
								aria-hidden="true"
							/>
						</AppLink>
					</Button>

					{model.secondaryCta ? (
						<Button
							asChild
							variant="outline"
							size="xl"
							className="h-10 border-brand-white/30 bg-transparent px-4 text-sm font-medium text-brand-white hover:bg-brand-white/10 hover:text-brand-white sm:h-11"
						>
							<AppLink href={model.secondaryCta.href}>
								{model.secondaryCta.label}
							</AppLink>
						</Button>
					) : null}
				</div>
			</div>
		</section>
	);
}

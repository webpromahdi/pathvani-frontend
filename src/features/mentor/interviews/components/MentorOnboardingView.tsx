"use client";

import {
	AlertTriangleIcon,
	ArrowRightIcon,
	CalendarIcon,
	CheckCircle2Icon,
	ClockIcon,
	LayersIcon,
	LockIcon,
	PencilIcon,
	ShieldCheckIcon,
	UserIcon,
	VideoIcon,
} from "lucide-react";
import { useId } from "react";
import type { MentorProfileResponse } from "@/api/contracts/mentor";
import UserAvatar from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type {
	ChecklistStepIcon,
	MentorChecklistStep,
	MentorOnboardingModel,
} from "../../lib/onboarding-state";
import { formatDhakaShortDayHeading } from "../../lib/schedule-utils";
import ExpandableTrackBadges from "../../shared/components/ExpandableTrackBadges";
import { useMentorUi } from "../../shared/MentorUiContext";

interface MentorOnboardingViewProps {
	profile: MentorProfileResponse;
	model: MentorOnboardingModel;
	todayDhaka: string | null;
}

function StepLeadingIcon({ icon }: { icon: ChecklistStepIcon }) {
	switch (icon) {
		case "account":
			return <UserIcon className="size-[18px] stroke-[1.8]" />;
		case "approval":
			return <ShieldCheckIcon className="size-[18px] stroke-[1.8]" />;
		case "calibration":
			return <LayersIcon className="size-[18px] stroke-[1.8]" />;
		case "interviews":
			return <VideoIcon className="size-[18px] stroke-[1.8]" />;
	}
}

function StepStatusReadout({ step }: { step: MentorChecklistStep }) {
	const toneClass =
		step.tone === "success"
			? "text-success"
			: step.tone === "warning"
				? "text-warning"
				: step.tone === "primary"
					? "text-primary"
					: step.tone === "destructive"
						? "text-destructive"
						: "text-muted-foreground";

	const StatusIcon =
		step.status === "complete"
			? CheckCircle2Icon
			: step.status === "locked"
				? LockIcon
				: step.status === "warning" || step.status === "restricted"
					? AlertTriangleIcon
					: ClockIcon;

	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center gap-1.5 text-xs font-medium sm:text-sm",
				toneClass,
			)}
		>
			<StatusIcon className="size-4 shrink-0" aria-hidden="true" />
			<span>{step.statusLabel}</span>
		</span>
	);
}

/**
 * Unified, dynamic Mentor Onboarding Dashboard matching the Learner Dashboard's
 * Lyra design system (gradient wave banner, sharp corners, semantic tokens).
 */
export default function MentorOnboardingView({
	profile,
	model,
	todayDhaka,
}: MentorOnboardingViewProps) {
	const { openProfileSheet } = useMentorUi();
	const gradientBaseId = useId().replace(/:/g, "");
	const waveAId = `${gradientBaseId}-wave-a`;
	const waveBId = `${gradientBaseId}-wave-b`;
	const accentWidthPct = Math.round(
		Math.min(1, Math.max(0.16, model.banner.accentRatio)) * 100,
	);

	const handleBannerCta = () => {
		if (
			model.banner.ctaAction === "start_assessment" &&
			model.actionableAssessment
		) {
			openProfileSheet({
				tab: "verification",
				assessmentId: model.actionableAssessment.id,
			});
			return;
		}
		if (model.banner.ctaAction === "open_profile") {
			openProfileSheet({ tab: "profile" });
			return;
		}
		openProfileSheet({ tab: "verification" });
	};

	const tracks = profile.verification.approvedSpecializations;

	return (
		<div className="flex flex-col gap-6">
			{/* Welcome Header + Asia/Dhaka Date */}
			<header className="flex flex-wrap items-center justify-between gap-3">
				<h1 className="text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[2rem]/tight">
					Welcome, {model.firstName}
				</h1>
				{todayDhaka ? (
					<time
						dateTime={todayDhaka}
						className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground"
					>
						<CalendarIcon
							className="size-4 shrink-0 text-muted-foreground/85"
							aria-hidden="true"
						/>
						<span className="sr-only">Today in Bangladesh time: </span>
						<span className="tabular-nums">
							{formatDhakaShortDayHeading(todayDhaka)}
						</span>
					</time>
				) : null}
			</header>

			{/* Responsive 2-Column Onboarding Grid */}
			<div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
				{/* Primary Left Column: Onboarding Gradient Banner + Getting Started Checklist */}
				<div className="flex min-w-0 flex-col gap-6 xl:col-span-8">
					{/* Gradient Banner (reusing Learner NextActionBanner design & wave graphic) */}
					<section
						aria-labelledby="mentor-onboarding-hero-title"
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
								<linearGradient
									id={waveAId}
									x1="0%"
									y1="100%"
									x2="100%"
									y2="0%"
								>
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
								<linearGradient
									id={waveBId}
									x1="10%"
									y1="0%"
									x2="100%"
									y2="100%"
								>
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
										key={`mentor-wave-a-${index}`}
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
										key={`mentor-wave-b-${index}`}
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
								{model.banner.eyebrow}
							</p>

							<h2
								id="mentor-onboarding-hero-title"
								className="text-2xl font-bold tracking-[-0.025em] text-balance text-brand-white sm:text-[1.85rem]/tight"
							>
								{model.banner.title}
							</h2>

							<p className="text-sm/relaxed text-brand-white/85">
								{model.banner.description}
							</p>

							<div className="flex flex-wrap items-center gap-3 pt-3">
								<Button
									type="button"
									size="xl"
									onClick={handleBannerCta}
									className="h-10 bg-brand-white px-5 text-sm font-semibold text-brand-purple hover:bg-brand-white/92 focus-visible:ring-brand-white sm:h-11"
								>
									<span>{model.banner.ctaLabel}</span>
									<ArrowRightIcon
										className="size-4"
										data-icon="inline-end"
										aria-hidden="true"
									/>
								</Button>
							</div>
						</div>
					</section>

					{/* Getting Started Checklist Card */}
					<section
						aria-labelledby="mentor-getting-started-heading"
						className="flex flex-col border border-border bg-card"
					>
						<div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-4 sm:px-6">
							<h2
								id="mentor-getting-started-heading"
								className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg"
							>
								Getting started
							</h2>
							<span className="shrink-0 text-xs font-semibold text-primary tabular-nums sm:text-sm">
								{model.checklist.completedCount} of {model.checklist.totalCount}{" "}
								complete
							</span>
						</div>

						<ul className="divide-y divide-border/80 border-t border-border/80 px-5 sm:px-6">
							{model.checklist.steps.map((step) => (
								<li
									key={step.id}
									className="flex items-center justify-between gap-3.5 py-3.5"
								>
									<div className="flex min-w-0 items-center gap-3.5">
										<span
											aria-hidden="true"
											className="flex size-9 shrink-0 items-center justify-center bg-secondary text-primary"
										>
											<StepLeadingIcon icon={step.icon} />
										</span>
										<span className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
											{step.label}
										</span>
									</div>

									<StepStatusReadout step={step} />
								</li>
							))}
						</ul>
					</section>
				</div>

				{/* Secondary Right Column: Mentor Profile Summary Card */}
				<aside
					aria-label="Your mentor profile"
					className="flex min-w-0 flex-col border border-border bg-card p-5 sm:p-6 xl:col-span-4"
				>
					<h2 className="text-base font-bold tracking-[-0.015em] text-foreground sm:text-lg">
						Your mentor profile
					</h2>

					<div className="mt-4 flex items-center gap-3.5">
						<UserAvatar
							name={profile.account.fullName}
							avatarUrl={profile.account.avatarUrl ?? profile.profile.avatarUrl}
							size="md"
							className="size-12 bg-secondary text-sm font-bold text-primary"
						/>
						<div className="min-w-0">
							<p className="truncate text-base font-bold text-foreground">
								{profile.account.fullName}
							</p>
							<p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
								{model.roleSubtitle}
							</p>
						</div>
					</div>

					<Separator className="my-5" />

					<div className="flex flex-col gap-3">
						<h3 className="text-sm font-semibold text-foreground">
							{model.tracksCardHeading}
						</h3>
						<ExpandableTrackBadges
							tracks={tracks}
							initialCount={3}
							emptyLabel="No career tracks assigned yet."
						/>
					</div>

					<Button
						type="button"
						variant="outline"
						onClick={() =>
							openProfileSheet({ tab: "profile", editProfile: true })
						}
						className="mt-6 h-10 w-full gap-2 border-primary/30 text-sm font-semibold text-primary hover:bg-secondary hover:text-primary"
					>
						<PencilIcon className="size-4" aria-hidden="true" />
						Edit profile
					</Button>
				</aside>
			</div>
		</div>
	);
}

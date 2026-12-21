import {
	BadgeCheckIcon,
	BriefcaseIcon,
	CheckIcon,
	DumbbellIcon,
	FileCheckIcon,
	type LucideIcon,
	ScanSearchIcon,
} from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import { cn } from "@/lib/utils";

interface JourneyStep {
	id: string;
	title: string;
	subtitle: string;
	icon: LucideIcon;
}

const JOURNEY_STEPS: JourneyStep[] = [
	{
		id: "skill-check",
		title: "Skill Check",
		subtitle: "Assess your skills",
		icon: ScanSearchIcon,
	},
	{
		id: "train",
		title: "Train",
		subtitle: "Build your skills",
		icon: DumbbellIcon,
	},
	{
		id: "verify",
		title: "Verify",
		subtitle: "Practice interviews",
		icon: BadgeCheckIcon,
	},
	{
		id: "prove",
		title: "Prove",
		subtitle: "Get your passport",
		icon: FileCheckIcon,
	},
	{
		id: "place",
		title: "Place",
		subtitle: "Access opportunities",
		icon: BriefcaseIcon,
	},
];

function getActiveStepIndex(journey: LearnerJourney): number {
	const { stage, diagnostic, progress } = journey;
	if (
		progress?.readinessScore !== null &&
		progress?.readinessScore !== undefined
	) {
		return 3;
	}
	if (progress?.mockInterviewUnlocked) {
		return 2;
	}
	if (
		stage === "paid_new" ||
		stage === "paid_active" ||
		stage === "paid_expired" ||
		stage === "diagnosed" ||
		diagnostic.lifecycleStatus === "completed" ||
		(diagnostic.status === "submitted" &&
			diagnostic.analysisStatus === "completed")
	) {
		return 1;
	}
	return 0;
}

/** 5-stage horizontal Preparation Journey stepper in sharp shadcn Lyra styling. */
export default function PreparationJourneyStepper({
	journey,
}: {
	journey: LearnerJourney;
}) {
	const activeIndex = getActiveStepIndex(journey);

	return (
		<section
			aria-labelledby="preparation-journey-title"
			className="flex flex-col gap-4 border border-border bg-background p-5"
		>
			<div className="flex items-center justify-between gap-3">
				<h2
					id="preparation-journey-title"
					className="text-sm font-semibold text-foreground sm:text-base"
				>
					Your Preparation Journey
				</h2>
				<span className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.08em]">
					Stage {activeIndex + 1} of {JOURNEY_STEPS.length}
				</span>
			</div>

			<ol className="grid grid-cols-1 gap-4 sm:grid-cols-5 sm:gap-2">
				{JOURNEY_STEPS.map((step, index) => {
					const Icon = step.icon;
					const completed = index < activeIndex;
					const current = index === activeIndex;
					const isLast = index === JOURNEY_STEPS.length - 1;

					return (
						<li
							key={step.id}
							aria-current={current ? "step" : undefined}
							className="relative flex items-center gap-3 sm:flex-col sm:items-center sm:gap-2.5 sm:text-center"
						>
							{!isLast ? (
								<span
									aria-hidden="true"
									className={cn(
										"hidden sm:block sm:absolute sm:top-5 sm:left-[calc(50%+1.5rem)] sm:right-[calc(-50%+1.5rem)] sm:h-px",
										completed ? "bg-primary" : "bg-border",
									)}
								/>
							) : null}

							<span
								className={cn(
									"relative z-10 flex size-10 shrink-0 items-center justify-center border transition-colors",
									completed
										? "border-primary bg-primary text-primary-foreground"
										: current
											? "border-primary bg-secondary text-primary"
											: "border-border bg-surface text-muted-foreground",
								)}
							>
								{current ? (
									<span
										aria-hidden="true"
										className="absolute -top-px inset-x-0 h-0.5 bg-highlight"
									/>
								) : null}
								{completed ? (
									<CheckIcon className="size-4" aria-hidden="true" />
								) : (
									<Icon className="size-4" aria-hidden="true" />
								)}
							</span>

							<div className="flex min-w-0 flex-col gap-0.5">
								<span
									className={cn(
										"text-xs font-semibold sm:text-[13px]",
										current || completed
											? "text-foreground"
											: "text-muted-foreground",
									)}
								>
									{step.title}
								</span>
								<span className="text-[11px]/snug text-muted-foreground">
									{step.subtitle}
								</span>
							</div>
						</li>
					);
				})}
			</ol>
		</section>
	);
}

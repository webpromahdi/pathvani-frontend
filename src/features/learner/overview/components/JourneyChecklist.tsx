import { CheckIcon } from "lucide-react";
import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { LEARNER_ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

interface ChecklistItem {
	label: string;
	done: boolean;
	href?: string;
}

export function buildChecklist(journey: LearnerJourney): ChecklistItem[] {
	const onboarding = journey.enrollment?.onboarding;
	const cvDone =
		journey.onboarding?.cvUploaded ??
		Boolean(onboarding?.cvUploadedAt && !journey.enrollment?.cv?.isExpired);
	const diagnosticDone =
		journey.diagnostic.lifecycleStatus === "completed" ||
		(journey.diagnostic.status === "submitted" &&
			journey.diagnostic.analysisStatus === "completed");
	return [
		{ label: "Create your account", done: true },
		{ label: "Verify your email", done: journey.learner.emailVerified },
		{
			label: "Choose a Career Track",
			done: Boolean(onboarding?.careerTrackSelectedAt),
			href: LEARNER_ROUTES.onboardingTrack,
		},
		{
			label: "Complete your candidate profile",
			done:
				journey.onboarding?.profileComplete ??
				Boolean(onboarding?.profileCompletedAt),
			href: LEARNER_ROUTES.onboardingProfile,
		},
		{
			label: "Upload your CV",
			done: cvDone,
			href: LEARNER_ROUTES.onboardingCv,
		},
		{
			label: "Take your free Skill Test",
			done: diagnosticDone,
			href: LEARNER_ROUTES.diagnose,
		},
	];
}

export default function JourneyChecklist({
	journey,
	title = "Getting started",
}: {
	journey: LearnerJourney;
	title?: string;
}) {
	const items = buildChecklist(journey);
	const done = items.filter((item) => item.done).length;
	const nextIndex = items.findIndex((item) => !item.done);

	return (
		<section aria-labelledby="checklist-title" className="flex flex-col gap-4">
			<div className="flex items-baseline justify-between gap-3">
				<h2
					id="checklist-title"
					className="text-base font-semibold text-foreground"
				>
					{title}
				</h2>
				<span className="font-mono text-xs text-muted-foreground">
					{done}/{items.length}
				</span>
			</div>
			<ol className="flex flex-col border-y">
				{items.map((item, index) => {
					const current = index === nextIndex;
					const content = (
						<>
							<span
								aria-hidden="true"
								className={cn(
									"flex size-5 shrink-0 items-center justify-center border",
									item.done
										? "border-primary bg-primary text-primary-foreground"
										: current
											? "border-primary"
											: "",
								)}
							>
								{item.done ? <CheckIcon className="size-3" /> : null}
							</span>
							<span
								className={cn(
									"text-sm",
									item.done
										? "text-muted-foreground line-through decoration-border"
										: "text-foreground",
									current && "font-medium",
								)}
							>
								{item.label}
							</span>
							<span className="sr-only">
								{item.done ? "(done)" : current ? "(next)" : "(to do)"}
							</span>
						</>
					);
					return (
						<li key={item.label} className="border-b last:border-b-0">
							{current && item.href ? (
								<AppLink
									href={item.href}
									className="flex min-h-11 items-center gap-3 bg-secondary/60 px-3 outline-none hover:bg-secondary focus-visible:ring-1 focus-visible:ring-ring"
								>
									{content}
								</AppLink>
							) : (
								<div className="flex min-h-11 items-center gap-3 px-3">
									{content}
								</div>
							)}
						</li>
					);
				})}
			</ol>
		</section>
	);
}

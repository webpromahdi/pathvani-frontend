"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	BookOpenIcon,
	CheckCircle2Icon,
	ChevronDownIcon,
	ExternalLinkIcon,
} from "lucide-react";
import { useState } from "react";
import type { QuestMission } from "@/api/contracts/learner/career-quest";
import CodeBlock from "@/components/shared/CodeBlock";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

interface MissionDiscoverStageProps {
	mission: QuestMission;
	hasSavedDraft: boolean;
	isStarting: boolean;
	canStartChallenge: boolean;
	onBackToBrief: () => void;
	onContinueToChallenge: () => void;
}

export default function MissionDiscoverStage({
	mission,
	hasSavedDraft,
	isStarting,
	canStartChallenge,
	onBackToBrief,
	onContinueToChallenge,
}: MissionDiscoverStageProps) {
	const [mistakeOpen, setMistakeOpen] = useState(false);
	const [detailsOpen, setDetailsOpen] = useState(false);

	const discover = mission.content.discoverStage;
	if (!discover) return null;

	const hasConceptCards =
		Boolean(discover.conceptCards) && (discover.conceptCards?.length ?? 0) >= 2;
	const hasWorkedSection = Boolean(
		discover.workedExample || discover.codeExample || discover.example,
	);
	const hasExtraReferenceDetails =
		discover.terminology.length > 0 ||
		Boolean(discover.interviewAngle) ||
		discover.recommendedResources.length > 0;

	return (
		<section
			aria-labelledby="discover-stage-heading"
			className="flex flex-col gap-6 border border-border bg-card p-6 sm:p-8"
		>
			<span
				id="discover-stage-heading"
				className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase"
			>
				Discover the concept
			</span>

			{/* Top Concept Block: 2-Column Side-by-Side Cards OR Focused Single-Concept View */}
			{hasConceptCards && discover.conceptCards ? (
				<div className="grid gap-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-border">
					{discover.conceptCards.map((card, idx) => (
						<div
							key={card.title}
							className={cn(
								"flex flex-col gap-2.5",
								idx % 2 === 0 ? "sm:pr-6" : "sm:pl-6",
							)}
						>
							<h2 className="text-xl font-bold tracking-tight text-foreground">
								{card.title}
							</h2>
							<p className="text-sm/relaxed text-foreground">{card.summary}</p>
							{card.formulaOrSyntax ? (
								<div className="mt-auto bg-surface px-3.5 py-2.5 font-mono text-xs text-primary sm:text-[13px]">
									{card.formulaOrSyntax}
								</div>
							) : null}
						</div>
					))}
				</div>
			) : (
				<div className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<h2 className="text-xl font-bold tracking-tight text-foreground">
							{mission.conceptName}
						</h2>
						<p className="text-[15px]/relaxed text-foreground">
							{discover.definition}
						</p>
					</div>

					{discover.keyPrinciples.length > 0 ? (
						<ul className="flex flex-col gap-2 text-sm/relaxed text-foreground">
							{discover.keyPrinciples.map((principle) => (
								<li key={principle} className="flex items-start gap-2.5">
									<CheckCircle2Icon
										className="mt-0.5 size-4 shrink-0 text-primary"
										aria-hidden="true"
									/>
									<span>{principle}</span>
								</li>
							))}
						</ul>
					) : null}
				</div>
			)}

			{/* Worked Example Section matching Reference Image 1 */}
			{hasWorkedSection ? (
				<div className="flex flex-col gap-3 border-t border-border pt-5">
					<div className="flex items-center gap-2">
						<BookOpenIcon
							className="size-4 shrink-0 text-primary"
							aria-hidden="true"
						/>
						<h3 className="text-base font-bold text-foreground">
							Worked example
						</h3>
					</div>

					{discover.workedExample ? (
						<>
							<p className="text-sm/relaxed text-foreground sm:text-[15px]/relaxed">
								{discover.workedExample.scenario}
							</p>
							{discover.workedExample.highlights &&
							discover.workedExample.highlights.length > 0 ? (
								<div className="flex flex-wrap gap-x-8 gap-y-2 pt-0.5 text-base font-bold text-primary tabular-nums">
									{discover.workedExample.highlights.map((line) => (
										<span key={line}>{line}</span>
									))}
								</div>
							) : null}
							{discover.workedExample.note ? (
								<p className="text-xs/relaxed text-muted-foreground">
									{discover.workedExample.note}
								</p>
							) : null}
						</>
					) : discover.codeExample ? (
						<CodeBlock snippet={discover.codeExample} />
					) : discover.example ? (
						<p className="text-sm/relaxed text-foreground">
							{discover.example}
						</p>
					) : null}
				</div>
			) : null}

			{/* Collapsible Accordions (Common mistake + optional Terminology / Interview notes) */}
			<div className="divide-y divide-border border-y border-border">
				{discover.commonMisconceptions.length > 0 ? (
					<Collapsible open={mistakeOpen} onOpenChange={setMistakeOpen}>
						<CollapsibleTrigger className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-bold text-foreground transition-colors hover:text-primary">
							<span>Common mistake</span>
							<ChevronDownIcon
								className={cn(
									"size-4 shrink-0 text-primary transition-transform",
									mistakeOpen && "rotate-180",
								)}
								aria-hidden="true"
							/>
						</CollapsibleTrigger>
						<CollapsibleContent className="pb-4">
							<ul className="flex flex-col gap-2 text-sm/relaxed text-muted-foreground">
								{discover.commonMisconceptions.map((item) => (
									<li key={item} className="flex items-start gap-2.5">
										<span
											aria-hidden="true"
											className="mt-2 size-1.5 shrink-0 bg-highlight"
										/>
										<span className="text-foreground">{item}</span>
									</li>
								))}
							</ul>
						</CollapsibleContent>
					</Collapsible>
				) : null}

				{hasExtraReferenceDetails ? (
					<Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
						<CollapsibleTrigger className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
							<span>Key terminology &amp; interview notes</span>
							<ChevronDownIcon
								className={cn(
									"size-4 shrink-0 text-muted-foreground transition-transform",
									detailsOpen && "rotate-180",
								)}
								aria-hidden="true"
							/>
						</CollapsibleTrigger>
						<CollapsibleContent className="flex flex-col gap-4 pb-4">
							{discover.workedExample && discover.codeExample ? (
								<CodeBlock snippet={discover.codeExample} />
							) : null}

							{discover.terminology.length > 0 ? (
								<dl className="divide-y divide-border border-y border-border text-xs/relaxed">
									{discover.terminology.map((item) => (
										<div
											key={item.term}
											className="grid gap-1 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)]"
										>
											<dt className="font-mono font-semibold text-foreground">
												{item.term}
											</dt>
											<dd className="text-muted-foreground">{item.meaning}</dd>
										</div>
									))}
								</dl>
							) : null}

							{discover.interviewAngle ? (
								<p className="text-xs/relaxed text-foreground">
									<strong className="font-semibold">Interview angle:</strong>{" "}
									{discover.interviewAngle}
								</p>
							) : null}

							{discover.recommendedResources.length > 0 ? (
								<ul className="flex flex-col gap-1.5 text-xs">
									{discover.recommendedResources.map((res) => (
										<li key={res.url}>
											<a
												href={res.url}
												target="_blank"
												rel="noreferrer"
												className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline"
											>
												<BookOpenIcon className="size-3.5" aria-hidden="true" />
												<span>{res.title}</span>
												<ExternalLinkIcon
													className="size-3"
													aria-hidden="true"
												/>
											</a>
										</li>
									))}
								</ul>
							) : null}
						</CollapsibleContent>
					</Collapsible>
				) : null}
			</div>

			{/* Card Footer */}
			<div className="flex flex-wrap items-center justify-between gap-4 pt-1">
				<Button
					type="button"
					variant="ghost"
					size="lg"
					onClick={onBackToBrief}
					className="px-2 text-sm font-medium text-primary hover:bg-transparent hover:text-primary/80"
				>
					<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
					Back to Brief
				</Button>

				<Button
					type="button"
					size="xl"
					disabled={isStarting || !canStartChallenge}
					onClick={onContinueToChallenge}
					className="w-full sm:w-auto"
				>
					{isStarting
						? "Preparing…"
						: hasSavedDraft
							? "Return to challenge"
							: "Start challenge"}
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</section>
	);
}

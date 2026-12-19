"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import ClientRedirect from "@/components/shared/ClientRedirect";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LEARNER_ROUTES } from "@/config/routes";
import InitialSkillMapTab from "@/features/learner/diagnose/components/InitialSkillMapTab";
import PreparationPrioritiesTab from "@/features/learner/diagnose/components/PreparationPrioritiesTab";
import SkillGapReportTab, {
	type SkillTestResultsTab,
} from "@/features/learner/diagnose/components/SkillGapReportTab";
import {
	useLearnerJourney,
	useSkillGapReport,
} from "@/features/learner/shared/hooks/use-learner-queries";

function parseTab(value: string | null): SkillTestResultsTab | null {
	if (value === "report" || value === "skill-map" || value === "priorities") {
		return value;
	}
	return null;
}

function formatRoleSubject(trackTitle: string): string {
	const stripped = trackTitle
		.replace(
			/\s+(Developer|Engineer|Analyst|Designer|Tester|Administrator)$/i,
			"",
		)
		.trim()
		.toLowerCase();
	return stripped || trackTitle.toLowerCase();
}

function resolveTabHeader(
	tab: SkillTestResultsTab,
	report: SkillGapReport,
): { title: string; subtitle: string } {
	switch (tab) {
		case "skill-map":
			return {
				title: "Initial Skill Map",
				subtitle: `See which ${formatRoleSubject(report.careerTrackTitle)} skills you demonstrated and where to focus.`,
			};
		case "priorities":
			return {
				title: "Recommended preparation priorities",
				subtitle:
					report.priorities.length >= 3
						? "Start with the first topic, then work through the next two at your own pace."
						: report.priorities.length > 0
							? "Start with the first topic and work through each priority at your own pace."
							: "Complete questions across your track to receive ranked preparation priorities.",
			};
		default:
			return {
				title: "AI Skill-Gap Report",
				subtitle: `Based on ${report.answeredCount} of ${report.totalQuestions} answers. This is an initial estimate, not a verified assessment.`,
			};
	}
}

export default function SkillGapReportView() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const journey = useLearnerJourney();
	const submitted = journey.data?.diagnostic.status === "submitted";
	const report = useSkillGapReport(submitted);

	const queryTab = parseTab(searchParams.get("tab"));
	const [activeTab, setActiveTab] = useState<SkillTestResultsTab>(
		queryTab ?? "report",
	);

	// Sync tab with URL query param or legacy `#priorities` hash links
	useEffect(() => {
		if (queryTab) {
			setActiveTab(queryTab);
			return;
		}
		if (
			typeof window !== "undefined" &&
			window.location.hash === "#priorities"
		) {
			setActiveTab("priorities");
		}
	}, [queryTab]);

	const handleTabChange = (nextTab: SkillTestResultsTab) => {
		setActiveTab(nextTab);
		const href =
			nextTab === "report"
				? LEARNER_ROUTES.report
				: `${LEARNER_ROUTES.report}?tab=${nextTab}`;
		router.replace(href, { scroll: false });
	};

	if (journey.isPending || (submitted && report.isPending)) {
		return <LoadingState label="Loading your Skill Test results" />;
	}
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;
	if (!submitted) return <ClientRedirect to={LEARNER_ROUTES.diagnose} />;
	if (report.isError || !report.data) {
		return <ErrorState onRetry={() => report.refetch()} />;
	}

	const data = report.data;
	const header = resolveTabHeader(activeTab, data);

	return (
		<article className="mx-auto flex w-full max-w-5xl flex-col gap-7 py-2 sm:py-4">
			<header className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-primary uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					{data.careerTrackTitle}
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.25rem]">
					{header.title}
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
					{header.subtitle}
				</p>
			</header>

			<Tabs
				value={activeTab}
				onValueChange={(val) => {
					const parsed = parseTab(val);
					if (parsed) handleTabChange(parsed);
				}}
				className="gap-7"
			>
				<TabsList
					variant="line"
					aria-label="Skill Test result sections"
					className="w-full justify-start gap-6 border-b border-border p-0 group-data-horizontal/tabs:h-auto sm:gap-8"
				>
					<TabsTrigger
						value="report"
						className="h-auto flex-none px-1.5 pt-1 pb-3.5 text-sm font-medium text-muted-foreground after:bg-primary hover:text-foreground group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2.5px] data-active:font-semibold data-active:text-primary sm:text-[15px] dark:data-active:text-primary"
					>
						Skill-Gap Report
					</TabsTrigger>
					<TabsTrigger
						value="skill-map"
						className="h-auto flex-none px-1.5 pt-1 pb-3.5 text-sm font-medium text-muted-foreground after:bg-primary hover:text-foreground group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2.5px] data-active:font-semibold data-active:text-primary sm:text-[15px] dark:data-active:text-primary"
					>
						Initial Skill Map
					</TabsTrigger>
					<TabsTrigger
						value="priorities"
						className="h-auto flex-none px-1.5 pt-1 pb-3.5 text-sm font-medium text-muted-foreground after:bg-primary hover:text-foreground group-data-horizontal/tabs:after:bottom-[-1px] group-data-horizontal/tabs:after:h-[2.5px] data-active:font-semibold data-active:text-primary sm:text-[15px] dark:data-active:text-primary"
					>
						Priorities
					</TabsTrigger>
				</TabsList>

				<TabsContent value="report">
					<SkillGapReportTab report={data} onNavigateTab={handleTabChange} />
				</TabsContent>

				<TabsContent value="skill-map">
					<InitialSkillMapTab report={data} onNavigateTab={handleTabChange} />
				</TabsContent>

				<TabsContent value="priorities">
					<PreparationPrioritiesTab
						report={data}
						onNavigateTab={handleTabChange}
					/>
				</TabsContent>
			</Tabs>
		</article>
	);
}

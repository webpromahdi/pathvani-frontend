import type { SkillGapReport } from "@/api/contracts/learner/diagnostic";
import type {
	Enrollment,
	IntakeProfile,
} from "@/api/contracts/learner/enrollment";
import type { LearnerScenario } from "@/api/contracts/learner/learner";
import type { StoredSprintDay } from "@/api/contracts/learner/sprint";
import {
	addCalendarDays,
	addCalendarMonthsInDhaka,
	computeSprintWeekNumber,
	toDhakaDateString,
} from "@/lib/dhaka-date";
import { scoringConfig } from "@/mocks/config/policy-defaults";
import { getTrackMissions, getTrackPack } from "@/mocks/data/career-quest";
import { computeEnrollmentStreak } from "@/mocks/engines/scoring-engine";
import { hydratePhase4ScenarioState } from "@/mocks/seeders/phase4-scenario-seeder";
import type { LearnerRecord } from "@/mocks/stores/learner-store";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) =>
	new Date(Date.now() - days * DAY).toISOString();

const defaultIntake: IntakeProfile = {
	educationLevel: "bachelors",
	institution: "Sample University",
	fieldOfStudy: "Computer Science and Engineering",
	currentStatus: "recent_graduate",
	technicalSkills: ["Git", "Problem solving"],
	previousTraining: "Completed an online engineering course.",
	experience: "Built two personal projects as part of coursework.",
	weeklyHours: "10_15",
	preferredSchedule: "weekday_evenings",
	preparationPreferences: [
		"Hands-on coding practice",
		"Interview-style questions",
	],
	weeklyStudyDays: 5,
	preferredStudyDays: [1, 2, 3, 4, 6],
	dailyMinutes: 45,
	dailyMinuteOverrides: {},
	preferredPace: "standard",
	preparationGoal: "balanced",
	upcomingInterviewDate: null,
	goals: "Close core fundamentals gaps and prepare for technical interviews.",
};

function buildMockDiagnosticReportForPack(
	enrollmentId: string,
	careerTrackSlug: string,
	atIso: string,
): SkillGapReport {
	const pack = getTrackPack(careerTrackSlug);
	const primarySkill = pack.skills[0];
	const focusSkill = pack.skills[1] ?? primarySkill;
	return {
		id: `rep_${enrollmentId}`,
		enrollmentId,
		attemptId: `att_${enrollmentId}`,
		careerTrackSlug: pack.careerTrackSlug,
		careerTrackTitle: pack.careerTrackName,
		careerTrackIcon:
			pack.careerTrackSlug === "backend-developer" ? "server" : "layout",
		answeredCount: 8,
		totalQuestions: 9,
		skippedQuestionNumbers: [9],
		completedAt: atIso,
		generatedAt: atIso,
		status: "initial_estimate",
		generator: "mock_deterministic",
		summary: `Baseline Skill Map hydrated for deferred Career Quest & Scoring verification (${pack.careerTrackName}).`,
		skills: pack.skills.map((skill, idx) => ({
			skillId: skill.id,
			skillName: skill.name,
			estimate: idx === 0 ? 74 : idx === 1 ? 48 : 62,
			proficiency:
				idx === 0
					? "proficient"
					: idx === 1
						? "needs_improvement"
						: "developing",
			strengths: idx === 0 ? [`Solid baseline in ${skill.name}`] : [],
			improvementAreas:
				idx === 0 ? [] : [`Focused practice needed in ${skill.name}`],
			concepts: skill.chapters.slice(0, 2).map((ch) => ({
				concept: ch.title,
				topic: skill.name,
				proficiency:
					idx === 0
						? "proficient"
						: idx === 1
							? "needs_improvement"
							: "developing",
				note: ch.title,
			})),
		})),
		skillMapNodes: pack.skills.map((skill, idx) => ({
			areaId: skill.id,
			skillId: skill.id,
			title: skill.name,
			icon: "code",
			proficiency:
				idx === 0
					? "proficient"
					: idx === 1
						? "needs_improvement"
						: "developing",
			estimate: idx === 0 ? 74 : idx === 1 ? 48 : 62,
			questionNumbers: [idx + 1],
			answeredQuestionNumbers: [idx + 1],
			unassessedQuestionNumbers: [],
		})),
		findings: {
			strengths: {
				kind: "strengths",
				label: "Strengths",
				headline: primarySkill?.name ?? "Core Foundations",
				detail: "Baseline proficiency established.",
			},
			needsImprovement: {
				kind: "needs_improvement",
				label: "Needs improvement",
				headline: focusSkill?.name ?? "Core Concepts",
				detail: "Focused independent practice recommended.",
			},
			missingConcept: {
				kind: "missing_concept",
				label: "Missing concept",
				headline: focusSkill?.chapters[0]?.title ?? "Core Concept",
				detail: "Review foundational concepts before checkpoints.",
			},
			communication: {
				kind: "communication",
				label: "Communication",
				headline: "Explain trade-offs clearly",
				detail: "State why a chosen design fits production constraints.",
			},
		},
		unassessedAreas: [],
		unassessedReportNote: null,
		unassessedRankingNote: null,
		strengths: [primarySkill?.name ?? "Core Foundations"],
		weakConcepts: focusSkill?.chapters[0] ? [focusSkill.chapters[0].title] : [],
		missingKnowledge: [],
		communication: ["Explain trade-offs clearly"],
		priorities: pack.skills.slice(0, 3).map((skill, idx) => ({
			id: `pri_${skill.id}`,
			rank: idx + 1,
			skillId: skill.id,
			areaId: skill.id,
			title: skill.name,
			whatToImprove: skill.summary,
			whyItMatters: `Core competency for ${pack.careerTrackName}.`,
			practiceNext: skill.chapters[0]?.title ?? skill.name,
		})),
	};
}

function buildBaselineSprintDays(
	enrollment: Enrollment,
	userId: string,
	asOfDate: Date,
): StoredSprintDay[] {
	const todayDhaka = toDhakaDateString(asOfDate);
	const missions = getTrackMissions(enrollment.careerTrackSlug);
	const standardMission =
		missions.find(
			(m) => m.missionType === "standard" && m.estimatedMinutes >= 10,
		) ?? missions.find((m) => m.missionType === "standard");
	const days: StoredSprintDay[] = [];

	for (let offset = 4; offset >= 0; offset -= 1) {
		const calendarDate = addCalendarDays(todayDhaka, -offset);
		const isToday = offset === 0;
		days.push({
			id: `sday_${enrollment.id}_${calendarDate}`,
			enrollmentId: enrollment.id,
			userId,
			calendarDate,
			sprintWeekNumber: computeSprintWeekNumber(enrollment, calendarDate),
			dayType: "planned",
			pauseStatus: "none",
			pauseReviewRequestId: null,
			plannedTasks:
				isToday && standardMission
					? [
							{
								id: `task_${enrollment.id}_${calendarDate}_1`,
								taskType: "quest_mission",
								title: standardMission.title,
								skillName: standardMission.skillName,
								estimatedMinutes: standardMission.estimatedMinutes,
								referenceId: standardMission.id,
								completed: false,
								status: "ready",
								availableInCurrentPhase: true,
							},
						]
					: [],
			focusedMinutes: isToday ? 0 : 35,
			isActiveDay: !isToday,
		});
	}

	return days;
}

/**
 * Builds deterministic LearnerRecord fixtures exclusively for deferred Phase 04
 * (Career Quest & Scoring) mock handlers and regression tests.
 */
export function buildScenarioRecord(
	scenario: LearnerScenario,
	learnerId: string,
	careerTrackSlug: string,
): LearnerRecord {
	const now = new Date();
	const enrolledAt = daysAgo(20);
	const isFreeScenario = scenario === "diagnosed_free";
	const isExpiredScenario = scenario === "paid_expired";

	const passStartedAt = isFreeScenario
		? null
		: isExpiredScenario
			? daysAgo(110)
			: daysAgo(12);
	const passExpiresAt = passStartedAt
		? isExpiredScenario
			? daysAgo(15)
			: addCalendarMonthsInDhaka(passStartedAt, 3)
		: null;

	const enrollment: Enrollment = {
		id: `enr_${learnerId}_${careerTrackSlug}`,
		learnerId,
		careerTrackSlug,
		accessTier: isFreeScenario ? "free" : "paid_pass",
		status: isExpiredScenario ? "expired" : "active",
		enrolledAt,
		passStartedAt,
		passExpiresAt,
		batchId: isFreeScenario ? null : `batch_${careerTrackSlug}_1`,
		batchJoinedAt: passStartedAt,
		onboarding: {
			careerTrackSelectedAt: enrolledAt,
			profileCompletedAt: enrolledAt,
			cvUploadedAt: enrolledAt,
		},
		intakeProfile: defaultIntake,
		intakeDraft: null,
		cv: null,
		xpTotal: 0,
		currentStreak: 0,
		longestStreak: 0,
		preMentorScore: 0,
		mentorScore: null,
		readinessScore: 0,
		mockInterviewUnlocked: false,
		verifiedJobsUnlocked: false,
		verifiedJobsEverUnlocked: false,
		achievementsCount: 0,
		activeReadinessPassportsCount: 0,
		completedProInterviewsInPass: 0,
	};

	const report = buildMockDiagnosticReportForPack(
		enrollment.id,
		careerTrackSlug,
		enrolledAt,
	);
	const sprintDays = isFreeScenario
		? []
		: buildBaselineSprintDays(enrollment, learnerId, now);

	const streak = computeEnrollmentStreak({
		enrollment,
		sprintDaysList: sprintDays,
		activeDayMinMinutes: scoringConfig.activeDayMinMinutes,
		asOfDate: now,
	});
	enrollment.currentStreak = streak.currentStreak;
	enrollment.longestStreak = streak.longestStreak;

	const baseRecord: LearnerRecord = {
		enrollment,
		report,
		sprintDays,
		activityRecords: [],
		missionAttempts: [],
		scoreLedger: [],
		reviewQueue: [],
		xpEvents: [],
		persistedAchievements: [],
		dailyScoreHistory: [],
		scoringConfigMode: scoringConfig.mode,
	};

	return hydratePhase4ScenarioState(baseRecord, scenario, now);
}

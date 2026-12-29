import type {
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";

export const weeklyHoursOptions: {
	value: WeeklyHours;
	label: string;
	hint: string;
}[] = [
	{ value: "under_5", label: "Under 5 hours", hint: "Light pace" },
	{ value: "5_10", label: "5–10 hours", hint: "Steady pace" },
	{ value: "10_15", label: "10–15 hours", hint: "Focused pace" },
	{ value: "15_plus", label: "15+ hours", hint: "Intensive pace" },
];

export const studyScheduleOptions: { value: StudySchedule; label: string }[] = [
	{ value: "weekday_mornings", label: "Weekday mornings" },
	{ value: "weekday_evenings", label: "Weekday evenings" },
	{ value: "weekends", label: "Weekends" },
	{ value: "flexible", label: "Flexible" },
];

export const preparationPreferenceOptions = [
	"Hands-on coding practice",
	"Concept explanations",
	"Short daily sessions",
	"Longer focused sessions",
	"Interview-style questions",
	"Written feedback",
];

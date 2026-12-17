import type {
	CurrentStatus,
	EducationLevel,
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";

export const educationLevelOptions: { value: EducationLevel; label: string }[] =
	[
		{ value: "secondary", label: "Secondary (SSC / O Level)" },
		{ value: "higher_secondary", label: "Higher Secondary (HSC / A Level)" },
		{ value: "diploma", label: "Diploma" },
		{ value: "bachelors", label: "Bachelor's degree" },
		{ value: "masters", label: "Master's degree" },
		{ value: "other", label: "Other" },
	];

export const currentStatusOptions: { value: CurrentStatus; label: string }[] = [
	{ value: "student", label: "Currently studying" },
	{ value: "recent_graduate", label: "Recent graduate" },
	{ value: "job_seeker", label: "Looking for my first tech role" },
	{ value: "employed_non_tech", label: "Working outside technology" },
	{ value: "employed_tech", label: "Working in a technology role" },
	{ value: "career_switcher", label: "Switching careers" },
];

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

export const generalSkillOptions = [
	"Git",
	"Command line",
	"Problem solving",
	"English communication",
	"Python",
	"Java",
	"C / C++",
];

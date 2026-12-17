import { z } from "zod";
import { diffCalendarDays, isValidCalendarDate } from "@/lib/dhaka-date";

const calendarDateField = z
	.string()
	.trim()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date (YYYY-MM-DD).")
	.refine(isValidCalendarDate, { message: "Select a valid calendar date." });

export const sprintScheduleFormSchema = z.object({
	preferredStudyDays: z
		.array(z.number().int().min(1).max(7))
		.min(1, "Select at least 1 preparation day per week.")
		.max(7, "Select at most 7 preparation days per week."),
	weeklyHours: z.enum(["under_5", "5_10", "10_15", "15_plus"]),
	preferredPace: z.enum(["relaxed", "standard", "intensive"]),
	preferredSchedule: z.enum([
		"weekday_mornings",
		"weekday_evenings",
		"weekends",
		"flexible",
	]),
	preparationPreferences: z.array(z.string()),
	goals: z
		.string()
		.trim()
		.max(1000, "Goals must be at most 1000 characters.")
		.optional(),
	applyToCurrentWeek: z.boolean(),
	applyToNextWeek: z.boolean(),
});

export type SprintScheduleFormValues = z.infer<typeof sprintScheduleFormSchema>;

export const declareSelfPauseFormSchema = z
	.object({
		dayType: z.enum(["rest", "exam_pause", "holiday_pause"]),
		startDate: calendarDateField,
		endDate: z
			.string()
			.trim()
			.optional()
			.refine((v) => !v || isValidCalendarDate(v), {
				message: "Select a valid end date.",
			}),
		note: z
			.string()
			.trim()
			.max(500, "Note must be at most 500 characters.")
			.optional(),
	})
	.superRefine((data, ctx) => {
		const end = data.endDate || data.startDate;
		if (!isValidCalendarDate(data.startDate) || !isValidCalendarDate(end)) {
			return;
		}
		const span = diffCalendarDays(data.startDate, end);
		if (span < 0) {
			ctx.addIssue({
				code: "custom",
				path: ["endDate"],
				message: "End date must be on or after start date.",
			});
		} else if (span > 30) {
			ctx.addIssue({
				code: "custom",
				path: ["endDate"],
				message:
					"Self-declared pauses cannot exceed 30 days. Use an extended pause request instead.",
			});
		}
	});

export type DeclareSelfPauseFormValues = z.infer<
	typeof declareSelfPauseFormSchema
>;

export const extendedPauseFormSchema = z
	.object({
		pauseCategory: z.enum([
			"medical",
			"exam",
			"family_emergency",
			"travel",
			"other",
		]),
		startDate: calendarDateField,
		endDate: calendarDateField,
		reason: z
			.string()
			.trim()
			.min(10, "Please provide a clear reason (at least 10 characters).")
			.max(1000, "Reason must be at most 1000 characters."),
	})
	.superRefine((data, ctx) => {
		if (
			!isValidCalendarDate(data.startDate) ||
			!isValidCalendarDate(data.endDate)
		) {
			return;
		}
		const span = diffCalendarDays(data.startDate, data.endDate);
		if (span < 0) {
			ctx.addIssue({
				code: "custom",
				path: ["endDate"],
				message: "End date must be on or after start date.",
			});
		} else if (span > 60) {
			ctx.addIssue({
				code: "custom",
				path: ["endDate"],
				message: "A single extended pause request cannot exceed 61 days.",
			});
		}
	});

export type ExtendedPauseFormValues = z.infer<typeof extendedPauseFormSchema>;

export const focusedStudyLogSchema = z.object({
	focusedMinutesDelta: z
		.number({ message: "Enter focused minutes." })
		.int("Enter whole minutes.")
		.min(5, "Log at least 5 minutes.")
		.max(240, "Log at most 240 minutes per session."),
	summary: z
		.string()
		.trim()
		.min(3, "Briefly note what you focused on (at least 3 characters).")
		.max(300, "Summary cannot exceed 300 characters."),
});

export type FocusedStudyLogValues = z.infer<typeof focusedStudyLogSchema>;

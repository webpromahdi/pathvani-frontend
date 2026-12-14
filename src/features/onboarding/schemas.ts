import { z } from "zod"

const required = (message: string) => z.string().min(1, message)
const optionalText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`).optional()

export const intakeProfileSchema = z.object({
  educationLevel: required("Select your highest education level."),
  institution: optionalText(120),
  fieldOfStudy: optionalText(120),
  currentStatus: required("Select your current status."),
  technicalSkills: z.array(z.string()),
  previousTraining: optionalText(600),
  experience: optionalText(1000),
  weeklyHours: required("Choose how much time you can prepare each week."),
  preferredSchedule: required("Select a preferred study schedule."),
  preparationPreferences: z.array(z.string()),
})

export type IntakeProfileValues = z.infer<typeof intakeProfileSchema>

export const preferencesSchema = intakeProfileSchema.pick({
  weeklyHours: true,
  preferredSchedule: true,
  preparationPreferences: true,
})

export type PreferencesValues = z.infer<typeof preferencesSchema>

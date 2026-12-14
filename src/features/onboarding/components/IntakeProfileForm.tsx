"use client"

import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import ToggleTagGroup from "@/components/shared/ToggleTagGroup"
import {
  currentStatusOptions,
  educationLevelOptions,
  preparationPreferenceOptions,
  studyScheduleOptions,
} from "@/data/mocks/onboarding-options"
import { intakeProfileSchema, type IntakeProfileValues } from "@/features/onboarding/schemas"
import FormSection from "./FormSection"
import OptionalLabel from "./OptionalLabel"
import WeeklyHoursField from "./WeeklyHoursField"

type IntakeProfileFormProps = {
  id: string
  defaultValues: Partial<IntakeProfileValues>
  skillOptions: string[]
  onSubmit: (values: IntakeProfileValues) => void
  /** Called with unvalidated values whenever the form changes. */
  onDraftChange?: (values: Partial<IntakeProfileValues>) => void
}

const emptyValues: IntakeProfileValues = {
  educationLevel: "",
  institution: "",
  fieldOfStudy: "",
  currentStatus: "",
  technicalSkills: [],
  previousTraining: "",
  experience: "",
  weeklyHours: "",
  preferredSchedule: "",
  preparationPreferences: [],
}

const labelClass = "text-sm font-medium text-foreground"

export default function IntakeProfileForm({ id, defaultValues, skillOptions, onSubmit, onDraftChange }: IntakeProfileFormProps) {
  const form = useForm<IntakeProfileValues>({
    resolver: zodResolver(intakeProfileSchema),
    defaultValues: { ...emptyValues, ...defaultValues },
  })
  const { errors } = form.formState

  useEffect(() => {
    if (!onDraftChange) return
    const subscription = form.watch((values) => onDraftChange(values as Partial<IntakeProfileValues>))
    return () => subscription.unsubscribe()
  }, [form, onDraftChange])

  const selectField = (
    name: "educationLevel" | "currentStatus" | "preferredSchedule",
    label: string,
    options: { value: string; label: string }[],
  ) => (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <Field data-invalid={errors[name] ? true : undefined} className="gap-2">
          <FieldLabel htmlFor={`${id}-${name}`} className={labelClass}>
            {label}
          </FieldLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger
              id={`${id}-${name}`}
              ref={field.ref}
              onBlur={field.onBlur}
              className="w-full"
              aria-invalid={errors[name] ? true : undefined}
            >
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value} className="text-sm">
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors[name] ? <FieldError className="text-[13px]">{errors[name]?.message}</FieldError> : null}
        </Field>
      )}
    />
  )

  const textField = (name: "institution" | "fieldOfStudy", label: string, placeholder: string) => (
    <Field data-invalid={errors[name] ? true : undefined} className="gap-2">
      <FieldLabel htmlFor={`${id}-${name}`} className={labelClass}>
        {label}
        <OptionalLabel />
      </FieldLabel>
      <Input id={`${id}-${name}`} placeholder={placeholder} {...form.register(name)} />
      {errors[name] ? <FieldError className="text-[13px]">{errors[name]?.message}</FieldError> : null}
    </Field>
  )

  const textareaField = (name: "previousTraining" | "experience", label: string, placeholder: string) => (
    <Field data-invalid={errors[name] ? true : undefined} className="gap-2">
      <FieldLabel htmlFor={`${id}-${name}`} className={labelClass}>
        {label}
        <OptionalLabel />
      </FieldLabel>
      <Textarea id={`${id}-${name}`} placeholder={placeholder} rows={3} {...form.register(name)} />
      {errors[name] ? <FieldError className="text-[13px]">{errors[name]?.message}</FieldError> : null}
    </Field>
  )

  return (
    <form id={id} noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-10">
      <FormSection title="Education" description="Helps us pitch explanations at the right level.">
        {selectField("educationLevel", "Highest education level", educationLevelOptions)}
        <div className="grid gap-5 sm:grid-cols-2">
          {textField("institution", "Institution", "e.g. your university or college")}
          {textField("fieldOfStudy", "Field of study", "e.g. Computer Science")}
        </div>
      </FormSection>

      <FormSection title="Current status">
        {selectField("currentStatus", "Which best describes you today?", currentStatusOptions)}
      </FormSection>

      <FormSection title="Skills and experience" description="Select anything you have used before. Your diagnostic will measure your actual level.">
        <Controller
          control={form.control}
          name="technicalSkills"
          render={({ field }) => (
            <div className="flex flex-col gap-2.5">
              <p className={labelClass}>
                Existing technical skills
                <OptionalLabel />
              </p>
              <ToggleTagGroup options={skillOptions} value={field.value} onChange={field.onChange} label="Existing technical skills" />
            </div>
          )}
        />
        {textareaField("previousTraining", "Previous training", "Courses, bootcamps or certifications you have completed")}
        {textareaField("experience", "Work or project experience", "Internships, freelance work or personal projects")}
      </FormSection>

      <FormSection title="Preparation" description="Used to plan your future weekly Sprints. You can change this later in Settings.">
        <Controller
          control={form.control}
          name="weeklyHours"
          render={({ field }) => (
            <Field data-invalid={errors.weeklyHours ? true : undefined} className="gap-2.5">
              <p className={labelClass} id={`${id}-hours-label`}>
                Available weekly preparation time
              </p>
              <WeeklyHoursField
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.weeklyHours)}
                describedBy={errors.weeklyHours ? `${id}-hours-error` : undefined}
              />
              {errors.weeklyHours ? (
                <FieldError id={`${id}-hours-error`} className="text-[13px]">
                  {errors.weeklyHours.message}
                </FieldError>
              ) : null}
            </Field>
          )}
        />
        {selectField("preferredSchedule", "Preferred study schedule", studyScheduleOptions)}
        <Controller
          control={form.control}
          name="preparationPreferences"
          render={({ field }) => (
            <div className="flex flex-col gap-2.5">
              <p className={labelClass}>
                Preparation preferences
                <OptionalLabel />
              </p>
              <ToggleTagGroup
                options={preparationPreferenceOptions}
                value={field.value}
                onChange={field.onChange}
                label="Preparation preferences"
              />
            </div>
          )}
        />
      </FormSection>
    </form>
  )
}

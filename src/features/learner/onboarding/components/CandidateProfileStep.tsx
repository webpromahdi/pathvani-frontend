"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
	ArrowRightIcon,
	CheckCircle2Icon,
	CheckIcon,
	Loader2Icon,
	XIcon,
} from "lucide-react";
import { type KeyboardEvent, useCallback, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type {
	Enrollment,
	IntakeProfile,
} from "@/api/contracts/learner/enrollment";
import { getErrorMessage, getFieldErrors } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
	type CandidateProfileValues,
	candidateProfileSchema,
} from "@/features/learner/onboarding/schemas";
import {
	useSaveIntakeDraft,
	useSaveIntakeProfile,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { cn } from "@/lib/utils";

type CandidateProfileStepProps = {
	enrollment: Enrollment;
	careerTrackTitle: string;
	onContinue: () => void;
};

function resolveInitialValues(enrollment: Enrollment): CandidateProfileValues {
	const source = enrollment.intakeProfile ?? enrollment.intakeDraft;
	const educationalBackground =
		source?.educationalBackground ??
		(source?.fieldOfStudy && source?.institution
			? `${source.fieldOfStudy}, ${source.institution}`
			: (source?.fieldOfStudy ?? source?.institution ?? ""));

	return {
		educationalBackground,
		technicalSkills: Array.isArray(source?.technicalSkills)
			? [...source.technicalSkills]
			: [],
		previousTraining: source?.previousTraining ?? "",
		experience: source?.experience ?? "",
	};
}

function appendUniqueSkills(existing: string[], rawInput: string): string[] {
	const parts = rawInput
		.split(",")
		.map((part) => part.trim())
		.filter(Boolean);
	if (parts.length === 0) return existing;

	const seen = new Set(existing.map((skill) => skill.toLowerCase()));
	const next = [...existing];
	for (const skill of parts) {
		const key = skill.toLowerCase();
		if (!seen.has(key) && next.length < 20) {
			seen.add(key);
			next.push(skill);
		}
	}
	return next;
}

/**
 * Step 02 of 03: Candidate Profile form with Zod validation,
 * interactive technical skill tags, and debounced draft autosaving.
 */
export default function CandidateProfileStep({
	enrollment,
	careerTrackTitle,
	onContinue,
}: CandidateProfileStepProps) {
	const saveDraft = useSaveIntakeDraft();
	const saveProfile = useSaveIntakeProfile();
	const [skillInput, setSkillInput] = useState("");
	const [hasSavedDraft, setHasSavedDraft] = useState(
		Boolean(enrollment.intakeProfile || enrollment.intakeDraft),
	);
	const skillInputRef = useRef<HTMLInputElement>(null);

	const { mutate: mutateDraft } = saveDraft;
	const enrollmentId = enrollment.id;
	const persistDraft = useCallback(
		(values: CandidateProfileValues) => {
			mutateDraft(
				{
					enrollmentId,
					draft: {
						educationalBackground: values.educationalBackground,
						fieldOfStudy: values.educationalBackground || undefined,
						technicalSkills: values.technicalSkills,
						previousTraining: values.previousTraining,
						experience: values.experience,
					},
				},
				{
					onSuccess: () => setHasSavedDraft(true),
				},
			);
		},
		[enrollmentId, mutateDraft],
	);

	const { debounced: queueDraft, cancel: cancelDraft } = useDebouncedCallback(
		persistDraft,
		600,
	);

	const form = useForm<CandidateProfileValues>({
		resolver: zodResolver(candidateProfileSchema),
		defaultValues: resolveInitialValues(enrollment),
	});

	const { errors } = form.formState;

	const scheduleDraft = (patch: Partial<CandidateProfileValues>) => {
		queueDraft({
			...form.getValues(),
			...patch,
		});
	};

	const commitSkillInput = (
		currentSkills: string[],
		onChange: (next: string[]) => void,
	) => {
		if (!skillInput.trim()) return;
		const next = appendUniqueSkills(currentSkills, skillInput);
		setSkillInput("");
		onChange(next);
		scheduleDraft({ technicalSkills: next });
	};

	const onValidSubmit = (value: CandidateProfileValues) => {
		cancelDraft();
		const committedSkills = appendUniqueSkills(
			value.technicalSkills,
			skillInput,
		);
		if (skillInput.trim().length > 0) {
			setSkillInput("");
			form.setValue("technicalSkills", committedSkills, {
				shouldValidate: true,
			});
		}

		const existing = enrollment.intakeProfile;
		const payload: IntakeProfile = {
			educationLevel: existing?.educationLevel ?? "bachelors",
			currentStatus: existing?.currentStatus ?? "recent_graduate",
			weeklyHours: existing?.weeklyHours ?? "10_15",
			preferredSchedule: existing?.preferredSchedule ?? "flexible",
			preparationPreferences: existing?.preparationPreferences ?? [],
			weeklyStudyDays: existing?.weeklyStudyDays,
			preferredStudyDays: existing?.preferredStudyDays,
			preferredPace: existing?.preferredPace,
			institution: existing?.institution,
			targetRole: existing?.targetRole ?? careerTrackTitle,
			goals: existing?.goals,
			educationalBackground: value.educationalBackground.trim(),
			fieldOfStudy: value.educationalBackground.trim(),
			technicalSkills: committedSkills,
			previousTraining: value.previousTraining.trim() || undefined,
			experience: value.experience.trim() || undefined,
		};

		saveProfile.mutate(
			{ enrollmentId: enrollment.id, profile: payload },
			{
				onSuccess: () => onContinue(),
				onError: (error) => {
					const fieldErrors = getFieldErrors(error);
					const allowedFields = [
						"educationalBackground",
						"technicalSkills",
						"previousTraining",
						"experience",
					] as const;
					for (const fieldName of allowedFields) {
						if (fieldErrors[fieldName]) {
							form.setError(fieldName, { message: fieldErrors[fieldName] });
						}
					}
					toast.error(getErrorMessage(error));
				},
			},
		);
	};

	return (
		<div className="flex flex-col gap-7">
			<div className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					Step 02 of 03
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.125rem]">
					Tell us about your experience
				</h1>
				<p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground sm:text-[15px]">
					<span>Career Track</span>
					<CheckCircle2Icon
						className="size-4.5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					<span className="font-bold text-foreground">{careerTrackTitle}</span>
				</p>
			</div>

			<form
				noValidate
				onSubmit={(event) => {
					if (skillInput.trim().length > 0) {
						const next = appendUniqueSkills(
							form.getValues("technicalSkills"),
							skillInput,
						);
						setSkillInput("");
						form.setValue("technicalSkills", next, { shouldValidate: true });
					}
					void form.handleSubmit(onValidSubmit)(event);
				}}
				className="flex flex-col gap-7"
			>
				<div className="grid gap-6 md:grid-cols-2">
					<Controller
						control={form.control}
						name="educationalBackground"
						render={({ field }) => {
							const error = errors.educationalBackground?.message;
							return (
								<Field
									data-invalid={error ? true : undefined}
									className="gap-2"
								>
									<FieldLabel
										htmlFor="profile-education"
										className="text-sm font-bold text-foreground"
									>
										Educational background
									</FieldLabel>
									<Input
										id="profile-education"
										name={field.name}
										ref={field.ref}
										placeholder="e.g. BSc in Computer Science"
										value={field.value}
										onBlur={field.onBlur}
										onChange={(event) => {
											const nextVal = event.target.value;
											field.onChange(nextVal);
											scheduleDraft({ educationalBackground: nextVal });
										}}
										aria-invalid={error ? true : undefined}
										aria-describedby={
											error ? "profile-education-error" : undefined
										}
										className="h-11 bg-background px-3.5 text-sm sm:text-[15px]"
									/>
									{error ? (
										<FieldError
											id="profile-education-error"
											className="text-[13px]"
										>
											{error}
										</FieldError>
									) : null}
								</Field>
							);
						}}
					/>

					<Controller
						control={form.control}
						name="technicalSkills"
						render={({ field }) => {
							const error = errors.technicalSkills?.message;
							const skills = field.value;

							const handleKeyDown = (
								event: KeyboardEvent<HTMLInputElement>,
							) => {
								if (event.key === "Enter" || event.key === ",") {
									event.preventDefault();
									commitSkillInput(skills, field.onChange);
								} else if (
									event.key === "Backspace" &&
									skillInput.length === 0 &&
									skills.length > 0
								) {
									const next = skills.slice(0, -1);
									field.onChange(next);
									scheduleDraft({ technicalSkills: next });
								}
							};

							const removeSkill = (skillToRemove: string) => {
								const next = skills.filter((item) => item !== skillToRemove);
								field.onChange(next);
								scheduleDraft({ technicalSkills: next });
							};

							return (
								<Field
									data-invalid={error ? true : undefined}
									className="gap-2"
								>
									<FieldLabel
										htmlFor="profile-skills-input"
										className="text-sm font-bold text-foreground"
									>
										Technical skills
									</FieldLabel>
									{/* biome-ignore lint/a11y/useKeyWithClickEvents: Clicking the tag container focuses the real keyboard-accessible text input inside. */}
									{/* biome-ignore lint/a11y/noStaticElementInteractions: Container delegates click focus to the inner input element. */}
									<div
										onClick={() => skillInputRef.current?.focus()}
										className={cn(
											"flex min-h-11 w-full flex-wrap items-center gap-1.5 border bg-background px-2.5 py-1.5 transition-colors focus-within:border-primary focus-within:ring-1 focus-within:ring-ring",
											error ? "border-destructive" : "border-input",
										)}
									>
										{skills.map((skill) => (
											<span
												key={skill}
												className="inline-flex items-center gap-1.5 bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
											>
												<span>{skill}</span>
												<button
													type="button"
													onClick={(event) => {
														event.stopPropagation();
														removeSkill(skill);
													}}
													aria-label={`Remove ${skill}`}
													className="text-muted-foreground transition-colors hover:text-foreground"
												>
													<XIcon className="size-3" aria-hidden="true" />
												</button>
											</span>
										))}
										<input
											ref={skillInputRef}
											id="profile-skills-input"
											type="text"
											value={skillInput}
											onChange={(event) => setSkillInput(event.target.value)}
											onKeyDown={handleKeyDown}
											onBlur={() => {
												commitSkillInput(skills, field.onChange);
												field.onBlur();
											}}
											placeholder={
												skills.length === 0
													? "Type a skill and press Enter"
													: "Add skill…"
											}
											aria-invalid={error ? true : undefined}
											aria-describedby={
												error ? "profile-skills-error" : "profile-skills-hint"
											}
											className="min-w-28 flex-1 bg-transparent py-1 pl-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
										/>
									</div>
									<p id="profile-skills-hint" className="sr-only">
										Type a technical skill and press Enter or comma to add it.
									</p>
									{error ? (
										<FieldError
											id="profile-skills-error"
											className="text-[13px]"
										>
											{error}
										</FieldError>
									) : null}
								</Field>
							);
						}}
					/>

					<Controller
						control={form.control}
						name="previousTraining"
						render={({ field }) => {
							const error = errors.previousTraining?.message;
							return (
								<Field
									data-invalid={error ? true : undefined}
									className="gap-2"
								>
									<FieldLabel
										htmlFor="profile-training"
										className="text-sm font-bold text-foreground"
									>
										Previous training
									</FieldLabel>
									<Textarea
										id="profile-training"
										name={field.name}
										ref={field.ref}
										rows={4}
										placeholder="Courses, bootcamps, workshops, or certifications"
										value={field.value}
										onBlur={field.onBlur}
										onChange={(event) => {
											const nextVal = event.target.value;
											field.onChange(nextVal);
											scheduleDraft({ previousTraining: nextVal });
										}}
										aria-invalid={error ? true : undefined}
										aria-describedby={
											error ? "profile-training-error" : undefined
										}
										className="min-h-28 bg-background px-3.5 py-3 text-sm sm:text-[15px]"
									/>
									{error ? (
										<FieldError
											id="profile-training-error"
											className="text-[13px]"
										>
											{error}
										</FieldError>
									) : null}
								</Field>
							);
						}}
					/>

					<Controller
						control={form.control}
						name="experience"
						render={({ field }) => {
							const error = errors.experience?.message;
							return (
								<Field
									data-invalid={error ? true : undefined}
									className="gap-2"
								>
									<FieldLabel
										htmlFor="profile-experience"
										className="text-sm font-bold text-foreground"
									>
										Work or project experience
									</FieldLabel>
									<Textarea
										id="profile-experience"
										name={field.name}
										ref={field.ref}
										rows={4}
										placeholder="Projects, internships, or relevant work you have completed"
										value={field.value}
										onBlur={field.onBlur}
										onChange={(event) => {
											const nextVal = event.target.value;
											field.onChange(nextVal);
											scheduleDraft({ experience: nextVal });
										}}
										aria-invalid={error ? true : undefined}
										aria-describedby={
											error ? "profile-experience-error" : undefined
										}
										className="min-h-28 bg-background px-3.5 py-3 text-sm sm:text-[15px]"
									/>
									{error ? (
										<FieldError
											id="profile-experience-error"
											className="text-[13px]"
										>
											{error}
										</FieldError>
									) : null}
								</Field>
							);
						}}
					/>
				</div>

				<div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
					<p
						role="status"
						aria-live="polite"
						className="inline-flex min-h-5 items-center gap-2 text-sm text-muted-foreground"
					>
						{saveDraft.isPending ? (
							<>
								<Loader2Icon
									className="size-4 animate-spin text-primary"
									aria-hidden="true"
								/>
								<span>Saving draft…</span>
							</>
						) : hasSavedDraft ? (
							<>
								<CheckIcon className="size-4 text-primary" aria-hidden="true" />
								<span>Draft saved</span>
							</>
						) : null}
					</p>

					<Button
						type="submit"
						size="xl"
						disabled={saveProfile.isPending}
						className="w-full sm:w-auto sm:px-7"
					>
						{saveProfile.isPending ? "Saving…" : "Continue to CV upload"}
						<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
					</Button>
				</div>
			</form>
		</div>
	);
}

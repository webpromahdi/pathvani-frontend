"use client";

import {
	AlertCircleIcon,
	CheckCircle2Icon,
	CircleAlertIcon,
	FileTextIcon,
	InfoIcon,
	Loader2Icon,
	UploadIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { cvUploadConfig } from "@/config/learner";
import { buildCvOverviewPresentation } from "@/features/learner/diagnose/lib/results-presentation";
import type { UnifiedDiagnosticResultsViewModel } from "@/features/learner/diagnose/lib/unified-results";
import { useUploadCv } from "@/features/learner/shared/hooks/use-learner-mutations";
import { validateCvFile } from "@/lib/cv-validation";
import { cn } from "@/lib/utils";

interface CvOverviewSheetContentProps {
	viewModel: UnifiedDiagnosticResultsViewModel;
	onClose: () => void;
}

export default function CvOverviewSheetContent({
	viewModel,
	onClose,
}: CvOverviewSheetContentProps) {
	const fileInputRef = useRef<HTMLInputElement>(null);
	const uploadCv = useUploadCv();
	const [replaceError, setReplaceError] = useState<string | null>(null);

	const presentation = buildCvOverviewPresentation(viewModel);

	const ProcessingIcon =
		presentation.processingTone === "good"
			? CheckCircle2Icon
			: presentation.processingTone === "warn"
				? AlertCircleIcon
				: InfoIcon;

	const skillRows = [
		{
			key: "relevant",
			label: "Relevant skills",
			skills: presentation.skillCategories.relevant,
		},
		{
			key: "transferable",
			label: "Transferable skills",
			skills: presentation.skillCategories.transferable,
		},
		{
			key: "other",
			label: "Other skills",
			skills: presentation.skillCategories.other,
		},
	].filter((row) => row.skills.length > 0);

	const handlePickFile = () => {
		if (uploadCv.isPending) return;
		setReplaceError(null);
		fileInputRef.current?.click();
	};

	const handleFileSelected = (files: FileList | null) => {
		const file = files?.[0];
		if (!file || uploadCv.isPending) return;

		const validationError = validateCvFile(file);
		if (validationError) {
			setReplaceError(validationError);
			toast.error(validationError);
			return;
		}

		setReplaceError(null);
		uploadCv.mutate(
			{ enrollmentId: viewModel.enrollmentId, file },
			{
				onSuccess: (result) => {
					const status = result.cvComparison?.overview?.documentStatus;
					if (status === "parsing_failed" || !result.extractedPlainTextCached) {
						toast.warning(
							"CV uploaded, but readable text couldn't be extracted. Try a text-based PDF or DOCX.",
							{ duration: 6000 },
						);
					} else if (status === "incorrect_document") {
						toast.warning(
							"File uploaded, but it wasn't recognized as a CV or resume.",
							{ duration: 6000 },
						);
					} else if (status === "insufficient_info") {
						toast.success(
							"CV replaced, though only limited details could be read.",
							{ duration: 5000 },
						);
					} else {
						toast.success(
							result.replacedPreviousCv
								? "CV replaced and overview refreshed."
								: "CV uploaded and overview updated.",
						);
					}
				},
				onError: (err) => {
					const message = getErrorMessage(err);
					setReplaceError(message);
					toast.error(message);
				},
			},
		);
	};

	return (
		<>
			<div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
				<div className="space-y-6">
					{/* File summary card */}
					{presentation.fileName ? (
						<div className="flex items-start gap-3.5 border border-border bg-surface px-4 py-3.5">
							<FileTextIcon
								className="mt-0.5 size-6 shrink-0 text-primary"
								aria-hidden="true"
							/>
							<div className="min-w-0 flex-1">
								<p
									title={presentation.fileName}
									className="truncate text-sm font-bold text-foreground"
								>
									{presentation.fileName}
								</p>
								<div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
									<span
										className={cn(
											"inline-flex items-center gap-1.5 font-medium",
											presentation.processingTone === "good" && "text-success",
											presentation.processingTone === "warn" && "text-warning",
											presentation.processingTone === "neutral" &&
												"text-muted-foreground",
										)}
									>
										<ProcessingIcon
											className="size-3.5 shrink-0"
											aria-hidden="true"
										/>
										<span>{presentation.processingLabel}</span>
									</span>

									{presentation.expiryLabel ? (
										<>
											<span
												aria-hidden="true"
												className="text-muted-foreground/60"
											>
												•
											</span>
											<span className="text-muted-foreground">
												{presentation.expiryLabel}
											</span>
										</>
									) : null}
								</div>
							</div>
						</div>
					) : (
						<div className="flex items-start gap-3.5 border border-border bg-surface px-4 py-3.5">
							<FileTextIcon
								className="mt-0.5 size-6 shrink-0 text-muted-foreground"
								aria-hidden="true"
							/>
							<div className="min-w-0 flex-1">
								<p className="text-sm font-bold text-foreground">
									No CV on file
								</p>
								<p className="mt-1 text-xs/relaxed text-muted-foreground">
									{presentation.alignmentExplanation}
								</p>
							</div>
						</div>
					)}

					{/* Career Track Alignment */}
					{presentation.showAlignmentSection ? (
						<section aria-labelledby="cv-alignment-heading">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<h3
									id="cv-alignment-heading"
									className="text-[15.5px] font-bold tracking-[-0.02em] text-foreground"
								>
									Career Track Alignment
								</h3>
								<span
									className={cn(
										"inline-flex shrink-0 items-center gap-1.5 text-xs font-medium",
										presentation.alignmentIndicator.textClassName,
									)}
								>
									<span
										aria-hidden="true"
										className={cn(
											"size-2 shrink-0 rounded-full",
											presentation.alignmentIndicator.dotClassName,
										)}
									/>
									<span>{presentation.alignmentIndicator.label}</span>
								</span>
							</div>

							<dl className="mt-3.5 space-y-2.5 text-sm">
								{presentation.professionalBackground ? (
									<div className="flex items-baseline justify-between gap-4">
										<dt className="shrink-0 text-muted-foreground">
											CV background
										</dt>
										<dd className="text-right font-bold text-foreground">
											{presentation.professionalBackground}
										</dd>
									</div>
								) : null}

								<div className="flex items-baseline justify-between gap-4">
									<dt className="shrink-0 text-muted-foreground">
										Target track
									</dt>
									<dd className="text-right font-bold text-foreground">
										{presentation.targetTrackName}
									</dd>
								</div>
							</dl>

							<div className="mt-4 border-l-2 border-primary pl-3.5 text-[13.5px]/relaxed text-foreground/90">
								<p>{presentation.alignmentExplanation}</p>
							</div>
						</section>
					) : null}

					{/* Skills from your CV */}
					{presentation.totalSkillsCount > 0 && skillRows.length > 0 ? (
						<section aria-labelledby="cv-skills-heading">
							<div className="flex items-baseline justify-between gap-3">
								<h3
									id="cv-skills-heading"
									className="text-[15.5px] font-bold tracking-[-0.02em] text-foreground"
								>
									Skills from your CV
								</h3>
								<span className="text-xs font-medium text-muted-foreground tabular-nums">
									{presentation.totalSkillsCount}{" "}
									{presentation.totalSkillsCount === 1 ? "skill" : "skills"}
								</span>
							</div>

							<dl className="mt-3.5 space-y-2.5 text-sm">
								{skillRows.map((row) => (
									<div
										key={row.key}
										className="grid grid-cols-1 gap-0.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-3"
									>
										<dt className="text-muted-foreground">{row.label}</dt>
										<dd className="leading-relaxed text-foreground">
											{row.skills.join(", ")}
										</dd>
									</div>
								))}
							</dl>
						</section>
					) : null}

					{/* Skills to explore */}
					{presentation.skillsToExplore.length > 0 ? (
						<section aria-labelledby="cv-explore-heading">
							<h3
								id="cv-explore-heading"
								className="text-[15.5px] font-bold tracking-[-0.02em] text-foreground"
							>
								Skills to explore
							</h3>
							<p className="mt-2 text-sm/relaxed text-foreground">
								{presentation.skillsToExplore.join(", ")}
							</p>
							<p className="mt-1.5 text-xs/relaxed text-muted-foreground">
								{presentation.skillsToExploreNote}
							</p>
						</section>
					) : null}

					{/* Expandable sections */}
					<div className="border-t border-border">
						<Accordion type="multiple" className="divide-y divide-border">
							{presentation.extractedGroups.length > 0 &&
							presentation.extractedAccordionTitle ? (
								<AccordionItem
									value="extracted-details"
									className="border-border"
								>
									<AccordionTrigger className="py-4 text-[15px] font-bold tracking-[-0.02em] text-foreground hover:text-primary hover:no-underline">
										{presentation.extractedAccordionTitle}
									</AccordionTrigger>
									<AccordionContent className="space-y-4 pb-4">
										{presentation.extractedGroups.map((group) => (
											<div key={group.id}>
												<h4 className="text-xs font-semibold tracking-wide text-foreground uppercase">
													{group.label}
												</h4>
												<ul className="mt-2 space-y-1.5 border-l border-border pl-3 text-xs/relaxed text-muted-foreground">
													{group.items.map((item) => (
														<li key={`${group.id}-${item}`}>{item}</li>
													))}
												</ul>
											</div>
										))}
									</AccordionContent>
								</AccordionItem>
							) : null}

							<AccordionItem value="how-we-use-cv" className="border-border">
								<AccordionTrigger className="py-4 text-[15px] font-bold tracking-[-0.02em] text-foreground hover:text-primary hover:no-underline">
									How we use your CV
								</AccordionTrigger>
								<AccordionContent className="space-y-2.5 pb-4 text-xs/relaxed text-muted-foreground">
									<p>
										Your CV gives you a quick view of how your background
										relates to {presentation.targetTrackName}. Skills listed on
										or missing from your CV never determine your skill levels or
										change your Skill Test scores.
									</p>
									<p>
										Uploaded CVs are stored temporarily and expire automatically
										for your privacy. Raw CV text is never stored permanently in
										our database.
									</p>
									<p>
										Replacing your CV refreshes these CV insights without
										changing your submitted Skill Test results, assessment
										entitlement, or selected Career Track.
									</p>
								</AccordionContent>
							</AccordionItem>
						</Accordion>
					</div>
				</div>
			</div>

			{/* Sticky footer */}
			<div className="shrink-0 border-t border-border bg-popover px-5 py-4 sm:px-7">
				<input
					ref={fileInputRef}
					type="file"
					accept={[
						...cvUploadConfig.acceptedExtensions,
						...cvUploadConfig.acceptedMimeTypes,
					].join(",")}
					className="sr-only"
					tabIndex={-1}
					aria-hidden="true"
					onChange={(event) => {
						handleFileSelected(event.target.files);
						event.target.value = "";
					}}
				/>

				{replaceError ? (
					<div
						role="alert"
						className="mb-3 flex items-start gap-2 border border-destructive/35 bg-destructive/5 px-3 py-2 text-xs/relaxed text-destructive"
					>
						<CircleAlertIcon
							className="mt-0.5 size-3.5 shrink-0"
							aria-hidden="true"
						/>
						<span>{replaceError}</span>
					</div>
				) : null}

				{uploadCv.isPending ? (
					<div
						role="status"
						aria-live="polite"
						className="mb-3 flex items-center gap-2 border border-border bg-surface px-3 py-2 text-xs text-muted-foreground"
					>
						<Loader2Icon
							className="size-3.5 shrink-0 animate-spin text-primary"
							aria-hidden="true"
						/>
						<span>Uploading and analyzing your CV…</span>
					</div>
				) : null}

				<p className="text-xs text-muted-foreground">
					Replacing your CV won&apos;t change your test results.
				</p>

				<div className="mt-3 grid grid-cols-2 gap-3">
					<Button
						type="button"
						variant="outline"
						size="lg"
						disabled={uploadCv.isPending}
						onClick={handlePickFile}
						className="w-full"
					>
						{uploadCv.isPending ? (
							<Loader2Icon
								data-icon="inline-start"
								className="animate-spin"
								aria-hidden="true"
							/>
						) : (
							<UploadIcon data-icon="inline-start" aria-hidden="true" />
						)}
						{uploadCv.isPending
							? "Updating…"
							: presentation.hasCvAttached
								? "Replace CV"
								: "Upload CV"}
					</Button>

					<Button type="button" size="lg" onClick={onClose} className="w-full">
						Done
					</Button>
				</div>
			</div>
		</>
	);
}

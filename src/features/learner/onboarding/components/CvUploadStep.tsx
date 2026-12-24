"use client";

import {
	AlertTriangleIcon,
	ArrowLeftIcon,
	ArrowRightIcon,
	CheckIcon,
	CircleAlertIcon,
	FileTextIcon,
	FileUpIcon,
	InfoIcon,
	Loader2Icon,
	Trash2Icon,
} from "lucide-react";
import { type DragEvent, useRef, useState } from "react";
import { toast } from "sonner";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { cvUploadConfig } from "@/config/learner";
import {
	useRemoveCv,
	useUploadCv,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import { useEnrollmentCv } from "@/features/learner/shared/hooks/use-learner-queries";
import {
	formatFileSize,
	getCvExtractionFeedbackMessage,
	validateCvFile,
} from "@/lib/cv-validation";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";
import { cn } from "@/lib/utils";

type CvUploadStepProps = {
	enrollment: Enrollment;
	careerTrackTitle: string;
	cvExpired?: boolean;
	onBack: () => void;
	onComplete: () => void;
};

/**
 * Step 03 of 03: Real multipart CV upload with drag-and-drop, file browsing,
 * PDF/DOCX validation, live server metadata, expired-CV re-upload prompts,
 * removal, and replacement.
 */
export default function CvUploadStep({
	enrollment,
	careerTrackTitle,
	cvExpired = false,
	onBack,
	onComplete,
}: CvUploadStepProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const cvQuery = useEnrollmentCv(enrollment.id);
	const upload = useUploadCv();
	const remove = useRemoveCv();

	const [dragging, setDragging] = useState(false);
	const [stagedFile, setStagedFile] = useState<File | null>(null);
	const [error, setError] = useState<string | null>(null);

	const uploading = upload.isPending;

	const serverCv = cvQuery.data?.cv ?? enrollment.cv ?? null;
	const isServerCvExpired = Boolean(
		!stagedFile &&
			serverCv &&
			(cvQuery.data?.cv?.isExpired ??
				cvExpired ??
				enrollment.cv?.isExpired ??
				false),
	);
	const extractionState = !stagedFile
		? cvQuery.data?.extractedPlainTextCached !== undefined
			? cvQuery.data.extractedPlainTextCached
			: serverCv?.extractionStatus === "extracted"
				? true
				: serverCv?.extractionStatus === "unavailable"
					? false
					: undefined
		: undefined;
	const extractionFeedback = !isServerCvExpired
		? getCvExtractionFeedbackMessage(extractionState)
		: null;
	const expiryLabel =
		!stagedFile && serverCv?.expiresAt && !isServerCvExpired
			? formatIsoTimestampInDhaka(serverCv.expiresAt)
			: null;

	const activePreview = stagedFile
		? {
				fileName: stagedFile.name,
				fileSize: stagedFile.size,
				isStaged: true,
				isExpired: false,
			}
		: serverCv
			? {
					fileName: serverCv.fileName,
					fileSize: serverCv.fileSize ?? 0,
					isStaged: false,
					isExpired: isServerCvExpired,
				}
			: null;

	const handleFiles = (files: FileList | null) => {
		const file = files?.[0];
		if (!file) return;
		const validationError = validateCvFile(file);
		if (validationError) {
			setError(validationError);
			return;
		}
		setError(null);
		setStagedFile(file);
	};

	const browse = () => {
		if (!uploading) inputRef.current?.click();
	};

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		setDragging(false);
		if (!uploading) handleFiles(event.dataTransfer.files);
	};

	const handleRemove = () => {
		setError(null);
		if (stagedFile) {
			setStagedFile(null);
			return;
		}
		if (serverCv) {
			remove.mutate(enrollment.id, {
				onSuccess: () => toast.success("CV removed."),
				onError: (err) => setError(getErrorMessage(err)),
			});
		}
	};

	const runUpload = (fileToUpload: File) => {
		setError(null);
		upload.mutate(
			{ enrollmentId: enrollment.id, file: fileToUpload },
			{
				onSuccess: (result) => {
					setStagedFile(null);
					const feedbackMessage = getCvExtractionFeedbackMessage(
						result.extractedPlainTextCached,
					);
					if (result.extractedPlainTextCached === false && feedbackMessage) {
						toast.success(feedbackMessage, { duration: 7000 });
					} else {
						toast.success(
							feedbackMessage ??
								(result.replacedPreviousCv ? "CV replaced." : "CV uploaded."),
							{ duration: 5000 },
						);
					}
					onComplete();
				},
				onError: (err) => {
					setError(getErrorMessage(err));
				},
			},
		);
	};

	const handleUploadAndContinue = () => {
		if (uploading) return;
		if (stagedFile) {
			runUpload(stagedFile);
			return;
		}
		if (serverCv && !isServerCvExpired) {
			onComplete();
		}
	};

	const canContinue = Boolean(
		!uploading && (stagedFile || (serverCv && !isServerCvExpired)),
	);

	return (
		<div className="flex flex-col gap-7">
			<div className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					Step 03 of 03
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.125rem]">
					Upload your CV
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
					Add your CV or resume for your {careerTrackTitle} assessment.
				</p>
			</div>

			{isServerCvExpired ? (
				<div
					role="alert"
					className="flex items-start gap-3 border border-warning/45 bg-warning/10 px-4 py-3.5 text-sm/relaxed text-foreground"
				>
					<AlertTriangleIcon
						className="mt-0.5 size-4.5 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<div>
						<p className="font-semibold">Your previous CV has expired</p>
						<p className="mt-0.5 text-xs/relaxed text-muted-foreground">
							Temporary diagnostic CVs expire automatically. Upload a new PDF or
							DOCX file before starting your Skill Test.
						</p>
					</div>
				</div>
			) : null}

			<div className="flex flex-col gap-5">
				{/* biome-ignore lint/a11y/noStaticElementInteractions: Drag-and-drop area complements the keyboard-accessible browse files button inside. */}
				<div
					onDragOver={(event) => {
						event.preventDefault();
						if (!uploading) setDragging(true);
					}}
					onDragLeave={() => setDragging(false)}
					onDrop={handleDrop}
					className={cn(
						"flex flex-col items-center justify-center gap-3 border border-dashed px-6 py-14 text-center transition-colors",
						dragging
							? "border-primary bg-secondary"
							: "border-primary/45 bg-secondary/45",
						error && !uploading && "border-destructive/60",
					)}
				>
					<FileUpIcon
						className="size-10 stroke-[1.5] text-primary"
						aria-hidden="true"
					/>
					<p className="text-base font-bold text-foreground sm:text-lg">
						Drop your CV here or{" "}
						<button
							type="button"
							onClick={browse}
							disabled={uploading}
							className="text-primary underline decoration-primary/70 underline-offset-4 transition-colors hover:text-primary/80 disabled:pointer-events-none disabled:opacity-50"
						>
							browse files
						</button>
					</p>
					<p className="text-sm text-muted-foreground">
						PDF or DOCX · up to {cvUploadConfig.maxSizeMb} MB
					</p>
				</div>

				<input
					ref={inputRef}
					type="file"
					accept={[
						...cvUploadConfig.acceptedExtensions,
						...cvUploadConfig.acceptedMimeTypes,
					].join(",")}
					className="sr-only"
					tabIndex={-1}
					aria-hidden="true"
					onChange={(event) => {
						handleFiles(event.target.files);
						event.target.value = "";
					}}
				/>

				{activePreview ? (
					<div
						className={cn(
							"flex items-center justify-between gap-4 border bg-background px-4 py-3.5 sm:px-5",
							activePreview.isExpired ? "border-warning/60" : "border-input",
						)}
					>
						<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-2">
							<div className="flex min-w-0 items-center gap-2.5">
								<FileTextIcon
									className="size-5 shrink-0 text-primary"
									aria-hidden="true"
								/>
								<span className="truncate text-sm font-semibold text-foreground">
									{activePreview.fileName}
								</span>
							</div>
							<span
								aria-hidden="true"
								className="hidden h-5 w-px shrink-0 bg-border sm:block"
							/>
							{uploading ? (
								<div
									role="status"
									aria-live="polite"
									className="inline-flex items-center gap-2 text-sm text-muted-foreground"
								>
									<Loader2Icon
										className="size-4 shrink-0 animate-spin text-primary"
										aria-hidden="true"
									/>
									<span>Uploading CV…</span>
								</div>
							) : activePreview.isExpired ? (
								<span className="inline-flex items-center gap-1.5 text-sm font-medium text-warning">
									<AlertTriangleIcon
										className="size-4 shrink-0"
										aria-hidden="true"
									/>
									<span>Expired · Re-upload required</span>
								</span>
							) : (
								<span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
									<CheckIcon
										className="size-4 shrink-0 text-success"
										aria-hidden="true"
									/>
									<span>
										{activePreview.isStaged
											? "Ready to upload"
											: extractionState === true
												? "Uploaded · Text extracted"
												: extractionState === false
													? "Uploaded · Text unavailable"
													: "Uploaded"}
									</span>
									{activePreview.fileSize > 0 ? (
										<span className="hidden font-mono text-xs sm:inline">
											· {formatFileSize(activePreview.fileSize)}
										</span>
									) : null}
									{expiryLabel ? (
										<span className="hidden font-mono text-xs md:inline">
											· Retained until {expiryLabel}
										</span>
									) : null}
								</span>
							)}
						</div>

						<button
							type="button"
							onClick={handleRemove}
							disabled={uploading || remove.isPending}
							aria-label={`Remove ${activePreview.fileName}`}
							className="flex size-8 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-destructive disabled:pointer-events-none disabled:opacity-40"
						>
							{remove.isPending ? (
								<Loader2Icon
									className="size-4 animate-spin"
									aria-hidden="true"
								/>
							) : (
								<Trash2Icon className="size-4" aria-hidden="true" />
							)}
						</button>
					</div>
				) : null}

				{extractionFeedback && !uploading ? (
					<div
						role="status"
						aria-live="polite"
						className={cn(
							"flex items-start gap-2.5 border px-4 py-3 text-xs/relaxed sm:text-[13px]",
							extractionState === false
								? "border-warning/40 bg-warning/10 text-foreground"
								: "border-border bg-surface text-foreground",
						)}
					>
						<InfoIcon
							className={cn(
								"mt-0.5 size-4 shrink-0",
								extractionState === false ? "text-warning" : "text-primary",
							)}
							aria-hidden="true"
						/>
						<div className="flex flex-col gap-0.5">
							<p>{extractionFeedback}</p>
							{expiryLabel ? (
								<p className="text-xs text-muted-foreground">
									Stored temporarily until {expiryLabel}.
								</p>
							) : null}
						</div>
					</div>
				) : expiryLabel && !uploading ? (
					<p className="flex items-center gap-2 text-xs text-muted-foreground">
						<InfoIcon className="size-3.5 shrink-0" aria-hidden="true" />
						<span>Temporary CV retained until {expiryLabel}.</span>
					</p>
				) : null}

				{error && !uploading ? (
					<div
						role="alert"
						className="flex flex-wrap items-center justify-between gap-3 border border-destructive/30 bg-destructive/5 px-4 py-3 text-[13px] text-destructive"
					>
						<p className="flex items-start gap-2">
							<CircleAlertIcon
								className="mt-0.5 size-4 shrink-0"
								aria-hidden="true"
							/>
							<span>{error}</span>
						</p>
						{stagedFile ? (
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => runUpload(stagedFile)}
							>
								Try again
							</Button>
						) : null}
					</div>
				) : null}
			</div>

			<div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
				<Button
					type="button"
					variant="outline"
					size="xl"
					disabled={uploading}
					onClick={onBack}
					className="w-full sm:w-auto sm:px-6"
				>
					<ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
					Back to Profile
				</Button>
				<Button
					type="button"
					size="xl"
					disabled={!canContinue}
					onClick={handleUploadAndContinue}
					className="w-full sm:w-auto sm:px-7"
				>
					{uploading
						? "Uploading…"
						: stagedFile
							? "Upload & continue"
							: "Continue"}
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</div>
	);
}

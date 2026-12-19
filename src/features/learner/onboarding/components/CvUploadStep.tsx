"use client";

import {
	ArrowLeftIcon,
	ArrowRightIcon,
	CheckIcon,
	CircleAlertIcon,
	FileTextIcon,
	FileUpIcon,
	Loader2Icon,
	Trash2Icon,
} from "lucide-react";
import { type DragEvent, useRef, useState } from "react";
import { toast } from "sonner";
import type { Enrollment } from "@/api/contracts/learner/enrollment";
import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cvUploadConfig } from "@/config/learner";
import { useSimulatedUpload } from "@/features/learner/onboarding/hooks/use-simulated-upload";
import {
	useRemoveCv,
	useUploadCv,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import {
	type CvUploadInput,
	formatFileSize,
	validateCvFile,
} from "@/lib/cv-validation";
import { cn } from "@/lib/utils";

type CvUploadStepProps = {
	enrollment: Enrollment;
	careerTrackTitle: string;
	onBack: () => void;
	onComplete: () => void;
};

/**
 * Step 03 of 03: CV upload with drag-and-drop, file browsing, PDF/DOCX validation,
 * file preview, removal, replacement, and simulated upload progress.
 */
export default function CvUploadStep({
	enrollment,
	careerTrackTitle,
	onBack,
	onComplete,
}: CvUploadStepProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const upload = useUploadCv();
	const remove = useRemoveCv();
	const simulated = useSimulatedUpload();

	const [dragging, setDragging] = useState(false);
	const [stagedFile, setStagedFile] = useState<CvUploadInput | null>(null);
	const [error, setError] = useState<string | null>(null);

	const uploading = simulated.progress !== null || upload.isPending;
	const progressValue = simulated.progress ?? (upload.isPending ? 100 : null);

	const activePreview = stagedFile
		? {
				fileName: stagedFile.fileName,
				fileSize: stagedFile.fileSize,
				isStaged: true,
			}
		: enrollment.cv
			? {
					fileName: enrollment.cv.fileName,
					fileSize: enrollment.cv.fileSize,
					isStaged: false,
				}
			: null;

	const handleFiles = (files: FileList | null) => {
		const file = files?.[0];
		if (!file) return;
		const candidate: CvUploadInput = {
			fileName: file.name,
			fileSize: file.size,
			mimeType: file.type,
		};
		const validationError = validateCvFile(candidate);
		if (validationError) {
			setError(validationError);
			return;
		}
		setError(null);
		setStagedFile(candidate);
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
		if (enrollment.cv) {
			remove.mutate(undefined, {
				onSuccess: () => toast.success("CV removed."),
				onError: (err) => setError(getErrorMessage(err)),
			});
		}
	};

	const runUpload = async (fileToUpload: CvUploadInput) => {
		setError(null);
		await simulated.start();
		upload.mutate(fileToUpload, {
			onSuccess: () => {
				simulated.reset();
				setStagedFile(null);
				toast.success("CV uploaded.");
				onComplete();
			},
			onError: (err) => {
				simulated.reset();
				setError(getErrorMessage(err));
			},
		});
	};

	const handleUploadAndContinue = () => {
		if (uploading) return;
		if (stagedFile) {
			void runUpload(stagedFile);
			return;
		}
		if (enrollment.cv) {
			onComplete();
		}
	};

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
						PDF or DOCX
						<span className="sr-only">
							, up to {cvUploadConfig.maxSizeMb} MB
						</span>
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
					<div className="flex items-center justify-between gap-4 border border-input bg-background px-4 py-3.5 sm:px-5">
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
							{uploading && progressValue !== null ? (
								<div
									role="status"
									aria-live="polite"
									className="flex flex-1 items-center gap-3 sm:max-w-xs"
								>
									<Progress
										value={progressValue}
										aria-label="CV upload progress"
										className="h-1.5 flex-1"
									/>
									<span className="shrink-0 font-mono text-xs text-muted-foreground">
										{Math.round(progressValue)}%
									</span>
								</div>
							) : (
								<span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
									<CheckIcon
										className="size-4 shrink-0 text-success"
										aria-hidden="true"
									/>
									<span>
										{activePreview.isStaged ? "Ready to upload" : "Uploaded"}
									</span>
									<span className="hidden font-mono text-xs sm:inline">
										· {formatFileSize(activePreview.fileSize)}
									</span>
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
								onClick={() => void runUpload(stagedFile)}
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
					disabled={!activePreview || uploading}
					onClick={handleUploadAndContinue}
					className="w-full sm:w-auto sm:px-7"
				>
					{uploading ? "Uploading…" : "Upload & continue"}
					<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
				</Button>
			</div>
		</div>
	);
}

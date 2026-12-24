import { cvUploadConfig } from "@/config/learner";

export interface CvUploadInput {
	fileName: string;
	fileSize: number;
	mimeType: string;
}

function normalizeCvCandidate(input: CvUploadInput | File): CvUploadInput {
	if (typeof File !== "undefined" && input instanceof File) {
		return {
			fileName: input.name,
			fileSize: input.size,
			mimeType: input.type,
		};
	}
	return input as CvUploadInput;
}

/** Shared by the upload UI and tests. Returns an error message or null. */
export function validateCvFile(input: CvUploadInput | File): string | null {
	const candidate = normalizeCvCandidate(input);
	const mime = candidate.mimeType.trim().toLowerCase();
	if (mime.startsWith("audio/") || mime.startsWith("video/")) {
		return "Audio and video recordings cannot be uploaded. Upload a PDF or DOCX CV.";
	}
	const lower = candidate.fileName.toLowerCase();
	const extensionOk = cvUploadConfig.acceptedExtensions.some((extension) =>
		lower.endsWith(extension),
	);
	const mimeOk = !mime || cvUploadConfig.acceptedMimeTypes.includes(mime);
	if (!extensionOk || !mimeOk) {
		return "This file type isn't supported. Upload a PDF or DOCX file.";
	}
	if (candidate.fileSize > cvUploadConfig.maxSizeMb * 1024 * 1024) {
		return `This file is larger than ${cvUploadConfig.maxSizeMb} MB. Upload a smaller file.`;
	}
	if (candidate.fileSize === 0) {
		return "This file is empty. Choose another file.";
	}
	return null;
}

export function formatFileSize(bytes: number) {
	if (bytes <= 0) return "";
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const CV_EXTRACTION_MESSAGES = {
	extracted: "CV uploaded successfully. Text was extracted.",
	unavailable:
		"CV uploaded successfully, but readable text is unavailable. A text-based PDF or DOCX may work better.",
} as const;

/**
 * Returns the learner-facing CV extraction status message only when explicitly
 * known (`true` or `false`). Returns `null` when unknown (e.g., after reload).
 */
export function getCvExtractionFeedbackMessage(
	extractedPlainTextCached: boolean | undefined,
): string | null {
	if (extractedPlainTextCached === true) {
		return CV_EXTRACTION_MESSAGES.extracted;
	}
	if (extractedPlainTextCached === false) {
		return CV_EXTRACTION_MESSAGES.unavailable;
	}
	return null;
}

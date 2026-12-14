import { cvUploadConfig } from "@/lib/learner-config";

export interface CvUploadInput {
	fileName: string;
	fileSize: number;
	mimeType: string;
}

/** Shared by the upload UI and the mock service. Returns an error message or null. */
export function validateCvFile(input: CvUploadInput): string | null {
	const lower = input.fileName.toLowerCase();
	const extensionOk = cvUploadConfig.acceptedExtensions.some((extension) =>
		lower.endsWith(extension),
	);
	const mimeOk =
		!input.mimeType ||
		cvUploadConfig.acceptedMimeTypes.includes(input.mimeType);
	if (!extensionOk || !mimeOk)
		return "This file type isn't supported. Upload a PDF or DOCX file.";
	if (input.fileSize > cvUploadConfig.maxSizeMb * 1024 * 1024) {
		return `This file is larger than ${cvUploadConfig.maxSizeMb} MB. Upload a smaller file.`;
	}
	if (input.fileSize === 0) return "This file is empty. Choose another file.";
	return null;
}

export function formatFileSize(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

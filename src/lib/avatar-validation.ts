export const MAX_AVATAR_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const AVATAR_MAX_SIZE_LABEL = "5 MB";

export const ALLOWED_AVATAR_MIME_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
] as const;

export type AllowedAvatarMimeType = (typeof ALLOWED_AVATAR_MIME_TYPES)[number];

export const AVATAR_ACCEPT_ATTRIBUTE = "image/jpeg,image/png,image/webp";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export interface AvatarValidationFailure {
	valid: false;
	code: "EMPTY_FILE" | "FILE_TOO_LARGE" | "UNSUPPORTED_FILE_TYPE";
	message: string;
}

export interface AvatarValidationSuccess {
	valid: true;
	mimeType: AllowedAvatarMimeType;
}

export type AvatarValidationResult =
	| AvatarValidationSuccess
	| AvatarValidationFailure;

function getLowerExtension(fileName: string): string {
	const index = fileName.lastIndexOf(".");
	return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function inferMimeFromExtension(ext: string): AllowedAvatarMimeType | null {
	switch (ext) {
		case ".jpg":
		case ".jpeg":
			return "image/jpeg";
		case ".png":
			return "image/png";
		case ".webp":
			return "image/webp";
		default:
			return null;
	}
}

export function validateAvatarFile(file: {
	name: string;
	type: string;
	size: number;
}): AvatarValidationResult {
	if (file.size <= 0) {
		return {
			valid: false,
			code: "EMPTY_FILE",
			message: "The selected file is empty. Choose a valid image.",
		};
	}

	if (file.size > MAX_AVATAR_FILE_SIZE_BYTES) {
		return {
			valid: false,
			code: "FILE_TOO_LARGE",
			message: `Photo must be ${AVATAR_MAX_SIZE_LABEL} or smaller.`,
		};
	}

	const normalizedType = file.type.trim().toLowerCase();
	const ext = getLowerExtension(file.name);

	if (
		(ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(normalizedType)
	) {
		return {
			valid: true,
			mimeType: normalizedType as AllowedAvatarMimeType,
		};
	}

	if (normalizedType === "" && ALLOWED_EXTENSIONS.has(ext)) {
		const inferred = inferMimeFromExtension(ext);
		if (inferred) {
			return { valid: true, mimeType: inferred };
		}
	}

	return {
		valid: false,
		code: "UNSUPPORTED_FILE_TYPE",
		message: "Only JPG, PNG, or WebP images are supported.",
	};
}

export interface AvatarCropGeometry {
	imageWidth: number;
	imageHeight: number;
	cropSize: number;
	zoom: number;
	offsetX: number;
	offsetY: number;
}

export const MIN_AVATAR_ZOOM = 1;
export const MAX_AVATAR_ZOOM = 3;
export const AVATAR_ZOOM_STEP = 0.1;
export const AVATAR_EXPORT_SIZE_PX = 512;

/** Computes the base cover scale so the shortest image side fills the square crop frame at zoom=1. */
export function getBaseCoverScale(
	imageWidth: number,
	imageHeight: number,
	cropSize: number,
): number {
	if (imageWidth <= 0 || imageHeight <= 0 || cropSize <= 0) return 1;
	return Math.max(cropSize / imageWidth, cropSize / imageHeight);
}

/** Clamps pan offset so the image always completely covers the square crop frame with no blank edges. */
export function clampAvatarCropOffset(input: {
	imageWidth: number;
	imageHeight: number;
	cropSize: number;
	zoom: number;
	offsetX: number;
	offsetY: number;
}): { offsetX: number; offsetY: number } {
	const safeZoom = Math.min(
		MAX_AVATAR_ZOOM,
		Math.max(MIN_AVATAR_ZOOM, input.zoom),
	);
	const scale =
		getBaseCoverScale(input.imageWidth, input.imageHeight, input.cropSize) *
		safeZoom;
	const renderedWidth = input.imageWidth * scale;
	const renderedHeight = input.imageHeight * scale;

	const maxOffsetX = Math.max(0, (renderedWidth - input.cropSize) / 2);
	const maxOffsetY = Math.max(0, (renderedHeight - input.cropSize) / 2);

	const clampedX = Math.min(maxOffsetX, Math.max(-maxOffsetX, input.offsetX));
	const clampedY = Math.min(maxOffsetY, Math.max(-maxOffsetY, input.offsetY));

	return {
		offsetX: clampedX === 0 ? 0 : clampedX,
		offsetY: clampedY === 0 ? 0 : clampedY,
	};
}

/** Keeps the focal point centered when zooming in or out, then clamps within valid bounds. */
export function computeZoomedCropOffset(input: {
	imageWidth: number;
	imageHeight: number;
	cropSize: number;
	previousZoom: number;
	nextZoom: number;
	offsetX: number;
	offsetY: number;
}): { zoom: number; offsetX: number; offsetY: number } {
	const nextZoom = Math.min(
		MAX_AVATAR_ZOOM,
		Math.max(MIN_AVATAR_ZOOM, Number(input.nextZoom.toFixed(3))),
	);
	const ratio = input.previousZoom > 0 ? nextZoom / input.previousZoom : 1;
	const clamped = clampAvatarCropOffset({
		imageWidth: input.imageWidth,
		imageHeight: input.imageHeight,
		cropSize: input.cropSize,
		zoom: nextZoom,
		offsetX: input.offsetX * ratio,
		offsetY: input.offsetY * ratio,
	});
	return {
		zoom: nextZoom,
		offsetX: clamped.offsetX,
		offsetY: clamped.offsetY,
	};
}

/** Maps the visible square crop frame back into source image pixel coordinates for canvas export. */
export function computeSourceCropRect(input: AvatarCropGeometry): {
	sx: number;
	sy: number;
	sw: number;
	sh: number;
} {
	const safeZoom = Math.min(
		MAX_AVATAR_ZOOM,
		Math.max(MIN_AVATAR_ZOOM, input.zoom),
	);
	const scale =
		getBaseCoverScale(input.imageWidth, input.imageHeight, input.cropSize) *
		safeZoom;
	const clamped = clampAvatarCropOffset({ ...input, zoom: safeZoom });

	const sw = input.cropSize / scale;
	const sh = input.cropSize / scale;
	const centerX = input.imageWidth / 2 - clamped.offsetX / scale;
	const centerY = input.imageHeight / 2 - clamped.offsetY / scale;

	const sx = Math.max(0, Math.min(input.imageWidth - sw, centerX - sw / 2));
	const sy = Math.max(0, Math.min(input.imageHeight - sh, centerY - sh / 2));

	return { sx, sy, sw, sh };
}

export function resolveExportImageFormat(
	sourceMimeType: AllowedAvatarMimeType,
): { mimeType: AllowedAvatarMimeType; extension: string; quality?: number } {
	if (sourceMimeType === "image/png") {
		return { mimeType: "image/png", extension: "png" };
	}
	if (sourceMimeType === "image/webp") {
		return { mimeType: "image/webp", extension: "webp", quality: 0.92 };
	}
	return { mimeType: "image/jpeg", extension: "jpg", quality: 0.92 };
}

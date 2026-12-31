"use client";

import {
	AlertCircleIcon,
	Loader2Icon,
	MinusIcon,
	PlusIcon,
	RotateCcwIcon,
} from "lucide-react";
import {
	type KeyboardEvent,
	type PointerEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	type AllowedAvatarMimeType,
	AVATAR_EXPORT_SIZE_PX,
	AVATAR_ZOOM_STEP,
	clampAvatarCropOffset,
	computeSourceCropRect,
	computeZoomedCropOffset,
	getBaseCoverScale,
	MAX_AVATAR_ZOOM,
	MIN_AVATAR_ZOOM,
	resolveExportImageFormat,
} from "@/lib/avatar-validation";
import { cn } from "@/lib/utils";

export interface SelectedAvatarFile {
	file: File;
	mimeType: AllowedAvatarMimeType;
	objectUrl: string;
}

export interface AdjustPhotoDialogProps {
	open: boolean;
	selectedFile: SelectedAvatarFile | null;
	isSaving: boolean;
	saveError: string | null;
	onOpenChange: (open: boolean) => void;
	onConfirmSave: (payload: { blob: Blob; fileName: string }) => void;
	onChooseAnotherFile?: () => void;
}

const DEFAULT_CROP_BOX_SIZE = 280;
const KEYBOARD_PAN_STEP = 10;
const KEYBOARD_PAN_SHIFT_STEP = 28;

async function exportCroppedSquareBlob(params: {
	image: HTMLImageElement;
	cropSize: number;
	zoom: number;
	offsetX: number;
	offsetY: number;
	sourceMimeType: AllowedAvatarMimeType;
}): Promise<{ blob: Blob; fileName: string }> {
	const { sx, sy, sw, sh } = computeSourceCropRect({
		imageWidth: params.image.naturalWidth,
		imageHeight: params.image.naturalHeight,
		cropSize: params.cropSize,
		zoom: params.zoom,
		offsetX: params.offsetX,
		offsetY: params.offsetY,
	});

	const canvas = document.createElement("canvas");
	canvas.width = AVATAR_EXPORT_SIZE_PX;
	canvas.height = AVATAR_EXPORT_SIZE_PX;
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		throw new Error("Could not initialize image canvas.");
	}

	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	ctx.drawImage(
		params.image,
		sx,
		sy,
		sw,
		sh,
		0,
		0,
		AVATAR_EXPORT_SIZE_PX,
		AVATAR_EXPORT_SIZE_PX,
	);

	const format = resolveExportImageFormat(params.sourceMimeType);
	const blob = await new Promise<Blob>((resolve, reject) => {
		canvas.toBlob(
			(result) => {
				if (result) {
					resolve(result);
				} else {
					reject(new Error("Could not encode cropped photo."));
				}
			},
			format.mimeType,
			format.quality,
		);
	});

	return {
		blob,
		fileName: `profile-photo.${format.extension}`,
	};
}

export default function AdjustPhotoDialog({
	open,
	selectedFile,
	isSaving,
	saveError,
	onOpenChange,
	onConfirmSave,
	onChooseAnotherFile,
}: AdjustPhotoDialogProps) {
	const cropBoxRef = useRef<HTMLDivElement | null>(null);
	const imageRef = useRef<HTMLImageElement | null>(null);
	const dragOriginRef = useRef<{
		pointerId: number;
		startX: number;
		startY: number;
		originOffsetX: number;
		originOffsetY: number;
	} | null>(null);

	const [cropSize, setCropSize] = useState(DEFAULT_CROP_BOX_SIZE);
	const [imageMeta, setImageMeta] = useState<{
		width: number;
		height: number;
	} | null>(null);
	const [decodeError, setDecodeError] = useState<string | null>(null);
	const [exportError, setExportError] = useState<string | null>(null);
	const [isExporting, setIsExporting] = useState(false);
	const [zoom, setZoom] = useState(MIN_AVATAR_ZOOM);
	const [offset, setOffset] = useState({ offsetX: 0, offsetY: 0 });
	const [isDragging, setIsDragging] = useState(false);
	const [liveAnnouncement, setLiveAnnouncement] = useState("");
	const lastSourceUrlRef = useRef<string | null>(null);

	// Reset local crop state whenever a new source file is loaded into the dialog.
	const currentSourceUrl = selectedFile?.objectUrl ?? null;
	if (lastSourceUrlRef.current !== currentSourceUrl) {
		lastSourceUrlRef.current = currentSourceUrl;
		if (imageMeta !== null) setImageMeta(null);
		if (decodeError !== null) setDecodeError(null);
		if (exportError !== null) setExportError(null);
		if (zoom !== MIN_AVATAR_ZOOM) setZoom(MIN_AVATAR_ZOOM);
		if (offset.offsetX !== 0 || offset.offsetY !== 0) {
			setOffset({ offsetX: 0, offsetY: 0 });
		}
		if (liveAnnouncement !== "") setLiveAnnouncement("");
	}

	// Measure the square crop box responsively so drag/zoom math matches visual pixels.
	useEffect(() => {
		if (!open) return;
		const node = cropBoxRef.current;
		if (!node) return;

		const updateSize = () => {
			const rect = node.getBoundingClientRect();
			if (rect.width > 0) {
				setCropSize(rect.width);
			}
		};

		updateSize();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(updateSize);
		observer.observe(node);
		return () => observer.disconnect();
	}, [open]);

	const applyZoom = useCallback(
		(nextZoomRaw: number) => {
			if (!imageMeta) return;
			setZoom((prevZoom) => {
				const computed = computeZoomedCropOffset({
					imageWidth: imageMeta.width,
					imageHeight: imageMeta.height,
					cropSize,
					previousZoom: prevZoom,
					nextZoom: nextZoomRaw,
					offsetX: offset.offsetX,
					offsetY: offset.offsetY,
				});
				setOffset({
					offsetX: computed.offsetX,
					offsetY: computed.offsetY,
				});
				return computed.zoom;
			});
		},
		[cropSize, imageMeta, offset.offsetX, offset.offsetY],
	);

	const applyPan = useCallback(
		(nextX: number, nextY: number) => {
			if (!imageMeta) return;
			const clamped = clampAvatarCropOffset({
				imageWidth: imageMeta.width,
				imageHeight: imageMeta.height,
				cropSize,
				zoom,
				offsetX: nextX,
				offsetY: nextY,
			});
			setOffset(clamped);
		},
		[cropSize, imageMeta, zoom],
	);

	const handleReset = useCallback(() => {
		setZoom(MIN_AVATAR_ZOOM);
		setOffset({ offsetX: 0, offsetY: 0 });
		setExportError(null);
		setLiveAnnouncement("Photo position and zoom reset.");
	}, []);

	const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
		if (isSaving || !imageMeta) return;
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragOriginRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			originOffsetX: offset.offsetX,
			originOffsetY: offset.offsetY,
		};
		setIsDragging(true);
	};

	const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
		const drag = dragOriginRef.current;
		if (!drag || drag.pointerId !== event.pointerId) return;
		const dx = event.clientX - drag.startX;
		const dy = event.clientY - drag.startY;
		applyPan(drag.originOffsetX + dx, drag.originOffsetY + dy);
	};

	const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
		const drag = dragOriginRef.current;
		if (!drag || drag.pointerId !== event.pointerId) return;
		dragOriginRef.current = null;
		setIsDragging(false);
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	};

	const handleViewportKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (isSaving || !imageMeta) return;
		const step = event.shiftKey ? KEYBOARD_PAN_SHIFT_STEP : KEYBOARD_PAN_STEP;

		switch (event.key) {
			case "ArrowLeft":
				event.preventDefault();
				applyPan(offset.offsetX - step, offset.offsetY);
				break;
			case "ArrowRight":
				event.preventDefault();
				applyPan(offset.offsetX + step, offset.offsetY);
				break;
			case "ArrowUp":
				event.preventDefault();
				applyPan(offset.offsetX, offset.offsetY - step);
				break;
			case "ArrowDown":
				event.preventDefault();
				applyPan(offset.offsetX, offset.offsetY + step);
				break;
			case "+":
			case "=":
				event.preventDefault();
				applyZoom(zoom + AVATAR_ZOOM_STEP);
				setLiveAnnouncement(
					`Zoom ${Math.round(Math.min(MAX_AVATAR_ZOOM, zoom + AVATAR_ZOOM_STEP) * 100)} percent`,
				);
				break;
			case "-":
			case "_":
				event.preventDefault();
				applyZoom(zoom - AVATAR_ZOOM_STEP);
				setLiveAnnouncement(
					`Zoom ${Math.round(Math.max(MIN_AVATAR_ZOOM, zoom - AVATAR_ZOOM_STEP) * 100)} percent`,
				);
				break;
			case "0":
			case "r":
			case "R":
				event.preventDefault();
				handleReset();
				break;
		}
	};

	const handleConfirm = async () => {
		if (!selectedFile || !imageRef.current || !imageMeta || isSaving) return;
		setExportError(null);
		setIsExporting(true);
		try {
			const result = await exportCroppedSquareBlob({
				image: imageRef.current,
				cropSize,
				zoom,
				offsetX: offset.offsetX,
				offsetY: offset.offsetY,
				sourceMimeType: selectedFile.mimeType,
			});
			onConfirmSave(result);
		} catch (error) {
			setExportError(
				error instanceof Error
					? error.message
					: "Unable to process this image. Try another photo.",
			);
		} finally {
			setIsExporting(false);
		}
	};

	const baseScale = imageMeta
		? getBaseCoverScale(imageMeta.width, imageMeta.height, cropSize)
		: 1;
	const renderedWidth = imageMeta ? imageMeta.width * baseScale * zoom : 0;
	const renderedHeight = imageMeta ? imageMeta.height * baseScale * zoom : 0;
	const isDefaultTransform =
		zoom <= MIN_AVATAR_ZOOM + 0.001 &&
		Math.abs(offset.offsetX) < 0.5 &&
		Math.abs(offset.offsetY) < 0.5;
	const busy = isSaving || isExporting;
	const activeError = saveError ?? exportError ?? decodeError;
	const zoomPercent = Math.round(zoom * 100);

	return (
		<Dialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (busy && !nextOpen) return;
				onOpenChange(nextOpen);
			}}
		>
			<DialogContent
				showCloseButton={!busy}
				className="gap-5 p-6 sm:max-w-[460px]"
			>
				<DialogHeader className="gap-1.5 pr-8">
					<DialogTitle className="text-xl font-bold tracking-tight text-foreground">
						Adjust profile photo
					</DialogTitle>
					<DialogDescription className="text-sm text-muted-foreground">
						Drag to reposition and zoom to fit.
					</DialogDescription>
				</DialogHeader>

				{/* Square Crop Viewport */}
				<div className="flex flex-col gap-4">
					<div
						role="application"
						tabIndex={imageMeta && !decodeError ? 0 : -1}
						aria-label="Profile photo crop area. Drag or use arrow keys to reposition, plus or minus to zoom, and R or 0 to reset."
						onPointerDown={handlePointerDown}
						onPointerMove={handlePointerMove}
						onPointerUp={handlePointerEnd}
						onPointerCancel={handlePointerEnd}
						onKeyDown={handleViewportKeyDown}
						onWheel={(event) => {
							if (busy || !imageMeta) return;
							event.preventDefault();
							const delta = event.deltaY < 0 ? 0.12 : -0.12;
							applyZoom(zoom + delta);
						}}
						className={cn(
							"relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden border border-border bg-neutral-800/80 select-none touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
							imageMeta && !busy
								? isDragging
									? "cursor-grabbing"
									: "cursor-grab"
								: "cursor-default",
						)}
					>
						{/* Image layer */}
						{selectedFile ? (
							<img
								ref={imageRef}
								src={selectedFile.objectUrl}
								alt="Crop preview"
								draggable={false}
								onLoad={(event) => {
									const img = event.currentTarget;
									if (img.naturalWidth > 0 && img.naturalHeight > 0) {
										setImageMeta({
											width: img.naturalWidth,
											height: img.naturalHeight,
										});
										setDecodeError(null);
									} else {
										setDecodeError(
											"This image could not be decoded. Choose a different JPG, PNG, or WebP file.",
										);
									}
								}}
								onError={() => {
									setDecodeError(
										"This image could not be loaded. Choose a valid JPG, PNG, or WebP file.",
									);
								}}
								style={
									imageMeta
										? {
												width: `${renderedWidth}px`,
												height: `${renderedHeight}px`,
												transform: `translate(-50%, -50%) translate3d(${offset.offsetX}px, ${offset.offsetY}px, 0)`,
											}
										: undefined
								}
								className={cn(
									"pointer-events-none absolute top-1/2 left-1/2 max-w-none select-none",
									imageMeta ? "opacity-100" : "opacity-0",
								)}
							/>
						) : null}

						{/* Loading state before local decode completes */}
						{selectedFile && !imageMeta && !decodeError ? (
							<div
								role="status"
								aria-live="polite"
								className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted text-muted-foreground"
							>
								<Loader2Icon
									className="size-5 animate-spin text-primary"
									aria-hidden="true"
								/>
								<span className="text-xs font-medium">Loading preview…</span>
							</div>
						) : null}

						{/* Square crop frame + dimmed surround + 3x3 rule-of-thirds grid + corner handles */}
						{imageMeta && !decodeError ? (
							<div
								ref={cropBoxRef}
								aria-hidden="true"
								className="pointer-events-none absolute inset-6 border-2 border-white shadow-[0_0_0_9999px_rgba(15,12,22,0.52)]"
							>
								{/* 3x3 grid */}
								<span className="absolute inset-y-0 left-1/3 w-px bg-white/45" />
								<span className="absolute inset-y-0 left-2/3 w-px bg-white/45" />
								<span className="absolute inset-x-0 top-1/3 h-px bg-white/45" />
								<span className="absolute inset-x-0 top-2/3 h-px bg-white/45" />
								{/* Corner handles */}
								<span className="absolute -top-1.5 -left-1.5 size-2.5 bg-white" />
								<span className="absolute -top-1.5 -right-1.5 size-2.5 bg-white" />
								<span className="absolute -bottom-1.5 -left-1.5 size-2.5 bg-white" />
								<span className="absolute -right-1.5 -bottom-1.5 size-2.5 bg-white" />
							</div>
						) : (
							<div
								ref={cropBoxRef}
								className="pointer-events-none absolute inset-6"
							/>
						)}

						{/* Uploading overlay */}
						{busy ? (
							<div
								role="status"
								aria-live="polite"
								className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/70 backdrop-blur-[1px]"
							>
								<Loader2Icon
									className="size-6 animate-spin text-primary"
									aria-hidden="true"
								/>
								<span className="text-xs font-medium text-foreground">
									Saving photo…
								</span>
							</div>
						) : null}
					</div>

					{/* Zoom Slider + Reset Row */}
					<div className="flex items-center gap-2.5">
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label="Zoom out"
							disabled={busy || !imageMeta || zoom <= MIN_AVATAR_ZOOM + 0.001}
							onClick={() => applyZoom(zoom - AVATAR_ZOOM_STEP)}
							className="shrink-0 text-foreground"
						>
							<MinusIcon className="size-4" aria-hidden="true" />
						</Button>

						<input
							type="range"
							aria-label="Zoom photo"
							aria-valuetext={`${zoomPercent}%`}
							min={MIN_AVATAR_ZOOM}
							max={MAX_AVATAR_ZOOM}
							step={0.01}
							value={zoom}
							disabled={busy || !imageMeta}
							onChange={(event) => applyZoom(Number(event.target.value))}
							className="h-1.5 flex-1 cursor-pointer appearance-none bg-border accent-primary disabled:cursor-not-allowed disabled:opacity-50"
						/>

						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label="Zoom in"
							disabled={busy || !imageMeta || zoom >= MAX_AVATAR_ZOOM - 0.001}
							onClick={() => applyZoom(zoom + AVATAR_ZOOM_STEP)}
							className="shrink-0 text-foreground"
						>
							<PlusIcon className="size-4" aria-hidden="true" />
						</Button>

						<span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />

						<Button
							type="button"
							variant="ghost"
							size="sm"
							disabled={busy || !imageMeta || isDefaultTransform}
							onClick={handleReset}
							className="shrink-0 gap-1.5 px-2.5 text-xs font-medium text-foreground"
						>
							<RotateCcwIcon className="size-3.5" aria-hidden="true" />
							Reset
						</Button>
					</div>

					<p className="sr-only" role="status" aria-live="polite">
						{liveAnnouncement}
					</p>

					{/* Error + Retry state */}
					{activeError ? (
						<Alert variant="destructive" role="alert" className="py-2.5">
							<AlertCircleIcon className="size-4" aria-hidden="true" />
							<AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
								<span>{activeError}</span>
								{decodeError && onChooseAnotherFile ? (
									<Button
										type="button"
										variant="outline"
										size="xs"
										onClick={onChooseAnotherFile}
									>
										Choose another photo
									</Button>
								) : saveError ? (
									<Button
										type="button"
										variant="outline"
										size="xs"
										disabled={busy}
										onClick={() => void handleConfirm()}
									>
										Retry
									</Button>
								) : null}
							</AlertDescription>
						</Alert>
					) : null}
				</div>

				<DialogFooter className="gap-2.5 pt-1 sm:flex-row sm:justify-end">
					<Button
						type="button"
						variant="outline"
						size="lg"
						disabled={busy}
						onClick={() => onOpenChange(false)}
						className="px-5 text-sm"
					>
						Cancel
					</Button>
					<Button
						type="button"
						size="lg"
						disabled={busy || !imageMeta || Boolean(decodeError)}
						onClick={() => void handleConfirm()}
						className="px-5 text-sm font-semibold"
					>
						{busy ? (
							<>
								<Loader2Icon
									className="size-4 animate-spin"
									aria-hidden="true"
								/>
								Saving photo…
							</>
						) : (
							"Save photo"
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

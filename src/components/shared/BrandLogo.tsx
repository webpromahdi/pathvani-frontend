import AppLink from "@/components/shared/AppLink";
import { cn } from "@/lib/utils";

export type BrandLogoVariant = "horizontal" | "mark";
export type BrandLogoAppearance = "auto" | "light" | "dark";

export interface BrandLogoProps {
	variant?: BrandLogoVariant;
	appearance?: BrandLogoAppearance;
	className?: string;
	alt?: string;
	/** Marks the artwork purely decorative (e.g. inside a labeled link or decorative seal). */
	decorative?: boolean;
	/** Optional link destination; renders the logo inside `AppLink` with an accessible label. */
	href?: string;
	linkClassName?: string;
	"aria-label"?: string;
}

const BRAND_ASSETS = {
	horizontal: {
		light: "/brand/pathvani-logo.svg",
		dark: "/brand/pathvani-logo-dark.svg",
		width: 490,
		height: 100,
	},
	mark: {
		light: "/brand/pathvani-mark.svg",
		dark: "/brand/pathvani-mark-dark.svg",
		width: 100,
		height: 100,
	},
} as const;

const BASE_IMAGE_CLASS = "h-8 w-auto shrink-0 select-none";

export function BrandLogo({
	variant = "horizontal",
	appearance = "auto",
	className,
	alt = "Pathvani",
	decorative = false,
	href,
	linkClassName,
	"aria-label": ariaLabel,
}: BrandLogoProps) {
	const asset = BRAND_ASSETS[variant];
	const isDecorative = decorative || alt === "" || Boolean(href);
	const resolvedAlt = isDecorative ? "" : alt;

	const renderArtwork = () => {
		if (appearance === "light") {
			return (
				// biome-ignore lint/performance/noImgElement: Static local SVG brand artwork does not benefit from next/image raster optimization.
				<img
					src={asset.light}
					alt={resolvedAlt}
					width={asset.width}
					height={asset.height}
					decoding="async"
					draggable={false}
					aria-hidden={isDecorative ? true : undefined}
					className={cn(BASE_IMAGE_CLASS, className, "block")}
				/>
			);
		}

		if (appearance === "dark") {
			return (
				// biome-ignore lint/performance/noImgElement: Static local SVG brand artwork does not benefit from next/image raster optimization.
				<img
					src={asset.dark}
					alt={resolvedAlt}
					width={asset.width}
					height={asset.height}
					decoding="async"
					draggable={false}
					aria-hidden={isDecorative ? true : undefined}
					className={cn(BASE_IMAGE_CLASS, className, "block")}
				/>
			);
		}

		const autoImages = (
			<>
				{/* biome-ignore lint/performance/noImgElement: Static local SVG brand artwork does not benefit from next/image raster optimization. */}
				<img
					src={asset.light}
					alt=""
					aria-hidden="true"
					width={asset.width}
					height={asset.height}
					decoding="async"
					draggable={false}
					className={cn(BASE_IMAGE_CLASS, className, "block dark:hidden")}
				/>
				{/* biome-ignore lint/performance/noImgElement: Static local SVG brand artwork does not benefit from next/image raster optimization. */}
				<img
					src={asset.dark}
					alt=""
					aria-hidden="true"
					width={asset.width}
					height={asset.height}
					loading="lazy"
					decoding="async"
					draggable={false}
					className={cn(BASE_IMAGE_CLASS, className, "hidden dark:block")}
				/>
			</>
		);

		if (isDecorative) {
			return (
				<span aria-hidden="true" className="inline-flex shrink-0 items-center">
					{autoImages}
				</span>
			);
		}

		return (
			<span
				role="img"
				aria-label={alt}
				className="inline-flex shrink-0 items-center"
			>
				{autoImages}
			</span>
		);
	};

	if (href) {
		return (
			<AppLink
				href={href}
				aria-label={ariaLabel ?? alt}
				className={cn("inline-flex w-fit shrink-0 items-center", linkClassName)}
			>
				{renderArtwork()}
			</AppLink>
		);
	}

	return renderArtwork();
}

export default BrandLogo;

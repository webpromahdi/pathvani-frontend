"use client";

import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

export interface ScrollAreaProps
	extends React.ComponentProps<typeof ScrollAreaPrimitive.Root> {
	/** Scroll directions to enable. Defaults to `"vertical"`. */
	orientation?: ScrollAreaOrientation;
	/** Additional classes for the inner scrollable viewport. */
	viewportClassName?: string;
	/** Additional classes for the custom scrollbar track. */
	scrollbarClassName?: string;
}

function ScrollArea({
	className,
	children,
	orientation = "vertical",
	type = "hover",
	scrollHideDelay = 450,
	viewportClassName,
	scrollbarClassName,
	...props
}: ScrollAreaProps) {
	const showVertical = orientation === "vertical" || orientation === "both";
	const showHorizontal = orientation === "horizontal" || orientation === "both";

	return (
		<ScrollAreaPrimitive.Root
			data-slot="scroll-area"
			type={type}
			scrollHideDelay={scrollHideDelay}
			className={cn("relative overflow-hidden", className)}
			{...props}
		>
			<ScrollAreaPrimitive.Viewport
				data-slot="scroll-area-viewport"
				className={cn(
					"size-full rounded-[inherit] transition-[color,box-shadow] outline-none [scrollbar-width:none] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 [&::-webkit-scrollbar]:hidden",
					orientation === "vertical" && "[&>div]:!block",
					viewportClassName,
				)}
			>
				{children}
			</ScrollAreaPrimitive.Viewport>
			{showVertical ? (
				<ScrollBar orientation="vertical" className={scrollbarClassName} />
			) : null}
			{showHorizontal ? (
				<ScrollBar orientation="horizontal" className={scrollbarClassName} />
			) : null}
			{showVertical && showHorizontal ? (
				<ScrollAreaPrimitive.Corner className="bg-transparent" />
			) : null}
		</ScrollAreaPrimitive.Root>
	);
}

function ScrollBar({
	className,
	orientation = "vertical",
	...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
	return (
		<ScrollAreaPrimitive.ScrollAreaScrollbar
			data-slot="scroll-area-scrollbar"
			orientation={orientation}
			className={cn(
				"z-10 flex touch-none select-none bg-transparent transition-opacity duration-200 ease-out data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100",
				orientation === "vertical" && "h-full w-[7px] px-px py-1",
				orientation === "horizontal" && "h-[7px] w-full flex-col px-1 py-px",
				className,
			)}
			{...props}
		>
			<ScrollAreaPrimitive.ScrollAreaThumb
				data-slot="scroll-area-thumb"
				className="relative flex-1 rounded-full bg-(--scrollbar-thumb) transition-colors duration-150 hover:bg-(--scrollbar-thumb-hover) active:bg-(--scrollbar-thumb-hover)"
			/>
		</ScrollAreaPrimitive.ScrollAreaScrollbar>
	);
}

export { ScrollArea, ScrollBar };

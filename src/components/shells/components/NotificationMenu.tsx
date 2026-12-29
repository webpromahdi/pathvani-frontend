"use client";

import { BellIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export interface NotificationItem {
	id: string;
	title: string;
	description?: string;
	timestamp?: string;
	read?: boolean;
}

export interface NotificationMenuProps {
	items?: NotificationItem[];
	className?: string;
	align?: "start" | "center" | "end";
}

/**
 * Reusable notification bell trigger and panel.
 * Renders an honest empty state until live notification delivery is connected.
 */
export default function NotificationMenu({
	items = [],
	className,
	align = "end",
}: NotificationMenuProps) {
	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger asChild>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label="Notifications"
					className={cn(
						"relative shrink-0 text-foreground/80 hover:bg-sidebar-accent/70 hover:text-foreground",
						className,
					)}
				>
					<BellIcon aria-hidden="true" className="size-4" />
					<span className="sr-only">Notifications</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align={align}
				sideOffset={8}
				collisionPadding={12}
				className="w-80 max-w-[calc(100vw-1.5rem)] p-0 shadow-lg"
			>
				<div className="flex items-center justify-between border-b px-4 py-3">
					<p className="text-sm font-semibold text-foreground">Notifications</p>
				</div>
				<ScrollArea className="max-h-72">
					{items.length === 0 ? (
						<div className="flex flex-col items-center justify-center px-6 py-9 text-center">
							<div className="flex size-10 items-center justify-center bg-secondary text-primary">
								<BellIcon className="size-4" aria-hidden="true" />
							</div>
							<p className="mt-3 text-sm font-medium text-foreground">
								No notifications yet
							</p>
							<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
								You&apos;re all caught up. Updates about your diagnostics,
								sprint, and mock interviews will appear here.
							</p>
						</div>
					) : (
						<ul className="divide-y divide-border">
							{items.map((item) => (
								<li key={item.id} className="px-4 py-3">
									<p className="text-xs font-medium text-foreground">
										{item.title}
									</p>
									{item.description ? (
										<p className="mt-0.5 text-xs text-muted-foreground">
											{item.description}
										</p>
									) : null}
									{item.timestamp ? (
										<p className="mt-1 font-mono text-[10px] text-muted-foreground">
											{item.timestamp}
										</p>
									) : null}
								</li>
							))}
						</ul>
					)}
				</ScrollArea>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
